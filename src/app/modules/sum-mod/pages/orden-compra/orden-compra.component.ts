import { AlertaComponent } from '../../../../shared/ui/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, input, computed, effect, inject, signal, untracked } from '@angular/core';
import { AtajosService } from '../../../../core/atajos/atajos.service';
import { ACTORES_COMPRAS, SedeId } from '../../models/enums';
import { FILTROS_OC_VACIOS } from '../../domain/filtros-ordenes';
import { conLineaEditada, estadoEnvioOc, formularioOcVacio, lineasVistaOc, textoSedesActivas, totalFormularioOc, totalLineaOc } from '../../domain/orden-compra-form';
import { numeroDe } from '../../../../shared/utils/dom';
import { LineaEdicionOc, DatosOcIndependiente, DetalleOcDuplicada, LineaOcIndependiente, OrdenCompra, SEDES_ENTREGA, lineasDeOc as lineasDeOcModelo } from '../../models/orden-compra.model';
import { CatalogoService } from '../../services/catalogo.service';
import { CotizacionService } from '../../services/cotizacion.service';
import { EnvioOcService } from '../../services/envio-oc.service';
import { OrdenCompraService } from '../../services/orden-compra.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { DatoResumen, VisorPdfComponent } from '../../../../shared/ui/visor-pdf/visor-pdf.component';
import { SelectorFiltrableComponent } from '../../../../shared/ui/selector-filtrable/selector-filtrable.component';
import { InputMonedaDirective } from '../../../../shared/ui/input-moneda/input-moneda.directive';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { aOpciones } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { OrdenDuplicadaModalComponent } from './orden-duplicada-modal/orden-duplicada-modal.component';
import { pesos } from '../../../../shared/utils/formato';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

/**
 * Orden de compra asistida (WI-040, tablero OrdenCompra; mnu_sum_proc_comp_orde). El Auxiliar llega con «Generar OC»
 * desde Requerimientos: la OC hereda solicitud, código, proveedor y valor (RULE-016/017), se parametriza entrega y pago
 * (RULE-020) y al emitir se envía en PDF con reintento automático (RULE-021). Otra OC abierta del mismo producto
 * bloquea la emisión (RULE-019) y solo deja ir a esa OC, que se muestra en esta misma pantalla en modo consulta.
 * WI-043: abierta desde el menú (sin «Generar OC»), el formulario empieza «Sin solicitud» para una OC independiente; la
 * Solicitud ofrece los requerimientos pendientes de OC para seguir el flujo de siempre.
 */
