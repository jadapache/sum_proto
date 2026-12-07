import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';

/** Modal «Existencias y antecedentes de compra» (WI-035): bodegas, consignación aparte y últimas compras del producto. */
@Component({
  selector: 'app-existencias-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="em-fondo" data-testid="existencias-modal" role="dialog" aria-modal="true" aria-label="Existencias y antecedentes de compra">
      <div class="em-modal">
        <h3>Existencias y antecedentes de compra</h3>
        <p class="em-prod">{{ producto()?.codigo }} · {{ producto()?.nombre }}</p>

        <h4>Existencias por bodega</h4>
        <table class="em-tabla" data-testid="existencias-bodegas">
          <thead><tr><th>Bodega</th><th>Sede</th><th class="n">Disponible</th></tr></thead>
          <tbody>
            @for (b of bodegas(); track b.bodegaId) { <tr><td>{{ b.bodegaId }}</td><td>{{ b.sedeId }}</td><td class="n">{{ b.existencia }}</td></tr> }
            @empty { <tr><td colspan="3" class="em-vacio">Sin existencias en bodega.</td></tr> }
          </tbody>
        </table>

        <h4>Bodega de consignación</h4>
        <table class="em-tabla" data-testid="existencias-consignacion">
          <thead><tr><th>Bodega</th><th>Sede</th><th class="n">Disponible</th></tr></thead>
          <tbody>
            @for (b of consignacion(); track b.bodegaId) { <tr><td>{{ b.bodegaId }}</td><td>{{ b.sedeId }}</td><td class="n">{{ b.existencia }}</td></tr> }
            @empty { <tr><td colspan="3" class="em-vacio">Sin existencias en consignación.</td></tr> }
          </tbody>
        </table>

        <h4>Antecedentes de compra</h4>
        <table class="em-tabla" data-testid="existencias-antecedentes">
          <thead><tr><th>Fecha</th><th>OC</th><th>Proveedor</th><th class="n">Valor unitario</th></tr></thead>
          <tbody>
            @for (a of antecedentes(); track a.ocNumero) { <tr><td>{{ a.fecha.slice(0, 10) }}</td><td>{{ a.ocNumero }}</td><td>{{ a.proveedor }}</td><td class="n">{{ a.valorUnitario }}</td></tr> }
            @empty { <tr><td colspan="4" class="em-vacio">Sin compras previas.</td></tr> }
          </tbody>
        </table>
        <div class="em-acciones"><button type="button" data-testid="existencias-cerrar" (click)="cerrar.emit()">Cerrar</button></div>
      </div>
    </div>
  `,
  styles: `
    .em-fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); display: flex; align-items: center; justify-content: center; z-index: 70; }
    .em-modal { background: #fff; border-radius: 16px; padding: 20px 24px; width: min(640px, 94vw); max-height: 86vh; overflow: auto; color: #24354e; font-size: 13px; }
    .em-modal h3 { margin: 0 0 4px; font-size: 16px; } .em-modal h4 { margin: 14px 0 6px; font-size: 13px; }
    .em-prod { margin: 0; color: #6b7480; }
    .em-tabla { width: 100%; border-collapse: collapse; font-size: 12px; }
    .em-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; } .em-tabla td { padding: 6px 8px; border-bottom: 1px solid #eceef0; }
    .em-tabla .n { text-align: right; } .em-vacio { color: #6b7480; }
    .em-acciones { display: flex; justify-content: flex-end; margin-top: 12px; }
    .em-acciones button { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; cursor: pointer; }
  `
})
export class ExistenciasModalComponent {
  private readonly inventario = inject(InventarioService);
  private readonly catalogo = inject(CatalogoService);

  readonly productoId = input.required<number>();
  readonly cerrar = output<void>();

  readonly producto = computed(() => this.catalogo.producto(this.productoId()));
  private readonly stock = computed(() => this.inventario.stock(this.productoId()));
  readonly bodegas = computed(() => this.stock().filter((b) => !b.consignacion));
  readonly consignacion = computed(() => this.stock().filter((b) => b.consignacion));
  readonly antecedentes = computed(() => [...this.inventario.antecedentes(this.productoId())].sort((a, b) => b.fecha.localeCompare(a.fecha)));
}
