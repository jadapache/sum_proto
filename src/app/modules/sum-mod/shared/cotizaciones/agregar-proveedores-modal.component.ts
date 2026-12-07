import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { Proveedor } from '../../models/cotizacion.model';

export interface OpcionProveedor extends Proveedor { /** Fecha de la última cotización, si la hay. */ ultimaCotizacion: string | null }

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Modal «Agregar proveedores» (WI-038, tablero CotizacionProveedores): búsqueda, categoría, ciudad y selección múltiple. */
@Component({
  selector: 'app-agregar-proveedores-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ap-fondo" data-testid="agregar-proveedores-modal" role="dialog" aria-modal="true" aria-label="Agregar proveedores">
      <div class="ap-modal">
        <h3>Agregar proveedores</h3>
        <div class="ap-filtros">
          <input type="text" data-testid="ap-buscar" placeholder="Buscar por nombre, NIT o correo" [value]="q()" (input)="q.set($any($event.target).value)" />
          <select data-testid="ap-categoria" (change)="categoria.set($any($event.target).value)">
            <option value="">Categoría: todas</option>
            @for (c of categorias(); track c) { <option [value]="c" [selected]="c === categoria()">{{ c }}</option> }
          </select>
          <select data-testid="ap-ciudad" (change)="ciudad.set($any($event.target).value)">
            <option value="">Ciudad: todas</option>
            @for (c of ciudades(); track c) { <option [value]="c" [selected]="c === ciudad()">{{ c }}</option> }
          </select>
          <button type="button" class="ap-btn" data-testid="ap-limpiar" (click)="limpiar()">Limpiar filtros</button>
        </div>
        <table class="ap-tabla">
          <thead><tr><th></th><th>Proveedor</th><th>NIT</th><th>Categoría</th><th>Ciudad</th><th>Última cotización</th></tr></thead>
          <tbody>
            @for (p of filtrados(); track p.id) {
              <tr data-testid="ap-fila" [class.ap-ya]="yaAgregados().includes(p.id)">
                <td><input type="checkbox" data-testid="ap-check" [disabled]="yaAgregados().includes(p.id)" [checked]="marcados().includes(p.id)" (change)="alternar(p.id)" [attr.aria-label]="'Agregar ' + p.nombre" /></td>
                <td>{{ p.nombre }}</td><td>{{ p.nit }}</td><td>{{ p.categoria }}</td><td>{{ p.ciudad }}</td>
                <td>{{ yaAgregados().includes(p.id) ? 'Ya agregado' : (p.ultimaCotizacion ?? '—') }}</td>
              </tr>
            } @empty { <tr><td colspan="6" class="ap-vacio">Sin proveedores que coincidan.</td></tr> }
          </tbody>
        </table>
        <div class="ap-pie">
          <span data-testid="ap-total">{{ marcados().length }} {{ marcados().length === 1 ? 'proveedor seleccionado' : 'proveedores seleccionados' }}</span>
          <button type="button" class="ap-btn" data-testid="ap-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="ap-btn ap-pri" data-testid="ap-agregar" [disabled]="!marcados().length" (click)="confirmar.emit(marcados())">Agregar</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .ap-fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); display: flex; align-items: center; justify-content: center; z-index: 60; }
    .ap-modal { background: #fff; border-radius: 16px; padding: 20px 24px; width: min(860px, 94vw); max-height: 86vh; overflow: auto; color: #24354e; font-size: 13px; }
    .ap-modal h3 { margin: 0 0 12px; font-size: 16px; }
    .ap-filtros { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
    .ap-filtros input, .ap-filtros select { height: 36px; padding: 0 10px; border: 1px solid #dee1e4; border-radius: 12px; font: inherit; } .ap-filtros input { flex: 1 1 220px; }
    .ap-tabla { width: 100%; border-collapse: collapse; font-size: 12px; }
    .ap-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; } .ap-tabla td { padding: 6px 8px; border-bottom: 1px solid #eceef0; }
    .ap-ya { color: #6b7480; } .ap-vacio { color: #6b7480; text-align: center; }
    .ap-pie { display: flex; align-items: center; gap: 10px; margin-top: 14px; } .ap-pie span { margin-right: auto; color: #6b7480; }
    .ap-btn { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-weight: 500; cursor: pointer; }
    .ap-pri { background: #226cb6; border-color: #226cb6; color: #fff; } .ap-pri:disabled { opacity: .5; cursor: default; }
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

  readonly categorias = computed(() => [...new Set(this.proveedores().map((p) => p.categoria))].sort());
  readonly ciudades = computed(() => [...new Set(this.proveedores().map((p) => p.ciudad))].sort());
  readonly filtrados = computed(() => {
    const t = norm(this.q().trim());
    return this.proveedores().filter((p) =>
      (!t || norm(`${p.nombre} ${p.nit} ${p.correo}`).includes(t)) && (!this.categoria() || p.categoria === this.categoria()) && (!this.ciudad() || p.ciudad === this.ciudad()));
  });

  alternar(id: number): void { this.marcados.update((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id])); }
  limpiar(): void { this.q.set(''); this.categoria.set(''); this.ciudad.set(''); }
}
