import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { AtajosService } from '../../../../core/atajos/atajos.service';
import { ACTORES_COMPRAS, SedeId } from '../../models/enums';
import { DetalleOcDuplicada, OrdenCompra, SEDES_ENTREGA } from '../../models/orden-compra.model';
import { CotizacionService } from '../../services/cotizacion.service';
import { EnvioOcService } from '../../services/envio-oc.service';
import { OrdenCompraService } from '../../services/orden-compra.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { OrdenDuplicadaModalComponent } from './orden-duplicada-modal/orden-duplicada-modal.component';

const pesos = (n: number) => '$ ' + Math.round(n).toLocaleString('es-CO');
const PANEL = 'mnu_sum_proc_soli_cons_soli';

/**
 * Orden de compra asistida (WI-040, tablero OrdenCompra; mnu_sum_proc_comp_orde). El Auxiliar llega con «Generar OC»
 * desde Requerimientos: la OC hereda solicitud, código, proveedor y valor (RULE-016/017), se parametriza entrega y pago
 * (RULE-020) y al emitir se envía en PDF con reintento automático (RULE-021). Otra OC abierta del mismo producto
 * bloquea la emisión (RULE-019) y solo deja ir a esa OC, que se muestra en esta misma pantalla en modo consulta.
 */
