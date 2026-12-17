import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ACTORES_COMPRAS } from '../../../domain/models/enums';
import { ComparativoService } from '../../../data-access/services/comparativo.service';
import { CotizacionService } from '../../../data-access/services/cotizacion.service';
import { RequerimientoContextService } from '../../../data-access/services/requerimiento-context.service';
import { RequerimientoService } from '../../../data-access/services/requerimiento.service';
import { ServicioError } from '../../../data-access/services/servicio-error';
import { UsuarioService } from '../../../data-access/services/usuario.service';
import { pesos } from '@sahi/common';


/**
 * Cuadro comparativo y adjudicación (WI-038, tablero Cotizacion): solo los proveedores que respondieron; chip «Menor valor»;
 * si se elige otro, aviso con la diferencia en $ y % y justificación obligatoria; Cancelar / Adjudicar.
 */
@Component({
  selector: 'app-cuadro-comparativo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) { <div class="cc-msg" [class.cc-msg--error]="m.tipo === 'error'" data-testid="cc-mensaje">{{ m.texto }}</div> }
    <section class="cc-card" data-testid="cuadro-comparativo">
      <h3>Cuadro comparativo — {{ filas().length }} {{ filas().length === 1 ? 'proveedor confirmado' : 'proveedores confirmados' }}</h3>
      @if (filas().length) {
        <table class="cc-tabla">
          <thead><tr><th></th><th>Proveedor</th><th>Valor total con IVA</th><th>Entrega (días)</th><th>Pago</th><th>Garantía</th><th>Soportes</th></tr></thead>
          <tbody>
            @for (f of filas(); track f.ofertaId) {
              <tr data-testid="cc-fila" [class.cc-sel]="f.ofertaId === elegida()">
                <td><input type="radio" name="oferta" data-testid="cc-radio" [disabled]="!puedeActuar()" [checked]="f.ofertaId === elegida()" [attr.aria-label]="'Elegir ' + f.proveedor" (change)="elegidaManual.set(f.ofertaId)" /></td>
                <td>{{ f.proveedor }} @if (f.esMenor) { <span class="cc-chip" data-testid="chip-menor">Menor valor</span> }</td>
                <td>{{ pesos(f.valorComparable) }}</td><td>{{ f.tiempoEntregaDias }}</td><td>{{ f.formaPago }}</td><td>{{ f.garantia }}</td>
                <td data-testid="cc-soportes">{{ soportes(f.ofertaId) }}</td>
              </tr>
            }
          </tbody>
        </table>
        @if (puedeActuar() && adjudicable()) {
          <h4>Selección del proveedor</h4>
          @if (diferencia(); as d) {
            <p class="cc-aviso" data-testid="cc-aviso">No es la oferta de menor valor. Supera en {{ pesos(d.monto) }} ({{ d.porcentaje }} %) a {{ d.contra }}; requiere justificación.</p>
            <label class="cc-campo">Justificación
              <textarea rows="3" maxlength="500" data-testid="cc-justificacion" [class.cc-mal]="intento() && !justificacion().trim()" (input)="justificacion.set($any($event.target).value)"></textarea>
              @if (intento() && !justificacion().trim()) { <span class="cc-error" data-testid="cc-error-justificacion">La justificación es obligatoria.</span> }
            </label>
          }
          <div class="cc-pie">
            <button type="button" class="cc-btn" data-testid="cc-cancelar" (click)="cancelar()">Cancelar</button>
            <button type="button" class="cc-btn cc-pri" data-testid="cc-adjudicar" [disabled]="!elegida()" (click)="adjudicar()">Adjudicar</button>
          </div>
        }
      }
    </section>
  `,
  styles: `
    :host { display: block; }
    .cc-card { background: #fff; border: 1px solid #dee1e4; border-radius: 20px; padding: 16px 18px; margin-bottom: 16px; font-size: 13px; color: #24354e; }
    .cc-card h3 { margin: 0 0 10px; font-size: 15px; } .cc-card h4 { margin: 14px 0 6px; font-size: 13px; }
    .cc-msg { padding: 10px 14px; border-radius: 12px; background: #ecfdf5; color: #065f46; margin-bottom: 12px; font-size: 13px; } .cc-msg--error { background: #fef2f2; color: #991b1b; }
    .cc-tabla { width: 100%; border-collapse: collapse; font-size: 12px; } .cc-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; }
    .cc-tabla td { padding: 8px; border-bottom: 1px solid #eceef0; } .cc-sel { background: #eff6ff; }
    .cc-chip { margin-left: 6px; padding: 1px 8px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 10px; font-weight: 600; }
    .cc-aviso { margin: 0 0 8px; padding: 8px 12px; border-radius: 10px; background: #fef3c7; color: #92400e; }
    .cc-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 500; } .cc-campo textarea { padding: 8px 12px; border: 1px solid #dee1e4; border-radius: 12px; font: inherit; }
    .cc-mal { border-color: #dc2626 !important; background: #fef2f2; } .cc-error { color: #b91c1c; } .cc-vacio { color: #6b7480; margin: 0; }
    .cc-pie { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
    .cc-btn { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-weight: 500; cursor: pointer; }
    .cc-pri { background: #226cb6; border-color: #226cb6; color: #fff; } .cc-btn:disabled { opacity: .5; cursor: default; }
  `
})
export class CuadroComparativoComponent {
  private readonly svc = inject(ComparativoService);
  private readonly cot = inject(CotizacionService);
  private readonly reqs = inject(RequerimientoService);
  private readonly usuarios = inject(UsuarioService);
  private readonly ctx = inject(RequerimientoContextService);

  readonly pesos = pesos;
  readonly elegidaManual = signal<string | null>(null);
  readonly justificacion = signal('');
  readonly intento = signal(false);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  private readonly reqId = computed(() => this.ctx.cotizacionAbiertaId());
  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  /** WI-043 (D-17): el cuadro se muestra siempre con los proveedores confirmados (con oferta); se adjudica en cotización o comparativo. */
  readonly adjudicable = computed(() => {
    const id = this.reqId();
    this.cot.ofertas();
    const r = id ? this.reqs.lista().find((x) => x.id === id) : undefined;
    return !!r && !r.cancelacion && (r.etapa === 'EN_COTIZACION' || r.etapa === 'EN_COMPARATIVO');
  });
  readonly filas = computed(() => { const id = this.reqId(); this.cot.ofertas(); return id ? this.svc.filas(id) : []; });
  /** Sin elección manual, se sugiere la de menor valor. */
  readonly elegida = computed(() => this.elegidaManual() ?? this.filas().find((f) => f.esMenor)?.ofertaId ?? null);
  /** Diferencia contra la de menor valor cuando la elegida no lo es. */
  readonly diferencia = computed(() => {
    const e = this.filas().find((f) => f.ofertaId === this.elegida());
    const menor = this.filas()[0];
    if (!e || !menor || e.esMenor) return null;
    const monto = e.valorComparable - menor.valorComparable;
    return { monto, porcentaje: Math.round((monto / menor.valorComparable) * 1000) / 10, contra: menor.proveedor };
  });

  /** Soportes de la oferta («1 de 1»): el modelo guarda un solo soporte por oferta. */
  soportes(ofertaId: string): string {
    const o = this.cot.ofertas().find((x) => x.id === ofertaId);
    return o?.soporte ? '1 de 1' : '0 de 1';
  }

  cancelar(): void {
    this.elegidaManual.set(null);
    this.justificacion.set('');
    this.intento.set(false);
    this.mensaje.set(null);
    this.ctx.cotizacionAbiertaId.set(null); // igual que «Cerrar»
  }

  async adjudicar(): Promise<void> {
    const id = this.reqId();
    const oferta = this.elegida();
    if (!id || !oferta) return;
    this.intento.set(true);
    if (this.diferencia() && !this.justificacion().trim()) return;
    this.mensaje.set(null);
    try {
      // Sin paso «Cerrar ofertas» en el tablero: al adjudicar se cierra la recepción de ofertas (EN_COTIZACION → EN_COMPARATIVO).
      if (this.reqs.obtener(id).etapa === 'EN_COTIZACION') this.cot.cerrarOfertas(id);
      await this.svc.seleccionar(id, oferta, this.justificacion());
      this.mensaje.set({ tipo: 'ok', texto: 'Proveedor adjudicado. El requerimiento queda Cotizado.' });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: e.message });
    }
  }
}
