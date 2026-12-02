import { ACTORES_COMPRAS } from '../../models/enums';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SedeId } from '../../models/enums';
import { DatosHomologoOC, DetalleOcDuplicada, SEDES_ENTREGA } from '../../models/orden-compra.model';
import { CotizacionService } from '../../services/cotizacion.service';
import { OrdenCompraService } from '../../services/orden-compra.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { EnvioOcComponent } from './envio/envio-oc.component';
import { OrdenDuplicadaModalComponent } from './orden-duplicada-modal/orden-duplicada-modal.component';

/**
 * FEATURE-018..020 Orden de compra asistida (mnu_sum_proc_comp_orde): hereda los datos del requerimiento,
 * valida código activo/proveedor asociado (RULE-016), duplicidad (RULE-019) y entrega/pago (RULE-020).
 * El PDF y el envío de la OC son de WI-007.
 */
@Component({
  selector: 'app-orden-compra',
  standalone: true,
  imports: [ExpedienteDrawerComponent, OrdenDuplicadaModalComponent, EnvioOcComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css', '../cotizaciones/cotizaciones.css'],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Orden de compra</h2>
          <div class="breadcrumbs">Suministros / Proceso de compra / <span class="active-crumb">Orden de compra</span></div>
        </div>
      </div>
      <div class="content-body">
        @if (mensaje(); as m) {
          <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-oc">{{ m.texto }}</div>
        }
        <div class="msg aviso" data-testid="aviso-q007">Estados "abiertos" de OC y modalidades de pago son provisionales (Q-007, Q-022).</div>
        @if (!puedeActuar()) { <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: solo Compras prepara y emite la OC.</div> }

        @for (f of filas(); track f.req.id) {
          <div class="content-card tarjeta-req" data-testid="fila-oc">
            <div class="req-cab">
              <button type="button" class="link titulo" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button>
              <span class="meta">{{ f.insumo }} · Cant. {{ f.req.items[0].cantidad }} · {{ f.proveedor }}</span>
              @if (f.homologo) { <span class="chip" data-testid="chip-homologo">Por homólogo</span> }
              <span class="espacio"></span>
              @if (f.oc) { <span class="chip" data-testid="chip-borrador">Borrador</span> }
              @if (puedeActuar() && !f.oc) { <button type="button" class="pri" data-testid="btn-preparar" (click)="preparar(f.req.id)">Preparar OC</button> }
            </div>
            @if (f.homologo && !f.oc && puedeActuar()) {
              <div class="form-oferta" style="margin-top:0;padding-top:12px" data-testid="datos-homologo">
                <label class="campo ancho2">Proveedor del homólogo
                  <select data-testid="sel-prov-homologo" (change)="homologoCampo(f.req.id, 'proveedorId', $event)">
                    <option value="">Seleccione…</option>
                    @for (pv of proveedores(); track pv.id) { <option [value]="pv.id">{{ pv.nombre }}</option> }
                  </select>
                </label>
                <label class="campo">Valor unitario
                  <input type="number" min="0" data-testid="in-valor-homologo" (input)="homologoCampo(f.req.id, 'valorUnitario', $event)" />
                </label>
                <label class="campo">IVA %
                  <input type="number" min="0" data-testid="in-iva-homologo" [value]="19" (input)="homologoCampo(f.req.id, 'ivaPct', $event)" />
                </label>
              </div>
            }
            @if (f.oc; as oc) {
              <dl data-testid="oc-heredada">
                <dt>REQ-ID</dt><dd>{{ oc.requerimientoNumero }}</dd>
                <dt>Insumo</dt><dd>{{ oc.insumo }}</dd>
                <dt>Cantidad</dt><dd>{{ oc.cantidad }}</dd>
                <dt>Proveedor</dt><dd>{{ f.proveedor }}</dd>
                <dt>Valor unitario</dt><dd>{{ oc.valorUnitario }} (IVA {{ oc.ivaPct }}%)</dd>
                <dt>Valor adjudicado</dt><dd>{{ oc.valorTotal }}</dd>
              </dl>
              @if (puedeActuar()) {
                <div class="form-oferta" style="margin-top:0;padding-top:12px">
                  <label class="campo ancho2">Sede de entrega
                    <select data-testid="sel-sede" (change)="cambiarSede(f.req.id, $event)">
                      @for (s of sedes; track s.id) { <option [value]="s.id" [selected]="s.id === sedeDe(f.req.id, oc.sedeEntregaId)">{{ s.id }} — {{ s.nombre }}</option> }
                    </select>
                  </label>
                  <label class="campo ancho2">Modalidad de pago
                    <select data-testid="sel-pago" (change)="cambiarPago(f.req.id, $event)">
                      <option value="">Seleccione…</option>
                      @for (m of svc.modalidades; track m) { <option [value]="m">{{ m }}</option> }
                    </select>
                  </label>
                  <label class="campo ancho4">Dirección de entrega
                    <input data-testid="in-direccion" [value]="direccionDe(f.req.id, oc.sedeEntregaId)" (input)="cambiarDireccion(f.req.id, $event)" />
                  </label>
                  <p class="vacio ancho4" data-testid="horario">Horario de recepción de la sede: {{ horario(sedeDe(f.req.id, oc.sedeEntregaId)) }}</p>
                  <div class="acciones-form"><button type="button" class="pri" data-testid="btn-emitir" (click)="emitir(f.req.id)">Emitir OC</button></div>
                </div>
              }
            }
          </div>
        } @empty {
          <div class="content-card"><p class="vacio vacio-card" data-testid="sin-oc">No hay requerimientos pendientes de orden de compra.</p></div>
        }

        @if (emitidas().length) {
          <div class="content-card">
            <h3 class="card-title">Órdenes emitidas</h3>
            <table class="data-table" data-testid="tabla-emitidas">
              <thead><tr><th>OC</th><th>REQ-ID</th><th>Insumo</th><th class="n-num">Cant.</th><th>Sede</th><th>Pago</th></tr></thead>
              <tbody>
                @for (o of emitidas(); track o.id) {
                  <tr data-testid="fila-emitida"><td>{{ o.numero }}</td><td>{{ o.requerimientoNumero }}</td><td>{{ o.insumo }}</td><td class="n-num">{{ o.cantidad }}</td><td>{{ o.sedeEntregaId }}</td><td>{{ o.modalidadPago }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
        <app-envio-oc />
      </div>
    </div>
    @if (duplicada(); as d) { <app-orden-duplicada-modal [detalle]="d" (cerrar)="duplicada.set(null)" /> }
    <app-expediente-drawer />
  `
})
export class OrdenCompraComponent {
  readonly svc = inject(OrdenCompraService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly sedes = (Object.keys(SEDES_ENTREGA) as SedeId[]).map((id) => ({ id, nombre: SEDES_ENTREGA[id].nombre }));
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly duplicada = signal<DetalleOcDuplicada | null>(null);
  private readonly sede = signal<Record<string, SedeId>>({});
  private readonly pago = signal<Record<string, string>>({});
  private readonly direccion = signal<Record<string, string>>({});

  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly proveedores = computed(() => this.cot.proveedores());
  private readonly homologo = signal<Record<string, Partial<DatosHomologoOC>>>({});
  readonly emitidas = computed(() => this.svc.ordenes().filter((o) => o.estado === 'EMITIDA'));
  readonly filas = computed(() => {
    this.svc.ordenes();
    return this.svc.pendientes().map((req) => {
      const prod = this.svc.productoDe(req);
      const oc = this.svc.ordenDe(req.id);
      const provId = oc?.proveedorId;
      return {
        req, homologo: this.svc.esHomologo(req.id), oc: oc?.estado === 'BORRADOR' ? oc : undefined, insumo: prod?.nombre ?? req.items[0]?.descripcionNuevo ?? '',
        proveedor: provId ? this.cot.proveedor(provId)?.nombre ?? String(provId) : this.svc.esHomologo(req.id) ? 'A definir (homólogo)' : 'Se hereda del comparativo'
      };
    });
  });

  sedeDe(id: string, porDefecto: SedeId | null): SedeId { return this.sede()[id] ?? porDefecto ?? 'HIC'; }
  direccionDe(id: string, porDefecto: SedeId | null): string { return this.direccion()[id] ?? SEDES_ENTREGA[this.sedeDe(id, porDefecto)].direccion; }
  horario(sede: SedeId): string { return SEDES_ENTREGA[sede].horario; }

  cambiarSede(id: string, e: Event): void {
    this.sede.update((m) => ({ ...m, [id]: (e.target as HTMLSelectElement).value as SedeId }));
    this.direccion.update((m) => { const { [id]: _quitar, ...resto } = m; return resto; });
  }
  cambiarPago(id: string, e: Event): void { this.pago.update((m) => ({ ...m, [id]: (e.target as HTMLSelectElement).value })); }
  cambiarDireccion(id: string, e: Event): void { this.direccion.update((m) => ({ ...m, [id]: (e.target as HTMLInputElement).value })); }

  homologoCampo(id: string, campo: keyof DatosHomologoOC, e: Event): void {
    const v = Number((e.target as HTMLInputElement).value);
    this.homologo.update((m) => ({ ...m, [id]: { ...m[id], [campo]: v } }));
  }

  preparar(id: string): void {
    this.mensaje.set(null);
    try {
      const h = this.homologo()[id];
      this.svc.generarBorrador(id, undefined, h ? { proveedorId: h.proveedorId ?? 0, valorUnitario: h.valorUnitario ?? 0, ivaPct: h.ivaPct ?? 19 } : undefined);
      this.mensaje.set({ tipo: 'ok', texto: 'Borrador de OC preparado con los datos heredados del requerimiento.' });
    } catch (e) { this.error(e); }
  }

  async emitir(id: string): Promise<void> {
    this.mensaje.set(null);
    const oc = this.svc.ordenDe(id);
    const sede = this.sedeDe(id, oc?.sedeEntregaId ?? null);
    try {
      if (oc && oc.sedeEntregaId !== sede) this.svc.generarBorrador(id, sede);
      const e = await this.svc.emitir(id, {
        sedeEntregaId: sede, direccionEntrega: this.direccionDe(id, oc?.sedeEntregaId ?? null), modalidadPago: this.pago()[id] ?? ''
      });
      this.mensaje.set({ tipo: 'ok', texto: `OC ${e.numero} emitida. El requerimiento pasa a OC_EMITIDA.` });
    } catch (e) {
      if (e instanceof ServicioError && e.code === 'OC_DUPLICADA') this.duplicada.set(e.detalle as DetalleOcDuplicada);
      this.error(e);
    }
  }

  private error(e: unknown): void {
    if (!(e instanceof ServicioError)) throw e;
    this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
  }
}
