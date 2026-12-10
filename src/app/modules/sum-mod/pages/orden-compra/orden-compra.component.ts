import { AlertaComponent } from '../../shared/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, OnDestroy, input, computed, effect, inject, signal, untracked } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AtajosService } from '../../../../core/atajos/atajos.service';
import { ACTORES_COMPRAS, SedeId } from '../../models/enums';
import { FILTROS_OC_VACIOS } from '../../domain/filtros-ordenes';
import { DatosOcIndependiente, DetalleOcDuplicada, LineaOcIndependiente, OrdenCompra, SEDES_ENTREGA, lineasDeOc } from '../../models/orden-compra.model';
import { CotizacionService } from '../../services/cotizacion.service';
import { EnvioOcService } from '../../services/envio-oc.service';
import { OrdenCompraService } from '../../services/orden-compra.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { SelectorFiltrableComponent } from '../../shared/selector-filtrable/selector-filtrable.component';
import { OrdenDuplicadaModalComponent } from './orden-duplicada-modal/orden-duplicada-modal.component';

const pesos = (n: number) => '$ ' + Math.round(n).toLocaleString('es-CO');

/**
 * Orden de compra asistida (WI-040, tablero OrdenCompra; mnu_sum_proc_comp_orde). El Auxiliar llega con «Generar OC»
 * desde Requerimientos: la OC hereda solicitud, código, proveedor y valor (RULE-016/017), se parametriza entrega y pago
 * (RULE-020) y al emitir se envía en PDF con reintento automático (RULE-021). Otra OC abierta del mismo producto
 * bloquea la emisión (RULE-019) y solo deja ir a esa OC, que se muestra en esta misma pantalla en modo consulta.
 * WI-043: abierta desde el menú (sin «Generar OC»), el formulario empieza «Sin solicitud» para una OC independiente; la
 * Solicitud ofrece los requerimientos pendientes de OC para seguir el flujo de siempre.
 */
/** Formulario de la OC sin solicitud: IVA 19 % como las ofertas por defecto y una fila de insumo en blanco. */
function formularioVacio(): DatosOcIndependiente {
  return { proveedorId: null, ivaPct: 19, lineas: [{ productoId: null, cantidad: null, valorUnitario: null }] };
}

