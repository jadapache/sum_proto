import { AlertaComponent } from '../../../../shared/ui/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FORMAS_FACTURACION, FormaFacturacion, NIVELES_PRIORIDAD, NivelPrioridad, SOLICITUD_POR, SedeId, TIPOS_PRODUCTO, TipoProductoSolicitud, codigoTipoProducto } from '../../models/enums';
import { FormSolicitud as FormState, LineaForm, lineaVacia } from '../../models/form-solicitud';
import { ContactoServicio, Requerimiento } from '../../models/requerimiento.model';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { CONTACTO_DEMO, PRIORIDAD_POR_NIVEL } from '../../data/seed.mock';
import { CAMPOS_LINEA, CampoLineaMarcable, campoLineaMarcado, contactosDe, datosDeFormulario, formDesdeRequerimiento, formInicial, lineaIdentificada } from '../../domain/solicitud-form';
import { fechaHoraAmPm } from '../../../../shared/utils/formato';
import { BuscarInsumosModalComponent, OpcionInsumo } from '../../shared/buscar-insumos/buscar-insumos-modal.component';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { aOpciones } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { valorDe } from '../../../../shared/utils/dom';
import { BuscadorAtencion } from './buscador-atencion';
import { SelectorPresentacion } from './selector-presentacion';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';
import { RequerimientoService, ResultadoEnvio } from '../../services/requerimiento.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';

/**
 * UI-L-02 Crear solicitud (FEATURE-001, FEATURE-002/003). Pestaña «Requerimiento» de Suministros › Insumos › Requerimientos
 * (mnu_req_proc_csl, D-003). Modo corrección (FEATURE-029) vía
 * `RequerimientoContextService.edicionId`. Las reglas se validan también en el servicio.
 */
import { etiquetaEstado } from '../../domain/migracion-estados';