@Component({
  selector: 'app-orden-compra',
  standalone: true,
  imports: [PageHeaderComponent, AlertaComponent, ExpedienteDrawerComponent, OrdenDuplicadaModalComponent, SelectorFiltrableComponent, VisorPdfComponent, DropdownComponent, InputMonedaDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './orden-compra.component.html',
  styleUrls: ['../../shared/estilos/pantalla.css', './orden-compra.css']
})
export class OrdenCompraComponent {
  /** Dentro de la pantalla con pestañas (Crear Orden / Consultar Orden) no repite el encabezado ni el expediente. */
  readonly incrustado = input(false);
  readonly svc = inject(OrdenCompraService);
  private readonly envios = inject(EnvioOcService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
  private readonly atajos = inject(AtajosService);
  readonly ctx = inject(RequerimientoContextService);
  private readonly catalogo = inject(CatalogoService);
  private readonly reqs = inject(RequerimientoService);

  readonly sedes = Object.keys(SEDES_ENTREGA) as SedeId[];
  readonly sede = signal<SedeId | null>(null);
  readonly pago = signal<string | null>(null);
  /** Ubicación de entrega elegida; null = la del servicio solicitante (o ninguna en una OC sin solicitud). */
  readonly ubicacion = signal<string | null>(null);
  readonly error = signal('');
  readonly errorPago = signal('');
  readonly mensaje = signal('');
  readonly emitiendo = signal(false);
  readonly duplicada = signal<DetalleOcDuplicada | null>(null);

  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));

  readonly pesos = pesos;
  readonly numero = numeroDe;
  readonly proveedores = this.cot.proveedores();
  readonly opcProveedores = aOpciones(this.proveedores, (p) => p.id, (p) => p.nombre);
  readonly opcSedes = aOpciones(this.sedes, (x) => x, (x) => x);
  readonly opcUbicaciones = aOpciones(this.catalogo.ubicaciones(), (u) => u.nombre, (u) => u.nombre);
  readonly opcPagos = aOpciones(this.svc.modalidades, (m) => m, (m) => m);
  /** Requerimiento elegido en «Solicitud» al abrir desde el menú ('' = Sin solicitud). */
  readonly solicitud = signal('');
  /** Requerimiento a ordenar: el de «Generar OC» o el elegido en «Solicitud»; sin ninguno, OC sin requerimiento. */
  readonly requerimientoId = computed(() => this.ctx.ocRequerimientoId() ?? (this.solicitud() || null));
  /** Desde el menú se puede cambiar la Solicitud; con «Generar OC» viene fija. */
  readonly eligeSolicitud = computed(() => !this.ctx.ocRequerimientoId());
  readonly pendientesOc = computed(() => { this.ctx.reloj(); this.svc.ordenes(); return this.svc.pendientesDeOc(); });
  readonly opcSolicitudes = computed(() => aOpciones(this.pendientesOc(), (r) => r.id, (r) => r.numero));
  readonly productos = computed(() => this.svc.productosActivos());
  readonly opcionesProducto = computed(() => this.productos().map((p) => ({ id: p.id, etiqueta: `${p.codigo} · ${p.nombre}` })));

  /** OC sin requerimiento (WI-043): datos del formulario. IVA 19 % como las ofertas por defecto. */
  readonly ind = signal<DatosOcIndependiente>(formularioOcVacio());
  /** Producto de la OC independiente que bloquea por duplicidad (nombre para el aviso). */
  readonly productoDuplicado = signal('');
  readonly camposMal = signal<string[]>([]);
  /** OC sin requerimiento: el formulario se muestra a todos los roles; solo Compras puede diligenciarlo. */
  readonly independiente = computed(() => !this.ctx.ocConsultaId() && !this.requerimientoId());
  /** Rol sin permiso para crear OC: el formulario se ve deshabilitado con su alerta. */
  readonly soloLectura = computed(() => this.independiente() && !this.puedeActuar());
  readonly totalIndependiente = computed(() => totalFormularioOc(this.ind()));

  /** OC mostrada: la consultada («Ver orden existente», recién emitida) o el borrador del requerimiento. */
  readonly ocMostrada = computed<{ oc: OrdenCompra; consulta: boolean } | null>(() => {
    this.svc.ordenes();
    const cid = this.ctx.ocConsultaId();
    if (cid) { const oc = this.svc.porId(cid); return oc ? { oc, consulta: true } : null; }
    const id = this.requerimientoId();
    const oc = id ? this.svc.ordenDe(id) : undefined;
    if (!oc) return null;
    return { oc, consulta: oc.estado === 'EMITIDA' };
  });

  readonly editable = computed(() => ((!!this.ocMostrada() && !this.ocMostrada()!.consulta) || this.independiente()) && this.puedeActuar());
  readonly sedeActual = computed<SedeId>(() => this.sede() ?? this.ocMostrada()?.oc.sedeEntregaId ?? 'HIC');
  readonly pagoActual = computed(() => {
    const m = this.ocMostrada();
    return this.pago() ?? (m?.oc.requerimientoId ? this.svc.modalidadSugerida(m.oc.requerimientoId) : 'Crédito 30 días');
  });

  readonly ubicacionActual = computed(() => {
    const elegida = this.ubicacion();
    if (elegida !== null) return elegida;
    const rid = this.ocMostrada()?.oc.requerimientoId;
    const ubicId = rid ? this.reqs.lista().find((r) => r.id === rid)?.ubicacionId : undefined;
    return this.catalogo.ubicaciones().find((u) => u.id === ubicId)?.nombre ?? '';
  });

  readonly vista = computed(() => {
    const m = this.ocMostrada();
    if (!m) return null;
    const { oc, consulta } = m;
    this.envios.envios();
    const envio = this.envios.envioDe(oc.requerimientoId ?? oc.id);
    return {
      oc, consulta,
      codigo: this.svc.codigoProducto(oc.productoId),
      sedesTexto: this.sedesTexto(oc.productoId),
      proveedor: this.cot.proveedor(oc.proveedorId)?.nombre ?? String(oc.proveedorId),
      total: pesos(oc.valorTotal),
      lineas: lineasVistaOc(oc, (id) => this.svc.codigoProducto(id)),
      envio: !consulta ? 'Se enviará al emitir' : estadoEnvioOc(oc, envio)
    };
  });
  readonly envioTexto = computed(() => this.vista()?.envio ?? 'Se enviará al emitir');

  constructor() {
    // Al abrir con «Generar OC», prepara el borrador heredado del requerimiento (o muestra en rojo por qué no se puede).
    effect(() => {
      const id = this.requerimientoId();
      const consulta = this.ctx.ocConsultaId();
      const puede = this.puedeActuar();
      untracked(() => {
        this.sede.set(null); this.pago.set(null); this.ubicacion.set(null); this.errorPago.set('');
        if (!id || consulta || !puede || this.svc.ordenDe(id)) return;
        try {
          this.svc.generarBorrador(id);
          this.error.set('');
        } catch (e) { this.mostrarError(e); }
      });
    });
  }

  horario(sede: SedeId | null): string { return sede ? SEDES_ENTREGA[sede].horario : ''; }

  sedesTexto(productoId: number): string {
    return textoSedesActivas(this.svc.sedesActivas(productoId), this.sedes.length);
  }

  elegirSede(v: string): void { this.sede.set(v as SedeId); }
  elegirUbicacion(v: string): void { this.ubicacion.set(v); }

  /** Insumos de la OC en borrador que se pueden editar (cantidad, agregar, quitar). */
  readonly lineasEditables = computed<LineaEdicionOc[]>(() => {
    const oc = this.ocMostrada()?.oc;
    return oc ? lineasDeOcModelo(oc).map((l) => ({ productoId: l.productoId, cantidad: l.cantidad })) : [];
  });
  readonly nuevoProducto = signal<number | null>(null);
  readonly nuevaCantidad = signal<number | null>(1);
  readonly nuevoValor = signal<number | null>(null);
  readonly opcAgregables = computed(() => {
    const usados = new Set(this.lineasEditables().map((l) => l.productoId));
    return this.opcionesProducto().filter((o) => !usados.has(o.id));
  });

  private aplicarLineas(edicion: LineaEdicionOc[]): boolean {
    const rid = this.ocMostrada()?.oc.requerimientoId;
    if (!rid) return false;
    try { this.svc.ajustarLineas(rid, edicion); this.error.set(''); return true; } catch (e) { this.mostrarError(e); return false; }
  }
  cambiarCantidad(i: number, ev: Event): void {
    const el = ev.target as HTMLInputElement;
    const cantidad = numeroDe(ev) ?? 0;
    const e = this.lineasEditables().map((l, k) => (k === i ? { ...l, cantidad } : l));
    if (!this.aplicarLineas(e)) el.value = String(this.lineasEditables()[i]?.cantidad ?? '');
  }
  private reiniciarNuevo(): void { this.nuevoProducto.set(null); this.nuevaCantidad.set(1); this.nuevoValor.set(null); }
  quitarLineaOc(i: number): void { this.aplicarLineas(this.lineasEditables().filter((_, k) => k !== i)); }
  agregarLineaOc(): void {
    const productoId = this.nuevoProducto();
    if (!productoId) { this.error.set('Busca y elige el insumo que quieres agregar.'); return; }
    const e = [...this.lineasEditables(), { productoId, cantidad: this.nuevaCantidad() ?? 0, valorUnitario: this.nuevoValor() ?? undefined }];
    if (this.aplicarLineas(e)) this.reiniciarNuevo();
  }

  elegirSolicitud(v: string): void {
    this.error.set(''); this.camposMal.set([]);
    this.solicitud.set(v);
  }
  editar(parcial: Partial<Pick<DatosOcIndependiente, 'proveedorId' | 'ivaPct'>>): void { this.ind.update((d) => ({ ...d, ...parcial })); }
  /** Edita una fila; al elegir el producto de la última se agrega una fila en blanco (como el grid de Crear solicitud). */
  editarLinea(i: number, parcial: Partial<LineaOcIndependiente>): void {
    this.ind.update((d) => conLineaEditada(d, i, parcial));
  }
  quitarLinea(i: number): void { this.ind.update((d) => ({ ...d, lineas: d.lineas.filter((_, k) => k !== i) })); }
  totalLinea(l: LineaOcIndependiente): number { return totalLineaOc(l, this.ind().ivaPct); }
  mal(campo: string): boolean { return this.camposMal().includes(campo); }

  async emitir(reconocer = false): Promise<void> {
    if (this.independiente()) return this.emitirIndependiente(reconocer);
    const m = this.ocMostrada();
    if (!m || m.consulta || !m.oc.requerimientoId) return;
    this.error.set(''); this.errorPago.set(''); this.mensaje.set('');
    const pago = this.pagoActual();
    if (!pago) { this.errorPago.set('Selecciona la modalidad de pago.'); return; }
    const sede = this.sedeActual();
    const id = m.oc.requerimientoId;
    this.emitiendo.set(true);
    try {
      const oc = await this.svc.emitir(id, { sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: pago, ubicacionEntrega: this.ubicacionActual(), reconocerDuplicidad: reconocer });
      this.redirigirAConsulta(oc);
      this.avisarEnvio(oc, await this.envios.enviar(id));
    } catch (e) {
      if (e instanceof ServicioError && e.code === 'OC_DUPLICADA') this.duplicada.set(e.detalle as DetalleOcDuplicada);
      else this.mostrarError(e);
    } finally {
      this.emitiendo.set(false);
    }
  }

  /** WI-043: OC sin requerimiento; no cambia el estado de ningún requerimiento. */
  private async emitirIndependiente(reconocer = false): Promise<void> {
    this.error.set(''); this.errorPago.set(''); this.mensaje.set(''); this.camposMal.set([]);
    const sede = this.sedeActual();
    this.emitiendo.set(true);
    try {
      const oc = this.svc.emitirIndependiente(this.ind(), { sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: this.pagoActual(), ubicacionEntrega: this.ubicacionActual(), reconocerDuplicidad: reconocer });
      this.limpiarFormulario();
      this.redirigirAConsulta(oc);
      this.avisarEnvio(oc, await this.envios.enviarIndependiente(oc.id));
    } catch (e) {
      if (e instanceof ServicioError && e.code === 'OC_DUPLICADA') {
        const bloqueada = this.ind().lineas.find((l) => l.productoId != null && this.svc.buscarDuplicada(l.productoId));
        this.productoDuplicado.set(this.productos().find((p) => p.id === bloqueada?.productoId)?.nombre ?? '');
        this.duplicada.set(e.detalle as DetalleOcDuplicada);
      } else if (e instanceof ServicioError && e.code === 'VALIDACION') { this.camposMal.set(e.campos ?? []); this.error.set(e.message); }
      else this.mostrarError(e);
    } finally {
      this.emitiendo.set(false);
    }
  }

  async reenviar(oc: OrdenCompra): Promise<void> {
    this.error.set('');
    try {
      const envio = oc.requerimientoId ? await this.envios.reenviar(oc.requerimientoId) : await this.envios.enviarIndependiente(oc.id);
      if (envio.estado === 'ENVIADO') this.mensaje.set(`Orden de compra ${envio.ocNumero} enviada al proveedor.`);
    } catch (e) { this.mostrarError(e); }
  }

  /** «Ver orden existente»: la OC previa se abre en esta misma pantalla en modo consulta. */
  /** «Entiendo la alerta, continuar»: emite la OC aun con otra abierta del mismo producto (queda en la bitácora). */
  continuarConDuplicada(): void {
    this.duplicada.set(null);
    void this.emitir(true);
  }
  verExistente(ocId: string): void {
    this.duplicada.set(null);
    this.mensaje.set('');
    this.ctx.ocConsultaId.set(ocId);
  }

  /** Tras emitir, pasa a «Consultar Orden» con la OC creada filtrada por su número. */
  private redirigirAConsulta(oc: OrdenCompra): void {
    this.ctx.filtrosOrdenes.set({ ...FILTROS_OC_VACIOS, numero: oc.numero ?? '' });
    this.ctx.mensajeOrdenes.set(`Orden de compra ${oc.numero} emitida. Enviando al proveedor…`);
    this.ctx.ocConsultaId.set(null);
    this.ctx.ocRequerimientoId.set(null);
    this.solicitud.set('');
    this.ctx.pestanaOrdenes.set('CONSULTAR');
  }

  private avisarEnvio(oc: OrdenCompra, envio: { estado: string; intentos: number; ultimoError?: string | null }): void {
    const texto = envio.estado === 'ENVIADO'
      ? `Orden de compra ${oc.numero} emitida y enviada al proveedor.`
      : `Orden de compra ${oc.numero} emitida. El envío falló tras ${envio.intentos} intentos: ${envio.ultimoError}`;
    this.mensaje.set(texto);
    this.ctx.mensajeOrdenes.set(texto);
  }

  /** Deja el formulario «Sin solicitud» como nuevo: sin proveedor, con una sola fila en blanco y sin marcas de error. */
  private limpiarFormulario(): void {
    this.ind.set(formularioOcVacio());
    this.camposMal.set([]);
    this.productoDuplicado.set('');
    this.sede.set(null);
    this.pago.set(null);
    this.ubicacion.set(null);
    this.reiniciarNuevo();
  }

  /** PDF de la orden de compra abierto en un visor (el mismo que recibe el proveedor). */
  readonly visor = signal<{ resumen: DatoResumen[]; bytes: Uint8Array | ArrayBuffer } | null>(null);
  async verPdf(): Promise<void> {
    const v = this.vista();
    if (!v) return;
    try {
      const bytes = await this.envios.pdfDe(v.oc.id);
      this.visor.set({
        bytes,
        resumen: [{ etiqueta: 'Número', valor: v.oc.numero ?? '' }, { etiqueta: 'Fecha', valor: v.oc.fecha.slice(0, 10) }, { etiqueta: 'Proveedor', valor: v.proveedor }, { etiqueta: 'Total', valor: v.total }]
      });
    } catch (e) { this.mostrarError(e); }
  }
  cerrarVisor(): void { this.visor.set(null); }

  volver(): void {
    this.limpiarFormulario();
    this.error.set('');
    this.ctx.ocConsultaId.set(null);
    this.ctx.ocRequerimientoId.set(null);
    this.solicitud.set('');
  }

  private mostrarError(e: unknown): void {
    if (!(e instanceof ServicioError)) throw e;
    this.error.set(e.message);
  }
}
