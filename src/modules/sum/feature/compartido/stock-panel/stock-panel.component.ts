import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { SedeId } from '../../../domain/models/enums';
import { InventarioService } from '../../../data-access/services/inventario.service';

/** UI-L-03 (FEATURE-002/003, RULE-002): existencias por bodega y últimas 5 compras. Solo lectura. */
@Component({
  selector: 'app-stock-panel',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel" data-testid="stock-panel">
      <h4>Existencias {{ sedeId() ? '(sede ' + sedeId() + ')' : '' }}</h4>
      @if (stock().length) {
        <table>
          <thead><tr><th>Bodega</th><th class="n">Existencia</th><th class="n">Mínimo</th></tr></thead>
          <tbody>
            @for (s of stock(); track s.bodegaId) {
              <tr><td>{{ s.bodegaId }}@if (s.consignacion) { <span class="cons">consignación</span> }</td><td class="n">{{ s.existencia | number }}</td><td class="n">{{ s.minimo | number }}</td></tr>
            }
          </tbody>
        </table>
      } @else {
        <p class="vacio" data-testid="stock-vacio">Sin existencias registradas para este insumo en la sede.</p>
      }

      <h4>Antecedentes de compra</h4>
      @if (antecedentes().length) {
        <table>
          <thead><tr><th>Fecha</th><th>Proveedor</th><th class="n">Valor unit.</th><th>OC</th></tr></thead>
          <tbody>
            @for (a of antecedentes(); track a.ocNumero) {
              <tr><td>{{ a.fecha | date: 'yyyy-MM-dd' }}</td><td>{{ a.proveedor }}</td><td class="n">{{ a.valorUnitario | number }}</td><td>{{ a.ocNumero }}</td></tr>
            }
          </tbody>
        </table>
      } @else {
        <p class="vacio" data-testid="antecedentes-vacio">Sin compras anteriores para este insumo.</p>
      }
      <p class="mock">Datos de demostración (mock).</p>
    </section>
  `,
  styles: `
    .panel { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; font-size: 13px; }
    h4 { margin: 8px 0 6px; font-size: 13px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 4px 6px; border-bottom: 1px solid #eef1f4; }
    .n { text-align: right; }
    .cons { margin-left: 6px; font-size: 10px; color: #92400e; background: #fef3c7; border-radius: 8px; padding: 0 6px; }
    .vacio { color: #64748b; margin: 4px 0; }
    .mock { color: #94a3b8; font-size: 11px; margin: 8px 0 0; }
  `
})
export class StockPanelComponent {
  readonly productoId = input<number | null>(null);
  readonly sedeId = input<SedeId | null>(null);
  private readonly inv = inject(InventarioService);

  readonly stock = computed(() => {
    const id = this.productoId();
    return id ? this.inv.stock(id, this.sedeId() ?? undefined) : [];
  });
  /** Últimas 5 compras, más recientes primero. */
  readonly antecedentes = computed(() => {
    const id = this.productoId();
    return id ? [...this.inv.antecedentes(id)].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5) : [];
  });
}