@Component({
  selector: 'app-crear-solicitud',
  standalone: true,
  imports: [AlertaComponent, ModalComponent, BuscarInsumosModalComponent, DropdownComponent, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './crear-solicitud.component.html',
  styleUrl: './crear-solicitud.component.css'
})
export class CrearSolicitudComponent {
  private readonly svc = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);
  readonly contexto = inject(RequerimientoContextService);
  readonly usuarios = inject(UsuarioService);

  readonly ubicaciones = this.catalogo.ubicaciones();
  /** Prioridad del tablero: Crítico, Alto, Medio, Bajo (D-09); se guarda como la prioridad del legado de ese nivel. */
  readonly niveles = NIVELES_PRIORIDAD;
  readonly presentaciones = this.catalogo.presentaciones();
  protected readonly valor = valorDe;
  protected readonly fechaIngreso = fechaHoraAmPm;
  readonly tiposProducto = TIPOS_PRODUCTO;
  readonly solicitudesPor = SOLICITUD_POR;
  readonly opcUbicaciones = aOpciones(this.ubicaciones, (u) => u.id, (u) => `${u.nombre} (${u.sedeId})`);
  readonly opcNiveles = aOpciones(NIVELES_PRIORIDAD, (n) => n.id, (n) => n.nombre);
  readonly opcTipos = aOpciones(TIPOS_PRODUCTO, (tp) => tp.id, (tp) => tp.nombre);
  readonly opcSolicitudPor = aOpciones(SOLICITUD_POR, (sp) => sp.id, (sp) => sp.nombre);
  readonly formasFacturacion = FORMAS_FACTURACION;

  /** Dentro de la pantalla Requerimientos (WI-032): sin encabezado propio. */
  readonly incrustado = input(false);

  readonly form = signal<FormState>(formInicial(this.usuarios.actual().ubicacionId ?? 1));
  readonly errores = signal<string[]>([]);
  readonly mensaje = signal<{ tipo: 'error' | 'ok'; texto: string } | null>(null);
  readonly borradorId = signal<string | null>(null);
  readonly resultado = signal<ResultadoEnvio | null>(null);

  readonly paciente = new BuscadorAtencion(this.catalogo, (numero) => this.set({ numeroAtencion: numero }));
  readonly presentacion = new SelectorPresentacion(this.presentaciones);

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-01');
  readonly sedeId = computed<SedeId>(
    () => this.ubicaciones.find((u) => u.id === this.form().ubicacionId)?.sedeId ?? 'HIC'
  );
  /** Fila de la grilla cuyo buscador está activo (la que muestra el desplegable y el panel de antecedentes). */
  readonly activa = signal(0);
  /** Desplegable del buscador de la fila activa: código, nombre, existencia local y existencias en consignación. */
  readonly resultadosBusqueda = computed(() => {
    const l = this.form().lineas[this.activa()];
    if (!l || l.esNuevo || !l.busqueda.trim() || l.productoId) return [];
    const sede = this.sedeId();
    return this.catalogo.productos(codigoTipoProducto(this.form().tipoProducto), l.busqueda).map((producto) => ({
      producto,
      local: this.inventario.existenciaTotal(producto.id, sede),
      consignacion: this.inventario.existenciaConsignacion(producto.id, sede),
      ultimaCompra: [...this.inventario.antecedentes(producto.id)].sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null
    }));
  });
  /** Datos del paciente de la atención ingresada. */
  readonly atencion = computed(() => this.catalogo.atencion(this.form().numeroAtencion));
  /** Nivel de la prioridad elegida. */
  readonly nivel = computed<NivelPrioridad>(() => this.catalogo.prioridades().find((p) => p.id === this.form().prioridadId)?.nivel ?? 'MEDIO');
  /** Fila que llena el buscador de la card «Insumos solicitados»: la activa si aún no tiene insumo; si no, la primera vacía. */
  readonly lineaDestino = computed(() => {
    const lineas = this.form().lineas;
    const libre = (l: LineaForm) => !l.esNuevo && !l.productoId;
    if (libre(lineas[this.activa()] ?? lineas[0])) return Math.min(this.activa(), lineas.length - 1);
    const i = lineas.findIndex(libre);
    return i >= 0 ? i : lineas.length;
  });
  readonly productoActivoId = computed(() => this.form().lineas[this.activa()]?.productoId ?? null);
  readonly productoSeleccionado = computed(() => {
    const id = this.productoActivoId();
    return id ? this.catalogo.producto(id) ?? null : null;
  });
  readonly enModoCorreccion = computed(() => !!this.contexto.edicionId());
  /** Bloquea el formulario tras enviar o si el estado ya no es BORRADOR. */
  readonly bloqueado = computed(() => !this.puedeActuar());

  constructor() {
    this.restaurar();
    // Modo corrección: cargar el borrador devuelto cuando el contexto lo indique.
    effect(() => {
      const id = this.contexto.edicionId();
      untracked(() => (id ? this.cargar(id) : undefined));
    });
    // Precargar la ubicación del usuario (A14); se recalcula al cambiar de rol.
    effect(() => {
      const u = this.usuarios.actual();
      untracked(() => {
        if (u.ubicacionId && !this.borradorId() && !this.contexto.borradorFormulario()) this.set({ ubicacionId: u.ubicacionId, contactos: contactosDe(u.ubicacionId, this.form().contactos) }, false);
      });
    });
  }

  /**
   * Cambia campos del formulario; los cambios del usuario se autoguardan (A22). Los campos de insumo
   * (busqueda, cantidad, etc.) se aplican a la fila activa de la grilla.
   */
  set(parcial: Partial<FormState & LineaForm>, autoguardar = true): void {
    const linea: Partial<LineaForm> = {};
    const general: Partial<FormState> = {};
    for (const [k, v] of Object.entries(parcial)) {
      if (CAMPOS_LINEA.includes(k as keyof LineaForm)) (linea as Record<string, unknown>)[k] = v;
      else (general as Record<string, unknown>)[k] = v;
    }
    if (Object.keys(general).length) this.form.update((f) => ({ ...f, ...general }));
    if (Object.keys(linea).length) this.actualizarLinea(this.activa(), linea, false);
    if (autoguardar) this.autoguardar();
  }

  /** Edita una fila de la grilla; al identificar el insumo de la última fila se agrega otra vacía debajo. */
  actualizarLinea(i: number, parcial: Partial<LineaForm>, autoguardar = true): void {
    this.form.update((f) => {
      let lineas = f.lineas.map((l, k) => (k === i ? { ...l, ...parcial } : l));
      if (lineaIdentificada(lineas[lineas.length - 1])) lineas = [...lineas, lineaVacia()];
      return { ...f, lineas };
    });
    if (autoguardar) this.autoguardar();
  }

  activar(i: number): void {
    this.activa.set(i);
  }

  /** Guarda el estado del formulario en el servicio de contexto para restaurarlo al volver. */
  private autoguardar(): void {
    this.contexto.borradorFormulario.set({ form: this.form(), borradorId: this.borradorId() });
  }

  onJustificacion(e: Event): void {
    this.set({ justificacion: valorDe(e) });
  }

  onNumero(campo: 'ubicacionId' | 'prioridadId', valor: string): void {
    const id = Number(valor);
    if (campo === 'ubicacionId') this.set({ ubicacionId: id, contactos: contactosDe(id, this.form().contactos) });
    else this.set({ prioridadId: id });
  }

  onNivel(nivel: string): void {
    this.set({ prioridadId: PRIORIDAD_POR_NIVEL[nivel as NivelPrioridad] });
  }

  /** Buscador de la card: escribe en la fila destino (si no hay fila libre, agrega una). */
  onBusquedaCard(e: Event): void {
    const i = this.lineaDestino();
    if (i >= this.form().lineas.length) this.form.update((f) => ({ ...f, lineas: [...f.lineas, lineaVacia()] }));
    this.onBusqueda(i, e);
  }

  productoDe(id: number | null) {
    return id ? this.catalogo.producto(id) ?? null : null;
  }

  /** Modal «Buscar insumos» (lupa de la card «Insumos solicitados»). */
  readonly buscadorInsumos = signal(false);
  /** Texto escrito en el cuadro de la card: llega al modal como filtro inicial. */
  readonly consultaInsumos = signal('');
  /** Catálogo del tipo de producto elegido, con la existencia en la sede del solicitante; solo se arma con el modal abierto. */
  readonly insumosCatalogo = computed<OpcionInsumo[]>(() => {
    const sede = this.sedeId();
    return this.catalogo.productos(codigoTipoProducto(this.form().tipoProducto)).map((p) => ({
      id: p.id, codigo: p.codigo, nombre: p.nombre,
      local: this.inventario.existenciaTotal(p.id, sede),
      consignacion: this.inventario.existenciaConsignacion(p.id, sede),
      ultimaCompra: [...this.inventario.antecedentes(p.id)].sort((a, b) => b.fecha.localeCompare(a.fecha))[0]?.fecha.slice(0, 10) ?? null
    }));
  });
  readonly insumosAgregados = computed(() => this.form().lineas.map((l) => l.productoId).filter((id): id is number => id !== null));

  /** Cada insumo marcado en el modal ocupa la siguiente fila libre de la grilla. */
  agregarDesdeBuscador(ids: number[]): void {
    this.buscadorInsumos.set(false);
    for (const id of ids) this.elegirProducto(id, this.lineaDestino());
  }

  onContacto(campo: keyof ContactoServicio, e: Event): void {
    this.set({ contactos: { ...(this.form().contactos ?? CONTACTO_DEMO), [campo]: valorDe(e) } });
  }

  readonly solicitanteAbierto = signal(false);
  /** Faltan celular o correo del solicitante o del Jefe del Servicio. */
  readonly faltaContacto = computed(() => {
    const c = this.form().contactos;
    return !c || ![c.jefeNombre, c.jefeCelular, c.jefeCorreo, c.solicitanteNombre, c.solicitanteCelular, c.solicitanteCorreo].every((x) => x?.trim());
  });

  /** Cambia el tipo de producto: los productos ya elegidos de otro tipo se descartan. */
  onTipoProducto(valor: string): void {
    const tipo = valor as TipoProductoSolicitud;
    this.form.update((f) => ({
      ...f,
      tipoProducto: tipo,
      lineas: f.lineas.map((l) => (l.productoId || l.busqueda ? { ...l, productoId: null, busqueda: '' } : l))
    }));
    this.autoguardar();
  }

  onSelect(campo: 'solicitudPor', valor: string): void {
    this.set({ [campo]: valor } as Partial<FormState>);
  }

  onFacturacion(i: number, forma: FormaFacturacion): void {
    this.actualizarLinea(i, { formaFacturacion: forma });
  }

  /** «Producto para consumo constante»: Sí = modalidad Constante (pide cantidad mensual); No = Puntual. */
  onConstante(i: number, si: boolean): void {
    this.actualizarLinea(i, si ? { modalidadConsumo: 'CONSTANTE' } : { modalidadConsumo: 'PUNTUAL', cantidadMensual: null });
  }

  onCantidadMensual(i: number, e: Event): void {
    const v = valorDe(e);
    this.actualizarLinea(i, { cantidadMensual: v === '' ? null : Number(v) });
  }

  onBusqueda(i: number, e: Event): void {
    this.activa.set(i);
    this.actualizarLinea(i, { busqueda: valorDe(e), productoId: null });
  }

  onDescripcion(i: number, e: Event): void {
    this.activa.set(i);
    this.actualizarLinea(i, { descripcionNuevo: valorDe(e) });
  }

  onEspecificaciones(i: number, e: Event): void {
    this.actualizarLinea(i, { especificaciones: valorDe(e) });
  }

  onCantidad(i: number, e: Event): void {
    const v = valorDe(e);
    this.actualizarLinea(i, { cantidad: v === '' ? null : Number(v) });
  }

  elegirPresentacion(i: number, id: number): void {
    this.actualizarLinea(i, { presentacionId: id });
    this.presentacion.cerrar();
  }

  onNuevo(i: number, e: Event): void {
    this.activa.set(i);
    // Conserva el nombre al cambiar de modo: el del producto (o lo escrito) pasa a la descripción libre y viceversa.
    const l = this.form().lineas[i];
    const nuevo = (e.target as HTMLInputElement).checked;
    const nombre = (l.productoId ? this.catalogo.producto(l.productoId)?.nombre : '') || l.busqueda.trim() || l.descripcionNuevo.trim();
    if (nuevo) {
      this.actualizarLinea(i, { esNuevo: true, productoId: null, busqueda: '', descripcionNuevo: nombre });
      return;
    }
    const existente = this.catalogo.productos(codigoTipoProducto(this.form().tipoProducto)).find((p) => p.nombre.toLowerCase() === nombre.toLowerCase());
    this.actualizarLinea(i, { esNuevo: false, productoId: existente?.id ?? null, busqueda: existente ? existente.nombre : nombre, descripcionNuevo: '' });
  }

  /** Elige el producto del desplegable en la fila indicada (por defecto, la activa). */
  elegirProducto(id: number, i = this.activa()): void {
    const p = this.catalogo.producto(id);
    if (!p) return;
    if (this.form().lineas.some((l, k) => k !== i && l.productoId === id)) {
      this.errores.set(['insumo']);
      this.mensaje.set({ tipo: 'error', texto: 'Ese insumo ya está en la lista: ajusta la cantidad de su fila.' });
      return;
    }
    this.errores.set([]);
    this.mensaje.set(null);
    this.actualizarLinea(i, { productoId: p.id, busqueda: `${p.codigo} — ${p.nombre}`, presentacionId: p.presentacionId });
  }

  quitarLinea(indice: number): void {
    this.form.update((f) => {
      const lineas = f.lineas.filter((_, i) => i !== indice);
      return { ...f, lineas: lineas.length ? lineas : [lineaVacia()] };
    });
    this.activa.set(0);
    this.autoguardar();
  }

  /** Marca en rojo un campo de la fila solo si hay error de ese campo y el campo está vacío. */
  marca(l: LineaForm, campo: CampoLineaMarcable): boolean {
    return campoLineaMarcado(l, campo, this.errores(), this.form().lineas);
  }

  tieneError(campo: string): boolean {
    return this.errores().includes(campo);
  }

  async enviar(): Promise<void> {
    let res: ResultadoEnvio | null = null;
    this.ejecutar(() => {
      const id = this.guardar();
      res = this.svc.enviar(id);
    });
    if (!res) return;
    const r: ResultadoEnvio = res;
    this.resultado.set(r);
    this.reiniciar(false);
    this.mensaje.set({
      tipo: 'ok',
      texto: `${r.requerimiento.numero} enviado. Estado: ${etiquetaEstado(r.requerimiento.estado, !!r.requerimiento.cancelacion)}.`
    });
    await this.documentarEnvio(r.requerimiento, r.existencia);
    // Vuelve a Consultar con el requerimiento nuevo y su expediente abierto.
    this.contexto.pestanaRequerimientos.set('CONSULTAR');
    this.contexto.abrirExpediente(r.requerimiento.id);
  }

  cancelar(): void {
    this.ejecutar(() => {
      const id = this.borradorId();
      if (id) {
        const r = this.svc.cancelar(id);
        this.mensaje.set({ tipo: 'ok', texto: `${r.numero} cancelado.` });
      }
      this.reiniciar(false);
      this.contexto.pestanaRequerimientos.set('CONSULTAR');
    });
  }

  // ---- internos ----

  /** Crea o actualiza el borrador; devuelve su id. */
  private guardar(): string {
    const f = this.form();
    const datos = datosDeFormulario(f, {
      sedeId: this.sedeId(),
      impactoClinico: this.catalogo.prioridades().find((p) => p.id === f.prioridadId)?.impacto ?? 'MEDIO',
      nombreAtencion: this.atencion()?.nombre ?? null
    });
    const id = this.borradorId();
    const r = id ? this.svc.editar(id, datos) : this.svc.crear(datos);
    this.borradorId.set(r.id);
    this.autoguardar();
    return r.id;
  }

  private ejecutar(accion: () => void): void {
    this.errores.set([]);
    this.mensaje.set(null);
    try {
      accion();
    } catch (e) {
      if (e instanceof ServicioError) {
        this.errores.set(e.campos ?? []);
        this.mensaje.set({ tipo: 'error', texto: e.message });
      } else {
        throw e;
      }
    }
  }

  /** Restaura el formulario autoguardado al volver a la pantalla (si no hay corrección en curso). */
  private restaurar(): void {
    const g = this.contexto.borradorFormulario();
    if (!g || this.contexto.edicionId()) return;
    const vigente = g.borradorId && this.svc.lista().some((x) => x.id === g.borradorId && x.etapa === 'BORRADOR' && !x.cancelacion);
    this.form.set(g.form);
    this.borradorId.set(vigente ? g.borradorId : null);
  }

  private cargar(id: string): void {
    try {
      const r = this.svc.obtener(id);
      if (r.etapa !== 'BORRADOR' || r.cancelacion) return;
      this.borradorId.set(r.id);
      const guardado = this.contexto.borradorFormulario();
      this.form.set(guardado?.borradorId === r.id ? guardado.form : formDesdeRequerimiento(r, (id) => this.catalogo.producto(id)));
      this.activa.set(0);
    } catch {
      this.mensaje.set({ tipo: 'error', texto: 'No se encontró el requerimiento a corregir.' });
    }
  }

  private reiniciar(limpiarMensaje: boolean): void {
    this.form.set(formInicial(this.usuarios.actual().ubicacionId ?? 1));
    this.borradorId.set(null);
    this.errores.set([]);
    this.contexto.edicionId.set(null);
    this.contexto.borradorFormulario.set(null);
    this.activa.set(0);
    this.paciente.reiniciar();
    if (limpiarMensaje) this.mensaje.set(null);
    const u = this.usuarios.actual();
    if (u.ubicacionId) this.set({ ubicacionId: u.ubicacionId, contactos: contactosDe(u.ubicacionId) }, false);
  }

  /** RULE-027: el formulario enviado queda en el expediente. */
  private async documentarEnvio(r: Requerimiento, existencia: number): Promise<void> {
    await this.svc.registrarFormulario(r, existencia);
  }
}
