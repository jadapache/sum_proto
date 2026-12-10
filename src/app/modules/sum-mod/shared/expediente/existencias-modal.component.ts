import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { pesos } from '../../../../shared/utils/formato';

/**
 * Modal «Existencias y antecedentes de compra» (WI-035, tablero DetalleExistencias): existencias por bodega, bodega de
 * consignación con su proveedor y antecedentes de compra con cantidad (H-06).
 */
@Component({
  selector: 'app-existencias-modal',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="existencias-modal" titulo="Existencias y antecedentes de compra" [subtitulo]="(producto()?.nombre ?? '') + ' · ' + (producto()?.codigo ?? '')" [ancho]="760" (cerrar)="cerrar.emit()">
        <div class="em-sec"><b>Existencias por bodega</b><span>Total <b>{{ total(bodegas()) }}</b></span></div>
        <div class="ui-tabla-caja">
          <table class="ui-tabla" data-testid="existencias-bodegas">
            <tr><th>Bodega</th><th class="ui-der">Disponible</th></tr>
            @for (b of bodegas(); track b.bodegaId) { <tr><td>{{ bodega(b.bodegaId) }}</td><td class="ui-der">{{ b.existencia }}</td></tr> }
            @empty { <tr><td colspan="2" class="ui-vacio">Sin existencias en bodega.</td></tr> }
          </table>
        </div>

        <div class="em-sec"><b>Bodega de consignación</b><span>Total <b>{{ total(consignacion()) }}</b></span></div>
        <div class="ui-tabla-caja">
          <table class="ui-tabla" data-testid="existencias-consignacion">
            <tr><th>Proveedor</th><th>Bodega</th><th class="ui-der">Disponible</th></tr>
            @for (b of consignacion(); track b.bodegaId) {
              <tr><td>{{ b.proveedorConsignacion ?? '—' }}</td><td>{{ bodega(b.bodegaId) }}</td><td class="ui-der">{{ b.existencia }}</td></tr>
            }
            @empty { <tr><td colspan="3" class="ui-vacio">Sin existencias en consignación.</td></tr> }
          </table>
        </div>

        <div class="em-sec"><b>Antecedentes de compra</b><span>{{ antecedentes().length }} {{ antecedentes().length === 1 ? 'registro' : 'registros' }}</span></div>
        <div class="ui-tabla-caja">
          <table class="ui-tabla" data-testid="existencias-antecedentes">
            <tr><th>Fecha</th><th>Orden de compra</th><th>Proveedor</th><th class="ui-der">Cantidad</th><th class="ui-der">Valor unitario</th></tr>
            @for (a of antecedentes(); track a.ocNumero) {
              <tr><td>{{ a.fecha.slice(0, 10) }}</td><td>{{ a.ocNumero }}</td><td>{{ a.proveedor }}</td><td class="ui-der">{{ a.cantidad ?? '—' }}</td><td class="ui-der">{{ pesos(a.valorUnitario) }}</td></tr>
            }
            @empty { <tr><td colspan="5" class="ui-vacio">Sin compras previas.</td></tr> }
          </table>
        </div>
      <ng-container modal-pie>
        <button type="button" class="ui-btn" data-testid="existencias-cerrar" (click)="cerrar.emit()">Cerrar</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .em-sec { display: flex; align-items: center; justify-content: space-between; margin: 6px 0 -4px; }
    .em-sec > b { font-size: 14px; color: #14304f; } .em-sec > span { font-size: 12.5px; color: #5e5e5e; } .em-sec span b { color: #14304f; font-weight: 600; }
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
