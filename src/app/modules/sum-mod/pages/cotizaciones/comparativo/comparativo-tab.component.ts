import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BASES_MENOR_VALOR, BaseMenorValor } from '../../../models/comparativo.model';
import { ComparativoService } from '../../../services/comparativo.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';

/** Pestaña Comparativo/Tabulación (FEATURE-011..013): sugiere menor valor, selecciona y adjudica o pide sobrecosto. */
@Component({
  selector: 'app-comparativo-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) {
      <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-comp">{{ m.texto }}</div>
    }
    <div class="msg aviso" data-testid="aviso-q016">Base de "menor valor" provisional (Q-016 abierta); cámbiala si Compras define otra.</div>
    @if (!puedeActuar()) {
      <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: solo Compras selecciona la oferta.</div>
    }
    <div class="content-card">
      @if (pendientes().length) {
        <div class="form-oferta" style="margin-top:0;padding-top:0;border-top:0">
          <label class="campo ancho2">Requerimiento en comparativo
            <select data-testid="sel-req-comp" (change)="elegir($event)">
              <option value="">Seleccione…</option>
              @for (r of pendientes(); track r.id) { <option [value]="r.id" [selected]="r.id === reqId()">{{ r.numero }}</option> }
            </select>
          </label>
          <label class="campo ancho2">Base de comparación
            <select data-testid="sel-base" (change)="base($event)">
              @for (b of bases; track b.id) { <option [value]="b.id" [selected]="b.id === svc.base()">{{ b.nombre }}</option> }
            </select>
          </label>
        </div>
        @if (reqId()) {
          <div class="etiqueta">Ofertas ({{ filas().length }})</div>
          <table class="data-table" data-testid="tabla-comparativo">
            <thead><tr><th></th><th>Proveedor</th><th class="n-num">Valor comparable</th><th class="n-num">Unit.</th><th class="n-num">IVA %</th><th class="n-num">Desc. %</th><th>Pago</th><th class="n-num">Entrega (d)</th><th>Garantía</th></tr></thead>
            <tbody>
              @for (f of filas(); track f.ofertaId) {
                <tr data-testid="fila-comp" [class.sel]="f.ofertaId === elegida()">
                  <td><input type="radio" name="oferta" data-testid="rad-oferta" [disabled]="!puedeActuar()" [checked]="f.ofertaId === elegida()" (change)="elegidaManual.set(f.ofertaId)" /></td>
                  <td>{{ f.proveedor }} @if (f.esMenor) { <span class="chip" data-testid="chip-menor">Menor valor</span> }</td>
                  <td class="n-num">{{ f.valorComparable }}</td><td class="n-num">{{ f.valorUnitario }}</td><td class="n-num">{{ f.ivaPct }}</td><td class="n-num">{{ f.descuentoPct }}</td>
                  <td>{{ f.formaPago }}</td><td class="n-num">{{ f.tiempoEntregaDias }}</td><td>{{ f.garantia }}</td>
                </tr>
              }
            </tbody>
          </table>
          @if (puedeActuar()) {
            <div class="form-oferta" data-testid="form-seleccion">
              @if (!seleccionEsMenor()) {
                <label class="campo ancho4">Justificación de sobrecosto (obligatoria: la oferta no es la de menor valor)
                  <input data-testid="in-justificacion" (input)="justificacion.set($any($event.target).value)" />
                </label>
              }
              <div class="acciones-form">
                <button type="button" class="pri" data-testid="btn-seleccionar" (click)="seleccionar()">
                  {{ seleccionEsMenor() ? 'Adjudicar' : 'Solicitar aprobación de sobrecosto' }}
                </button>
              </div>
            </div>
          }
        }
      } @else {
        <p class="vacio vacio-card" data-testid="sin-comparativo">No hay requerimientos en comparativo.</p>
      }
    </div>
  `,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css']
})
export class ComparativoTabComponent {
  readonly svc = inject(ComparativoService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly bases = BASES_MENOR_VALOR;
  readonly reqId = signal<string | null>(null);
  readonly elegidaManual = signal<string | null>(null);
  readonly justificacion = signal('');
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-05');
  readonly pendientes = computed(() => this.svc.pendientes());
  readonly filas = computed(() => {
    this.svc.base(); this.svc.selecciones();
    const id = this.reqId();
    return id ? this.svc.filas(id) : [];
  });
  /** Por defecto se sugiere la de menor valor (RULE-010). */
  readonly elegida = computed(() => this.elegidaManual() ?? this.filas().find((f) => f.esMenor)?.ofertaId ?? null);
  readonly seleccionEsMenor = computed(() => !!this.filas().find((f) => f.ofertaId === this.elegida())?.esMenor);

  elegir(e: Event): void {
    this.reqId.set((e.target as HTMLSelectElement).value || null);
    this.elegidaManual.set(null);
    this.justificacion.set('');
  }
  base(e: Event): void { this.svc.fijarBase((e.target as HTMLSelectElement).value as BaseMenorValor); this.elegidaManual.set(null); }

  async seleccionar(): Promise<void> {
    this.mensaje.set(null);
    const id = this.reqId(), oferta = this.elegida();
    if (!id || !oferta) return;
    try {
      const r = await this.svc.seleccionar(id, oferta, this.justificacion());
      this.reqId.set(null);
      this.mensaje.set({ tipo: 'ok', texto: `${r.numero} pasa a ${r.estado}.` });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }
}
