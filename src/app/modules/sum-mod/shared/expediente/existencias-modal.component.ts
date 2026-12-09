import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';

/** «$ 238.000» (pesos sin decimales, separador de miles con punto). */
export const pesos = (v: number): string => '$ ' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/**
 * Modal «Existencias y antecedentes de compra» (WI-035, tablero DetalleExistencias): existencias por bodega, bodega de
 * consignación con su proveedor y antecedentes de compra con cantidad (H-06).
 */
@Component({
  selector: 'app-existencias-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="em-fondo" (click)="cerrar.emit()"></div>
    <div class="em-modal" data-testid="existencias-modal" role="dialog" aria-modal="true" aria-label="Existencias y antecedentes de compra">
      <div class="em-cab">
        <div>
          <h3>Existencias y antecedentes de compra</h3>
          <div class="em-prod">{{ producto()?.nombre }} · {{ producto()?.codigo }}</div>
        </div>
        <button type="button" class="em-x" aria-label="Cerrar" (click)="cerrar.emit()">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
      </div>
      <div class="em-cuerpo">
        <div class="em-sec"><b>Existencias por bodega</b><span>Total <b>{{ total(bodegas()) }}</b></span></div>
        <div class="em-caja">
          <table data-testid="existencias-bodegas">
            <tr><th>Bodega</th><th class="n">Disponible</th></tr>
            @for (b of bodegas(); track b.bodegaId) { <tr><td>{{ bodega(b.bodegaId) }}</td><td class="n">{{ b.existencia }}</td></tr> }
            @empty { <tr><td colspan="2" class="em-vacio">Sin existencias en bodega.</td></tr> }
          </table>
        </div>

        <div class="em-sec"><b>Bodega de consignación</b><span>Total <b>{{ total(consignacion()) }}</b></span></div>
        <div class="em-caja">
          <table data-testid="existencias-consignacion">
            <tr><th>Proveedor</th><th>Bodega</th><th class="n">Disponible</th></tr>
            @for (b of consignacion(); track b.bodegaId) {
              <tr><td>{{ b.proveedorConsignacion ?? '—' }}</td><td>{{ bodega(b.bodegaId) }}</td><td class="n">{{ b.existencia }}</td></tr>
            }
            @empty { <tr><td colspan="3" class="em-vacio">Sin existencias en consignación.</td></tr> }
          </table>
        </div>

        <div class="em-sec"><b>Antecedentes de compra</b><span>{{ antecedentes().length }} {{ antecedentes().length === 1 ? 'registro' : 'registros' }}</span></div>
        <div class="em-caja">
          <table data-testid="existencias-antecedentes">
            <tr><th>Fecha</th><th>Orden de compra</th><th>Proveedor</th><th class="n">Cantidad</th><th class="n">Valor unitario</th></tr>
            @for (a of antecedentes(); track a.ocNumero) {
              <tr><td>{{ a.fecha.slice(0, 10) }}</td><td>{{ a.ocNumero }}</td><td>{{ a.proveedor }}</td><td class="n">{{ a.cantidad ?? '—' }}</td><td class="n">{{ pesos(a.valorUnitario) }}</td></tr>
            }
            @empty { <tr><td colspan="5" class="em-vacio">Sin compras previas.</td></tr> }
          </table>
        </div>
        <div class="em-acciones"><button type="button" data-testid="existencias-cerrar" (click)="cerrar.emit()">Cerrar</button></div>
      </div>
    </div>
  `,
  styles: `
    .em-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .5); z-index: 1600; }
    .em-modal { position: fixed; top: 60px; left: 50%; transform: translateX(-50%); width: min(760px, 94vw); max-height: calc(100vh - 90px); overflow: auto;
      background: #fff; border-radius: 20px; box-shadow: 0 24px 60px rgba(13, 21, 32, .35); z-index: 1601; color: #24354e; }
    .em-cab { display: flex; justify-content: space-between; align-items: center; padding: 18px 24px; background: #f6faff; border-bottom: 1px solid #dee1e4; }
    .em-cab h3 { margin: 0; font-size: 18px; font-weight: 700; color: #14304f; }
    .em-prod { font-size: 12.5px; color: #5e5e5e; margin-top: 2px; }
    .em-x { border: 0; background: none; color: #5e5e5e; cursor: pointer; padding: 4px; }
    .em-cuerpo { padding: 4px 24px 22px; }
    .em-sec { display: flex; align-items: center; justify-content: space-between; margin: 18px 0 8px; }
    .em-sec > b { font-size: 14px; color: #14304f; } .em-sec > span { font-size: 12.5px; color: #5e5e5e; } .em-sec span b { color: #14304f; font-weight: 600; }
    .em-caja { border: 1px solid #dee1e4; border-radius: 12px; overflow: hidden; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; padding: 9px 14px; font-size: 13px; font-weight: 700; color: #14304f; background: #d7e5f2; }
    td { padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #eceef0; color: #24354e; }
    .n { text-align: right; } .em-vacio { color: #5e5e5e; }
    .em-acciones { display: flex; justify-content: flex-end; margin-top: 18px; }
    .em-acciones button { height: 37px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; color: #24354e; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
  `
})
export class ExistenciasModalComponent {
  private readonly inventario = inject(InventarioService);
  private readonly catalogo = inject(CatalogoService);

  readonly productoId = input.required<number>();
  readonly cerrar = output<void>();
  readonly pesos = pesos;

  readonly producto = computed(() => this.catalogo.producto(this.productoId()));
  private readonly stock = computed(() => this.inventario.stock(this.productoId()));
  readonly bodegas = computed(() => this.stock().filter((b) => !b.consignacion));
  readonly consignacion = computed(() => this.stock().filter((b) => b.consignacion));
  readonly antecedentes = computed(() => [...this.inventario.antecedentes(this.productoId())].sort((a, b) => b.fecha.localeCompare(a.fecha)));

  /** «CSH-ALM» → «CSH» (el tablero muestra la bodega por su sigla). */
  bodega(id: string): string { return id.split('-')[0]; }
  total(l: { existencia: number }[]): number { return l.reduce((a, b) => a + b.existencia, 0); }
}