@Component({
  selector: 'app-orden-compra',
  standalone: true,
  imports: [AlertaComponent, ExpedienteDrawerComponent, OrdenDuplicadaModalComponent, SelectorFiltrableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css', './orden-compra.css'],
  template: `
    <div [class.page-container]="!incrustado()">
      @if (!incrustado()) {
        <div class="page-header">
          <div class="header-left">
            <h2 class="page-title">Orden de compra</h2>
            <div class="breadcrumbs">Suministros / Procesos / Compras / <span class="active-crumb">Orden de compra</span></div>
          </div>
        </div>
      }
      <div [class.content-body]="!incrustado()" [class.oc-cuerpo-incr]="incrustado()">
        @if (mensaje()) { <app-alerta tipo="ok" data-testid="mensaje-oc">{{ mensaje() }}</app-alerta> }
        @if (vista() || independiente()) {
          @if (soloLectura()) {
            <app-alerta tipo="aviso" data-testid="oc-rol-sin-permiso">No cuentas con los permisos suficientes.</app-alerta>
          }
          @if (vista(); as c) {
            @if (c.consulta) {
              <!-- Cabecera de la consulta, como «Factura *id» en la app real: título con id, estado a la izquierda y acciones a la derecha. -->
              <section class="oc-card" data-testid="oc-cabecera">
                <div class="oc-titulo"><h3 data-testid="oc-numero">Orden de Compra {{ c.oc.numero }}</h3></div>
                <div class="oc-cab-fila">
                  <span class="oc-chip oc-chip--grande" [class.oc-chip--error]="envioTexto() === 'Error de envío'" data-testid="oc-envio-estado">{{ envioTexto() }}</span>
                  <span class="oc-cab-acciones">
                    @if (envioTexto() === 'Error de envío' && puedeActuar()) {
                      <button type="button" class="btn-sec" data-testid="btn-reenviar" (click)="reenviar(c.oc)">Reenviar</button>
                    }
                    <button type="button" class="btn-sec oc-btn-ico" data-testid="btn-cerrar" (click)="volver()">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                      Cerrar
                    </button>
                    <button type="button" class="pri oc-btn-ico" data-testid="btn-ver-pdf" (click)="verPdf()">
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"></path><path d="M14 3v5h5M9 13h6M9 17h6"></path></svg>
                      Ver PDF
                    </button>
                  </span>
                </div>
              </section>
            }
          }
          <section class="oc-card" data-testid="oc-asistida">
            <div class="oc-titulo">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#226cb6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"></path><path d="M14 3v5h5M9 13h6M9 17h6"></path></svg>
              <h3>{{ vista()?.consulta ? 'Datos de la orden' : 'Orden de Compra' }}</h3>
            </div>
            @if (vista(); as v) {
              @if (v.consulta) {
                <!-- Consulta: solo lectura, como en la app real (etiqueta sobre caja gris, sin asteriscos). -->
                <div class="oc-param oc-param--4">
                  <div class="oc-campo"><span>Solicitud</span><span class="oc-caja oc-caja--lectura" data-testid="oc-solicitud">{{ v.oc.requerimientoNumero ?? 'Sin solicitud' }}</span></div>
                  <div class="oc-campo"><span>Código</span><span class="oc-caja oc-caja--lectura" data-testid="oc-codigo">{{ v.codigo }}</span><span class="oc-et" data-testid="oc-sedes">{{ v.sedesTexto }}</span></div>
                  <div class="oc-campo"><span>Proveedor</span><span class="oc-caja oc-caja--lectura" data-testid="oc-proveedor">{{ v.proveedor }}</span>@if (v.oc.requerimientoId) { <span class="oc-et">Selección aprobada</span> }</div>
                  <div class="oc-campo"><span>Valor total</span><span class="oc-caja oc-caja--lectura" data-testid="oc-total">{{ v.total }}</span><span class="oc-et">IVA incluido</span></div>
                </div>
              } @else {
                <div class="oc-datos">
                  <div>
                    <span class="oc-et">Solicitud</span>
                    @if (eligeSolicitud()) {
                      <select class="oc-sel" data-testid="sel-solicitud" (change)="elegirSolicitud($event)">
                        <option value="">Sin solicitud</option>
                        @for (r of pendientesOc(); track r.id) { <option [value]="r.id" [selected]="r.id === requerimientoId()">{{ r.numero }}</option> }
                      </select>
                    } @else {
                      <span class="oc-val" data-testid="oc-solicitud">{{ v.oc.requerimientoNumero ?? 'Sin solicitud' }}</span>
                    }
                  </div>
                  <div>
                    <span class="oc-et">Código</span><span class="oc-val" data-testid="oc-codigo">{{ v.codigo }}</span>
                    <span class="oc-et" data-testid="oc-sedes">{{ v.sedesTexto }}</span>
                  </div>
                  <div>
                    <span class="oc-et">Proveedor <span class="req" aria-hidden="true">*</span></span><span class="oc-val" data-testid="oc-proveedor">{{ v.proveedor }}</span>
                    @if (v.oc.requerimientoId) { <span class="oc-et">Selección aprobada</span> }
                  </div>
                  <div>
                    <span class="oc-et">Valor total</span><span class="oc-val" data-testid="oc-total">{{ v.total }}</span>
                    <span class="oc-et">IVA incluido</span>
                  </div>
                </div>
              }
              <div class="oc-tabla">
                <table>
                  <thead><tr><th>Código</th><th>Producto</th><th class="n">Cantidad</th><th class="n">Valor unitario</th><th class="n">Total</th></tr></thead>
                  <tbody>
                    @for (l of v.lineas; track $index) {
                      <tr data-testid="oc-linea"><td>{{ l.codigo }}</td><td>{{ l.insumo }}</td><td class="n">{{ l.cantidad }}</td><td class="n">{{ l.unitario }}</td><td class="n">{{ l.total }}</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <!-- WI-043: OC desde el menú sin requerimiento: se eligen producto, proveedor, cantidad y valor unitario. -->
              <div class="oc-datos oc-datos--3" data-testid="oc-independiente">
                <div>
                  <span class="oc-et">Solicitud</span>
                  <select class="oc-sel" data-testid="sel-solicitud" (change)="elegirSolicitud($event)">
                    <option value="" selected>Sin solicitud</option>
                    @for (r of pendientesOc(); track r.id) { <option [value]="r.id">{{ r.numero }}</option> }
                  </select>
                </div>
                <div>
                  <span class="oc-et">Proveedor <span class="req" aria-hidden="true">*</span></span>
                  <select class="oc-sel" data-testid="sel-proveedor" [class.oc-mal]="mal('proveedorId')" (change)="editar({ proveedorId: numero($event) })">
                    <option value="" [selected]="!ind().proveedorId">—</option>
                    @for (p of proveedores; track p.id) { <option [value]="p.id" [selected]="p.id === ind().proveedorId">{{ p.nombre }}</option> }
                  </select>
                </div>
                <div>
                  <span class="oc-et">Valor total</span><span class="oc-val" data-testid="oc-total">{{ pesos(totalIndependiente()) }}</span>
                  <span class="oc-et">IVA incluido</span>
                </div>
              </div>
              <div class="oc-tabla">
                <table>
                  <thead><tr><th>Producto <span class="req" aria-hidden="true">*</span></th><th class="n">Cantidad <span class="req" aria-hidden="true">*</span></th><th class="n">Valor unitario <span class="req" aria-hidden="true">*</span></th><th class="n">Total</th><th></th></tr></thead>
                  <tbody>
                    @for (l of ind().lineas; track $index; let i = $index) {
                      <tr data-testid="oc-linea">
                        <td class="oc-cod">
                          <app-selector-filtrable data-testid="sel-producto" [class.oc-mal]="mal('lineas.' + i + '.productoId')" [invalido]="mal('lineas.' + i + '.productoId')"
                            [opciones]="opcionesProducto()" [valor]="l.productoId" placeholder="Busca por código o nombre…" (seleccionar)="editarLinea(i, { productoId: $event })" />
                          @if (l.productoId) { <span class="oc-et" data-testid="oc-sedes">{{ sedesTexto(l.productoId) }}</span> }
                        </td>
                        <td class="n"><input type="number" min="1" class="oc-num" data-testid="in-cantidad" [class.oc-mal]="mal('lineas.' + i + '.cantidad')" [value]="l.cantidad ?? ''" (input)="editarLinea(i, { cantidad: numero($event) })" /></td>
                        <td class="n"><input type="number" min="0" class="oc-num" data-testid="in-unitario" [class.oc-mal]="mal('lineas.' + i + '.valorUnitario')" [value]="l.valorUnitario ?? ''" (input)="editarLinea(i, { valorUnitario: numero($event) })" /></td>
                        <td class="n">{{ pesos(totalLinea(l)) }}</td>
                        <td class="oc-quitar">@if (ind().lineas.length > 1 && l.productoId) { <button type="button" class="oc-x" data-testid="quitar-linea" aria-label="Quitar insumo" (click)="quitarLinea(i)">×</button> }</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>

          <section class="oc-card">
            <div class="oc-titulo">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#226cb6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"></path></svg>
              <h3>Parametrización</h3>
            </div>
            <div class="oc-param">
              <label class="oc-campo"><span>Sede de entrega @if (editable() || soloLectura()) { <span class="req" aria-hidden="true">*</span> }</span>
                @if (editable() || soloLectura()) {
                  <select data-testid="sel-sede" (change)="sede.set($any($event.target).value)">
                    @for (s of sedes; track s) { <option [value]="s" [selected]="s === sedeActual()">{{ s }}</option> }
                  </select>
                } @else { <span class="oc-caja oc-caja--lectura" data-testid="oc-sede">{{ vista()?.oc?.sedeEntregaId }}</span> }
              </label>
              <label class="oc-campo"><span>Modalidad de pago @if (editable() || soloLectura()) { <span class="req" aria-hidden="true">*</span> }</span>
                @if (editable() || soloLectura()) {
                  <select data-testid="sel-pago" (change)="pago.set($any($event.target).value)">
                    @for (m of svc.modalidades; track m) { <option [value]="m" [selected]="m === pagoActual()">{{ m }}</option> }
                  </select>
                } @else { <span class="oc-caja oc-caja--lectura" data-testid="oc-pago">{{ vista()?.oc?.modalidadPago }}</span> }
              </label>
              <label class="oc-campo">Horario de recepción de la sede
                <span class="oc-caja oc-caja--lectura" data-testid="horario">{{ horario(editable() ? sedeActual() : vista()?.oc?.sedeEntregaId ?? null) }}</span>
              </label>
            </div>
            @if (errorPago()) { <app-alerta tipo="error" data-testid="error-pago">{{ errorPago() }}</app-alerta> }
          </section>

          @if (error()) { <app-alerta tipo="error" data-testid="error-oc">{{ error() }}</app-alerta> }
          @if (editable() || soloLectura()) {
            <div class="oc-pie">
              <button type="button" class="btn-sec" data-testid="btn-cancelar" (click)="volver()">Cancelar</button>
              <button type="button" class="pri oc-emitir" data-testid="btn-emitir" [disabled]="emitiendo() || soloLectura()" (click)="emitir()">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"></path></svg>
                Emitir orden de compra
              </button>
            </div>
          }
        } @else {
          @if (error()) { <app-alerta tipo="error" data-testid="error-oc">{{ error() }}</app-alerta> }
          <div class="content-card"><p class="vacio vacio-card" data-testid="sin-oc">{{ puedeActuar() ? 'No hay requerimientos pendientes de orden de compra.' : 'Solo el Auxiliar de Compras crea órdenes de compra.' }}</p></div>
        }
      </div>
    </div>
    @if (visor(); as v) {
      <div class="oc-visor-fondo" data-testid="oc-visor" (click)="cerrarVisor()">
        <div class="oc-visor" role="dialog" aria-label="Orden de compra" (click)="$event.stopPropagation()">
          <div class="oc-visor-top">
            <h3>Orden de Compra</h3>
            <button type="button" class="oc-visor-x" data-testid="oc-visor-x" aria-label="Cerrar" (click)="cerrarVisor()">×</button>
          </div>
          <div class="oc-visor-cuerpo">
            <dl class="oc-visor-resumen">
              <div><dt>Número</dt><dd>{{ v.numero }}</dd></div>
              <div><dt>Fecha</dt><dd>{{ v.fecha }}</dd></div>
              <div class="oc-visor-ancho"><dt>Proveedor</dt><dd>{{ v.proveedor }}</dd></div>
              <div class="oc-visor-ancho"><dt>Total</dt><dd>{{ v.total }}</dd></div>
            </dl>
            <iframe #marco [src]="v.url" title="PDF de la orden de compra"></iframe>
          </div>
          <div class="oc-visor-pie">
            <button type="button" class="btn-sec" data-testid="oc-visor-cerrar" (click)="cerrarVisor()">Cerrar</button>
            <button type="button" class="pri oc-btn-ico" data-testid="oc-visor-imprimir" (click)="imprimir(marco)">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z"></path></svg>
              Imprimir
            </button>
          </div>
        </div>
      </div>
    }
    @if (duplicada(); as d) { <app-orden-duplicada-modal [detalle]="d" [producto]="vista()?.oc?.insumo ?? productoDuplicado()" (ver)="verExistente($event)" (continuar)="continuarConDuplicada()" /> }
    @if (!incrustado()) { <app-expediente-drawer /> }
  `
})
export class OrdenCompraComponent implements OnDestroy {
  /** Dentro de la pantalla con pestañas (Crear Orden / Consultar Orden) no repite el encabezado ni el expediente. */
  readonly incrustado = input(false);
  readonly svc = inject(OrdenCompraService);
  private readonly envios = inject(EnvioOcService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly atajos = inject(AtajosService);
  readonly ctx = inject(RequerimientoContextService);

  readonly sedes = Object.keys(SEDES_ENTREGA) as SedeId[];
  readonly sede = signal<SedeId | null>(null);
  readonly pago = signal<string | null>(null);
  readonly error = signal('');
  readonly errorPago = signal('');
  readonly mensaje = signal('');
  readonly emitiendo = signal(false);
  readonly duplicada = signal<DetalleOcDuplicada | null>(null);

  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));

  readonly pesos = pesos;
  readonly proveedores = this.cot.proveedores();
  /** Requerimiento elegido en «Solicitud» al abrir desde el menú ('' = Sin solicitud). */
  readonly solicitud = signal('');
  /** Requerimiento a ordenar: el de «Generar OC» o el elegido en «Solicitud»; sin ninguno, OC sin requerimiento. */
  readonly requerimientoId = computed(() => this.ctx.ocRequerimientoId() ?? (this.solicitud() || null));
  /** Desde el menú se puede cambiar la Solicitud; con «Generar OC» viene fija. */
  readonly eligeSolicitud = computed(() => !this.ctx.ocRequerimientoId());
  readonly pendientesOc = computed(() => { this.ctx.reloj(); this.svc.ordenes(); return this.svc.pendientesDeOc(); });
  readonly productos = computed(() => this.svc.productosActivos());
  readonly opcionesProducto = computed(() => this.productos().map((p) => ({ id: p.id, etiqueta: `${p.codigo} · ${p.nombre}` })));

  /** OC sin requerimiento (WI-043): datos del formulario. IVA 19 % como las ofertas por defecto. */
  readonly ind = signal<DatosOcIndependiente>(formularioVacio());
  /** Producto de la OC independiente que bloquea por duplicidad (nombre para el aviso). */
  readonly productoDuplicado = signal('');
  readonly camposMal = signal<string[]>([]);
  /** OC sin requerimiento: el formulario se muestra a todos los roles; solo Compras puede diligenciarlo. */
  readonly independiente = computed(() => !this.ctx.ocConsultaId() && !this.requerimientoId());
  /** Rol sin permiso para crear OC: el formulario se ve deshabilitado con su alerta. */
  readonly soloLectura = computed(() => this.independiente() && !this.puedeActuar());
  readonly totalIndependiente = computed(() => {
    const d = this.ind();
    return Math.round(d.lineas.reduce((a, l) => a + this.totalLinea(l, d.ivaPct), 0));
  });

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
      lineas: this.lineasVista(oc),
      envio: !consulta ? 'Se enviará al emitir'
        : envio?.estado === 'ERROR' ? 'Error de envío'
        : envio || oc.requerimientoId?.startsWith('demo-') ? 'Enviada' : 'Enviando…'
    };
  });
  /** Líneas de la OC con su valor con IVA; el descuento de la oferta se reparte para que sumen el total de la OC. */
  private lineasVista(oc: OrdenCompra) {
    const lineas = lineasDeOc(oc);
    const iva = 1 + oc.ivaPct / 100;
    const bruto = lineas.reduce((a, l) => a + l.valorUnitario * l.cantidad * iva, 0);
    const f = bruto > 0 ? oc.valorTotal / bruto : 1;
    return lineas.map((l) => ({
      codigo: this.svc.codigoProducto(l.productoId), insumo: l.insumo, cantidad: l.cantidad,
      unitario: pesos(bruto > 0 ? l.valorUnitario * iva * f : oc.valorTotal / oc.cantidad), total: pesos(bruto > 0 ? l.valorUnitario * l.cantidad * iva * f : oc.valorTotal)
    }));
  }
  readonly envioTexto = computed(() => this.vista()?.envio ?? 'Se enviará al emitir');

  constructor() {
    // Al abrir con «Generar OC», prepara el borrador heredado del requerimiento (o muestra en rojo por qué no se puede).
    effect(() => {
      const id = this.requerimientoId();
      const consulta = this.ctx.ocConsultaId();
      const puede = this.puedeActuar();
      untracked(() => {
        this.sede.set(null); this.pago.set(null); this.errorPago.set('');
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
    const n = this.svc.sedesActivas(productoId), total = this.sedes.length;
    return n === total ? `Activo en las ${n} sedes` : `Activo en ${n} de ${total} sedes`;
  }

  elegirSolicitud(e: Event): void {
    this.error.set(''); this.camposMal.set([]);
    this.solicitud.set((e.target as HTMLSelectElement).value);
  }
  numero(e: Event): number | null {
    const v = (e.target as HTMLInputElement | HTMLSelectElement).value;
    return v === '' ? null : Number(v);
  }
  editar(parcial: Partial<Pick<DatosOcIndependiente, 'proveedorId' | 'ivaPct'>>): void { this.ind.update((d) => ({ ...d, ...parcial })); }
  /** Edita una fila; al elegir el producto de la última se agrega una fila en blanco (como el grid de Crear solicitud). */
  editarLinea(i: number, parcial: Partial<LineaOcIndependiente>): void {
    this.ind.update((d) => {
      const lineas = d.lineas.map((l, k) => (k === i ? { ...l, ...parcial } : l));
      if (lineas[lineas.length - 1].productoId != null) lineas.push({ productoId: null, cantidad: null, valorUnitario: null });
      return { ...d, lineas };
    });
  }
  quitarLinea(i: number): void { this.ind.update((d) => ({ ...d, lineas: d.lineas.filter((_, k) => k !== i) })); }
  totalLinea(l: LineaOcIndependiente, iva = this.ind().ivaPct): number { return (l.cantidad ?? 0) * (l.valorUnitario ?? 0) * (1 + iva / 100); }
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
      const oc = await this.svc.emitir(id, { sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: pago, reconocerDuplicidad: reconocer });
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
      const oc = this.svc.emitirIndependiente(this.ind(), { sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: this.pagoActual(), reconocerDuplicidad: reconocer });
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
    this.ind.set(formularioVacio());
    this.camposMal.set([]);
    this.productoDuplicado.set('');
    this.sede.set(null);
    this.pago.set(null);
  }

  /** PDF de la orden de compra abierto en un visor (el mismo que recibe el proveedor). */
  readonly visor = signal<{ numero: string; fecha: string; proveedor: string; total: string; url: SafeResourceUrl; crudo: string } | null>(null);
  async verPdf(): Promise<void> {
    const oc = this.vista()?.oc;
    if (!oc) return;
    try {
      const bytes = await this.envios.pdfDe(oc.id);
      this.cerrarVisor();
      const crudo = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
      const v = this.vista()!;
      this.visor.set({ numero: oc.numero ?? '', fecha: oc.fecha.slice(0, 10), proveedor: v.proveedor, total: v.total, url: this.sanitizer.bypassSecurityTrustResourceUrl(crudo), crudo });
    } catch (e) { this.mostrarError(e); }
  }
  imprimir(marco: HTMLIFrameElement): void { marco.contentWindow?.print(); }
  cerrarVisor(): void {
    const v = this.visor();
    if (v) URL.revokeObjectURL(v.crudo);
    this.visor.set(null);
  }
  ngOnDestroy(): void { this.cerrarVisor(); }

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
