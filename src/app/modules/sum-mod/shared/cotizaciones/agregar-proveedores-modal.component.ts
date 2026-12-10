import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { valorDe } from '../../../../shared/utils/dom';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { Proveedor } from '../../models/cotizacion.model';

export interface OpcionProveedor extends Proveedor { /** Fecha de la última cotización, si la hay. */ ultimaCotizacion: string | null }

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Modal «Agregar proveedores» (WI-038, tablero CotizacionProveedores): búsqueda, categoría, ciudad y selección múltiple. */
@Component({
  selector: 'app-agregar-proveedores-modal',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="agregar-proveedores-modal" titulo="Agregar proveedores" [ancho]="960" (cerrar)="cancelar.emit()">
      <div class="ap-filtros">
            <label class="ui-campo ap-campo--buscar">Buscar
              <input type="text" data-testid="ap-buscar" [value]="q()" (input)="q.set(valor($event))" />
            </label>
            <label class="ui-campo ap-campo--cat">Categoría
              <select data-testid="ap-categoria" (change)="categoria.set(valor($event))">
                <option value="" [selected]="!categoria()">Todas</option>
                @for (c of categorias(); track c) { <option [value]="c" [selected]="c === categoria()">{{ c }}</option> }
              </select>
            </label>
            <label class="ui-campo ap-campo--ciudad">Ciudad
              <select data-testid="ap-ciudad" (change)="ciudad.set(valor($event))">
                <option value="" [selected]="!ciudad()">Todas</option>
                @for (c of ciudades(); track c) { <option [value]="c" [selected]="c === ciudad()">{{ c }}</option> }
              </select>
            </label>
            <button type="button" class="ui-btn" data-testid="ap-limpiar" (click)="limpiar()">Limpiar filtros</button>
          </div>
          <div class="ui-tabla-caja ap-caja">
        <table class="ui-tabla">
              <thead><tr><th class="ap-c"></th><th>Proveedor<span class="ap-flecha ap-flecha--on">↑</span></th><th>NIT</th><th>Categoría</th><th>Ciudad</th><th>Última cotización</th></tr></thead>
              <tbody>
                @for (p of filtrados(); track p.id) {
                  <tr data-testid="ap-fila" [class.ap-ya]="yaAgregados().includes(p.id)" [class.ap-sel]="marcados().includes(p.id)">
                    <td class="ap-c"><input type="checkbox" data-testid="ap-check" [disabled]="yaAgregados().includes(p.id)" [checked]="marcados().includes(p.id)" (change)="alternar(p.id)" [attr.aria-label]="'Agregar ' + p.nombre" /></td>
                    <td>{{ p.nombre }}</td><td>{{ p.nit }}</td><td>{{ p.categoria }}</td><td>{{ p.ciudad }}</td>
                    <td>{{ yaAgregados().includes(p.id) ? 'Ya agregado' : (p.ultimaCotizacion ?? '—') }}</td>
                  </tr>
                } @empty { <tr><td colspan="6" class="ui-vacio">Sin proveedores que coincidan.</td></tr> }
              </tbody>
        </table>
      </div>
      <ng-container modal-pie>
        <span class="ap-total" data-testid="ap-total">{{ marcados().length }} {{ marcados().length === 1 ? 'proveedor seleccionado' : 'proveedores seleccionados' }}</span>
        <button type="button" class="ui-btn" data-testid="ap-cancelar" (click)="cancelar.emit()">Cancelar</button>
        <button type="button" class="ui-btn ui-btn--pri" data-testid="ap-agregar" [disabled]="!marcados().length" (click)="confirmar.emit(marcados())">Agregar</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .ap-filtros { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; }
    .ap-campo--buscar { flex: 1 1 220px; } .ap-campo--cat { flex: 0 1 210px; } .ap-campo--ciudad { flex: 0 1 150px; }
    .ap-caja { max-height: 300px; }
    .ap-c { width: 56px; text-align: center !important; }
    .ap-flecha { margin-left: 4px; color: #5e5e5e; font-size: 11px; } .ap-flecha--on { color: #226cb6; }
    .ap-sel td { background: #f6faff; } .ap-ya td { color: #5e5e5e; }
    .ap-total { margin-right: auto; font-size: 13.5px; color: #5e5e5e; }
  `
})
export class AgregarProveedoresModalComponent {
  readonly proveedores = input.required<OpcionProveedor[]>();
  readonly yaAgregados = input<number[]>([]);
  readonly confirmar = output<number[]>();
  readonly cancelar = output<void>();

  readonly q = signal('');
  readonly categoria = signal('');
  readonly ciudad = signal('');
  readonly marcados = signal<number[]>([]);
  protected readonly valor = valorDe;

  readonly categorias = computed(() => [...new Set(this.proveedores().map((p) => p.categoria))].sort());
  readonly ciudades = computed(() => [...new Set(this.proveedores().map((p) => p.ciudad))].sort());
  readonly filtrados = computed(() => {
    const t = norm(this.q().trim());
    return this.proveedores().filter((p) =>
      (!t || norm(`${p.nombre} ${p.nit} ${p.correo}`).includes(t)) && (!this.categoria() || p.categoria === this.categoria()) && (!this.ciudad() || p.ciudad === this.ciudad()))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  alternar(id: number): void { this.marcados.update((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id])); }
  limpiar(): void { this.q.set(''); this.categoria.set(''); this.ciudad.set(''); }
}