@Component({
  selector: 'app-orden-compra',
  standalone: true,
  imports: [ExpedienteDrawerComponent, OrdenDuplicadaModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css', './orden-compra.css'],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Orden de compra</h2>
          <div class="breadcrumbs">Suministros / Insumos / <span class="active-crumb">Orden de compra</span></div>
        </div>
        <button type="button" class="btn-sec oc-volver" data-testid="volver-panel" (click)="volver()">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>
          Volver al panel
        </button>
      </div>
      <div class="content-body">
        @if (mensaje()) { <p class="msg ok" data-testid="mensaje-oc">{{ mensaje() }}</p> }
        @if (vista(); as v) {
          <section class="oc-card" data-testid="oc-asistida">
            <div class="oc-titulo">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#226cb6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"></path><path d="M14 3v5h5M9 13h6M9 17h6"></path></svg>
              <h3>Orden de compra asistida</h3>
              @if (v.consulta) { <span class="oc-chip" data-testid="oc-numero">OC {{ v.oc.numero }}</span> }
            </div>
            <div class="oc-datos">
              <div><span class="oc-et">Solicitud</span><span class="oc-val" data-testid="oc-solicitud">{{ v.oc.requerimientoNumero }}</span></div>
              <div>
                <span class="oc-et">Código</span><span class="oc-val" data-testid="oc-codigo">{{ v.codigo }}</span>
                <span class="oc-et" data-testid="oc-sedes">{{ v.sedesTexto }}</span>
              </div>
              <div>
                <span class="oc-et">Proveedor</span><span class="oc-val" data-testid="oc-proveedor">{{ v.proveedor }}</span>
                <span class="oc-et">Selección aprobada</span>
              </div>
              <div>
                <span class="oc-et">Valor total</span><span class="oc-val" data-testid="oc-total">{{ v.total }}</span>
                <span class="oc-et">IVA incluido</span>
              </div>
            </div>
            <div class="oc-tabla">
              <table>
                <thead><tr><th>Código</th><th>Producto</th><th class="n">Cantidad</th><th class="n">Valor unitario</th><th class="n">Total</th></tr></thead>
                <tbody>
                  <tr data-testid="oc-linea"><td>{{ v.codigo }}</td><td>{{ v.oc.insumo }}</td><td class="n">{{ v.oc.cantidad }}</td><td class="n">{{ v.unitario }}</td><td class="n">{{ v.total }}</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="oc-card">
            <div class="oc-titulo">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#226cb6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"></path></svg>
              <h3>Parametrización</h3>
            </div>
            <div class="oc-param">
              <label class="oc-campo">Sede de entrega
                @if (editable()) {
                  <select data-testid="sel-sede" (change)="sede.set($any($event.target).value)">
                    @for (s of sedes; track s) { <option [value]="s" [selected]="s === sedeActual()">{{ s }}</option> }
                  </select>
                } @else { <span class="oc-caja" data-testid="oc-sede">{{ v.oc.sedeEntregaId }}</span> }
              </label>
              <label class="oc-campo">Modalidad de pago
                @if (editable()) {
                  <select data-testid="sel-pago" (change)="pago.set($any($event.target).value)">
                    @for (m of svc.modalidades; track m) { <option [value]="m" [selected]="m === pagoActual()">{{ m }}</option> }
                  </select>
                } @else { <span class="oc-caja" data-testid="oc-pago">{{ v.oc.modalidadPago }}</span> }
              </label>
              <label class="oc-campo">Horario de recepción de la sede
                <span class="oc-caja oc-caja--lectura" data-testid="horario">{{ horario(editable() ? sedeActual() : v.oc.sedeEntregaId) }}</span>
              </label>
            </div>
            @if (errorPago()) { <p class="oc-error" data-testid="error-pago">{{ errorPago() }}</p> }
          </section>

          <section class="oc-card">
            <div class="oc-titulo">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#226cb6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"></path></svg>
              <h3>Envío al proveedor</h3>
            </div>
            <div class="oc-envio" data-testid="oc-envio">
              <span class="oc-chip" [class.oc-chip--error]="v.envio === 'Error de envío'" data-testid="oc-envio-estado">{{ v.envio }}</span>
              <span class="oc-et">PDF con firma y horarios de la sede · reintento automático ante fallas</span>
              @if (v.envio === 'Error de envío' && puedeActuar()) {
                <button type="button" class="btn-sec" data-testid="btn-reenviar" (click)="reenviar(v.oc.requerimientoId)">Reenviar</button>
              }
            </div>
          </section>

          @if (error()) { <p class="oc-error" data-testid="error-oc">{{ error() }}</p> }
          @if (editable()) {
            <div class="oc-pie">
              <button type="button" class="btn-sec" data-testid="btn-cancelar" (click)="volver()">Cancelar</button>
              <button type="button" class="pri oc-emitir" data-testid="btn-emitir" [disabled]="emitiendo()" (click)="emitir()">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"></path></svg>
                Emitir orden de compra
              </button>
            </div>
          }
        } @else {
          @if (error()) { <p class="oc-error" data-testid="error-oc">{{ error() }}</p> }
          <div class="content-card"><p class="vacio vacio-card" data-testid="sin-oc">No hay requerimientos pendientes de orden de compra.</p></div>
        }
      </div>
    </div>
    @if (duplicada(); as d) { <app-orden-duplicada-modal [detalle]="d" [producto]="vista()?.oc?.insumo ?? ''" (ver)="verExistente($event)" /> }
    <app-expediente-drawer />
  `
})
export class OrdenCompraComponent {
  readonly svc = inject(OrdenCompraService);
  private readonly envios = inject(EnvioOcService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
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

  /** Requerimiento a ordenar: el de «Generar OC» o, sin él, el primero pendiente. */
  readonly requerimientoId = computed(() => this.ctx.ocRequerimientoId() ?? this.svc.pendientes()[0]?.id ?? null);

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

  readonly editable = computed(() => !!this.ocMostrada() && !this.ocMostrada()!.consulta && this.puedeActuar());
  readonly sedeActual = computed<SedeId>(() => this.sede() ?? this.ocMostrada()?.oc.sedeEntregaId ?? 'HIC');
  readonly pagoActual = computed(() => {
    const m = this.ocMostrada();
    return this.pago() ?? (m ? this.svc.modalidadSugerida(m.oc.requerimientoId) : '');
  });

  readonly vista = computed(() => {
    const m = this.ocMostrada();
    if (!m) return null;
    const { oc, consulta } = m;
    this.envios.envios();
    const n = this.svc.sedesActivas(oc.productoId);
    const envio = this.envios.envioDe(oc.requerimientoId);
    const total = this.sedes.length;
    return {
      oc, consulta,
      codigo: this.svc.codigoProducto(oc.productoId),
      sedesTexto: n === total ? `Activo en las ${n} sedes` : `Activo en ${n} de ${total} sedes`,
      proveedor: this.cot.proveedor(oc.proveedorId)?.nombre ?? String(oc.proveedorId),
      total: pesos(oc.valorTotal),
      unitario: pesos(oc.valorTotal / oc.cantidad),
      envio: !consulta ? 'Se enviará al emitir'
        : envio?.estado === 'ERROR' ? 'Error de envío'
        : envio || oc.requerimientoId.startsWith('demo-') ? 'Enviada' : 'Enviando…'
    };
  });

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

  async emitir(): Promise<void> {
    const m = this.ocMostrada();
    if (!m || m.consulta) return;
    this.error.set(''); this.errorPago.set(''); this.mensaje.set('');
    const pago = this.pagoActual();
    if (!pago) { this.errorPago.set('Selecciona la modalidad de pago.'); return; }
    const sede = this.sedeActual();
    const id = m.oc.requerimientoId;
    this.emitiendo.set(true);
    try {
      const oc = await this.svc.emitir(id, { sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: pago });
      this.ctx.ocConsultaId.set(oc.id);
      const envio = await this.envios.enviar(id);
      this.mensaje.set(envio.estado === 'ENVIADO'
        ? `Orden de compra ${oc.numero} emitida y enviada al proveedor.`
        : `Orden de compra ${oc.numero} emitida. El envío falló tras ${envio.intentos} intentos: ${envio.ultimoError}`);
    } catch (e) {
      if (e instanceof ServicioError && e.code === 'OC_DUPLICADA') this.duplicada.set(e.detalle as DetalleOcDuplicada);
      else this.mostrarError(e);
    } finally {
      this.emitiendo.set(false);
    }
  }

  async reenviar(requerimientoId: string): Promise<void> {
    this.error.set('');
    try {
      const envio = await this.envios.reenviar(requerimientoId);
      if (envio.estado === 'ENVIADO') this.mensaje.set(`Orden de compra ${envio.ocNumero} enviada al proveedor.`);
    } catch (e) { this.mostrarError(e); }
  }

  /** «Ver orden existente»: la OC previa se abre en esta misma pantalla en modo consulta. */
  verExistente(ocId: string): void {
    this.duplicada.set(null);
    this.mensaje.set('');
    this.ctx.ocConsultaId.set(ocId);
  }

  volver(): void {
    this.ctx.ocConsultaId.set(null);
    this.ctx.ocRequerimientoId.set(null);
    this.atajos.irA(PANEL);
  }

  private mostrarError(e: unknown): void {
    if (!(e instanceof ServicioError)) throw e;
    this.error.set(e.message);
  }
}
