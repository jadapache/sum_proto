import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CotizacionService } from '../../../services/cotizacion.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';

/** Pestaña Ofertas (API-010/011): registra cotizaciones de proveedores invitados y cierra la recepción. */
@Component({
  selector: 'app-ofertas-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) {
      <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-ofertas">{{ m.texto }}</div>
    }
    @if (!puedeActuar()) {
      <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: solo Compras registra ofertas.</div>
    }
    <div class="content-card">
      @if (enCotizacion().length) {
        <label class="campo">Requerimiento
          <select data-testid="sel-req" (change)="elegir($event)">
            <option value="">Seleccione…</option>
            @for (r of enCotizacion(); track r.id) { <option [value]="r.id" [selected]="r.id === reqId()">{{ r.numero }}</option> }
          </select>
        </label>
        @if (reqId(); as id) {
          <table class="data-table" data-testid="tabla-ofertas">
            <thead><tr><th>Proveedor</th><th>Valor unit.</th><th>IVA %</th><th>Desc. %</th><th>Pago</th><th>Entrega (d)</th><th>Garantía</th><th>Validez (d)</th></tr></thead>
            <tbody>
              @for (o of ofertas(); track o.id) {
                <tr data-testid="fila-oferta">
                  <td>{{ nombreProv(o.proveedorId) }}</td><td>{{ o.valorUnitario }}</td><td>{{ o.ivaPct }}</td><td>{{ o.descuentoPct }}</td>
                  <td>{{ o.formaPago }}</td><td>{{ o.tiempoEntregaDias }}</td><td>{{ o.garantia }}</td><td>{{ o.validezDias }}</td>
                </tr>
              } @empty {
                <tr><td colspan="8" class="vacio" data-testid="sin-ofertas">Aún no hay ofertas registradas.</td></tr>
              }
            </tbody>
          </table>
          @if (puedeActuar()) {
            <div class="row-form" data-testid="form-oferta">
              <select data-testid="sel-proveedor" (change)="set('proveedorId', $event)">
                <option value="">Proveedor…</option>
                @for (p of invitados(); track p.id) { <option [value]="p.id">{{ p.nombre }}</option> }
                <option value="999">Proveedor no invitado (prueba)</option>
              </select>
              <input data-testid="in-valor" type="number" placeholder="Valor unitario" (input)="set('valorUnitario', $event)" />
              <input data-testid="in-iva" type="number" placeholder="IVA %" value="19" (input)="set('ivaPct', $event)" />
              <input data-testid="in-desc" type="number" placeholder="Descuento %" value="0" (input)="set('descuentoPct', $event)" />
              <input data-testid="in-pago" placeholder="Forma de pago" (input)="set('formaPago', $event)" />
              <input data-testid="in-entrega" type="number" placeholder="Entrega (días)" (input)="set('tiempoEntregaDias', $event)" />
              <input data-testid="in-garantia" placeholder="Garantía" (input)="set('garantia', $event)" />
              <input data-testid="in-validez" type="number" placeholder="Validez (días)" (input)="set('validezDias', $event)" />
              <button type="button" class="pri" data-testid="btn-registrar" (click)="registrar(id)">Registrar oferta</button>
              <button type="button" class="btn-sec" data-testid="btn-cerrar" (click)="cerrar(id)">Cerrar ofertas</button>
            </div>
          }
        }
      } @else {
        <p class="vacio vacio-card" data-testid="sin-cotizacion">No hay requerimientos en cotización.</p>
      }
    </div>
  `
})
export class OfertasTabComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly reqId = signal<string | null>(null);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  private form: Record<string, string> = { ivaPct: '19', descuentoPct: '0' };

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-05');
  readonly enCotizacion = computed(() => this.reqs.lista().filter((r) => r.estado === 'EN_COTIZACION'));
  readonly ofertas = computed(() => { const id = this.reqId(); return id ? this.cot.ofertas().filter((o) => o.requerimientoId === id) : []; });
  readonly invitados = computed(() => {
    const id = this.reqId();
    const rfq = id ? this.cot.rfqs().find((x) => x.requerimientoId === id) : undefined;
    return (rfq?.proveedorIds ?? []).map((p) => this.cot.proveedor(p)!).filter(Boolean);
  });

  nombreProv(id: number): string { return this.cot.proveedor(id)?.nombre ?? String(id); }

  elegir(e: Event): void { this.reqId.set((e.target as HTMLSelectElement).value || null); }
  set(campo: string, e: Event): void { this.form[campo] = (e.target as HTMLInputElement).value; }

  async registrar(id: string): Promise<void> {
    this.mensaje.set(null);
    const f = this.form;
    try {
      await this.cot.registrarOferta(id, {
        proveedorId: Number(f['proveedorId']), valorUnitario: Number(f['valorUnitario']),
        ivaPct: Number(f['ivaPct']), descuentoPct: Number(f['descuentoPct']), formaPago: f['formaPago'] ?? '',
        tiempoEntregaDias: Number(f['tiempoEntregaDias']), garantia: f['garantia'] ?? '', validezDias: Number(f['validezDias'])
      });
      this.mensaje.set({ tipo: 'ok', texto: 'Oferta registrada y agregada al expediente.' });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }

  cerrar(id: string): void {
    this.mensaje.set(null);
    try {
      const r = this.cot.cerrarOfertas(id);
      this.reqId.set(null);
      this.mensaje.set({ tipo: 'ok', texto: `Ofertas cerradas. ${r.numero} pasa a ${r.estado}.` });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }
}
