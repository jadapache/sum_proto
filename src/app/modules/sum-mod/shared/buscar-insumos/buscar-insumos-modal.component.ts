import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { valorDe } from '../../../../shared/utils/dom';

export interface OpcionInsumo {
  id: number;
  codigo: string;
  nombre: string;
  /** Existencia en la sede del solicitante. */
  local: number;
  consignacion: number;
  /** Fecha de la última compra, si la hay. */
  ultimaCompra: string | null;
}

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Modal «Buscar insumos» de Crear solicitud: lista el catálogo del tipo de producto con su existencia, se filtra por código o
 * nombre y permite marcar varios insumos para agregarlos de una vez (mismo patrón que «Agregar proveedores» en Cotizaciones).
 */
@Component({
  selector: 'app-buscar-insumos-modal',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="buscar-insumos-modal" titulo="Buscar insumos" [ancho]="960" (cerrar)="cancelar.emit()">
      <div class="bi-filtros">
        <label class="ui-campo bi-buscar">Buscar por código o nombre
          <input type="text" data-testid="bi-buscar" autocomplete="off" [value]="q()" (input)="q.set(valor($event))" />
        </label>
        <button type="button" class="ui-btn" data-testid="bi-limpiar" (click)="q.set('')">Limpiar filtros</button>
      </div>
      <div class="ui-tabla-caja bi-caja">
        <table class="ui-tabla">
          <thead><tr><th class="bi-c"></th><th>Código</th><th>Insumo</th><th class="ui-der">Existencia</th><th class="ui-der">Consignación</th><th>Última compra</th></tr></thead>
          <tbody>
            @for (i of filtrados(); track i.id) {
              <tr data-testid="bi-fila" [class.bi-ya]="yaAgregados().includes(i.id)" [class.bi-sel]="marcados().includes(i.id)">
                <td class="bi-c"><input type="checkbox" data-testid="bi-check" [disabled]="yaAgregados().includes(i.id)" [checked]="marcados().includes(i.id)"
                  (change)="alternar(i.id)" [attr.aria-label]="'Agregar ' + i.nombre" /></td>
                <td>{{ i.codigo }}</td><td>{{ i.nombre }}</td><td class="ui-der">{{ i.local }}</td><td class="ui-der">{{ i.consignacion }}</td>
                <td>{{ yaAgregados().includes(i.id) ? 'Ya agregado' : (i.ultimaCompra ?? '—') }}</td>
              </tr>
            } @empty { <tr><td colspan="6" class="ui-vacio">Sin insumos que coincidan.</td></tr> }
          </tbody>
        </table>
      </div>
      <ng-container modal-pie>
        <span class="bi-total" data-testid="bi-total">{{ marcados().length }} {{ marcados().length === 1 ? 'insumo seleccionado' : 'insumos seleccionados' }}</span>
        <button type="button" class="ui-btn" data-testid="bi-cancelar" (click)="cancelar.emit()">Cancelar</button>
        <button type="button" class="ui-btn ui-btn--pri" data-testid="bi-agregar" [disabled]="!marcados().length" (click)="confirmar.emit(marcados())">Agregar</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .bi-filtros { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
    .bi-buscar { flex: 1 1 320px; }
    .bi-caja { max-height: 380px; }
    .bi-c { width: 40px; text-align: center; }
    .bi-ya { color: #8a94a1; }
    .bi-sel { background: #eef5fc; }
    .bi-total { margin-right: auto; font-size: var(--fs-table-cell); color: #5e5e5e; }
  `
})
export class BuscarInsumosModalComponent {
  readonly insumos = input.required<readonly OpcionInsumo[]>();
  /** Insumos que ya están en la solicitud: se muestran pero no se pueden volver a marcar. */
  readonly yaAgregados = input<readonly number[]>([]);
  /** Filtro con el que se abre el modal (lo escrito en el cuadro de la card). */
  readonly consulta = input('');
  readonly confirmar = output<number[]>();
  readonly cancelar = output<void>();

  readonly q = linkedSignal(() => this.consulta());
  readonly marcados = signal<number[]>([]);
  protected readonly valor = valorDe;

  readonly filtrados = computed(() => {
    const q = norm(this.q().trim());
    return q ? this.insumos().filter((i) => norm(`${i.codigo} ${i.nombre}`).includes(q)) : this.insumos();
  });

  alternar(id: number): void {
    this.marcados.update((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  }
}
