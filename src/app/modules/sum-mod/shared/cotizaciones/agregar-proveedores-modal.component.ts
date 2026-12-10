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
        <div class="ap-cab">
          <h3>Agregar proveedores</h3>
          <button type="button" class="ap-cerrar" aria-label="Cerrar" (click)="cancelar.emit()">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#24354e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
          </button>
        </div>
        <div class="ap-cuerpo">
          <div class="ap-filtros">
            <label class="ap-campo ap-campo--buscar">Buscar
              <input type="text" data-testid="ap-buscar" [value]="q()" (input)="q.set($any($event.target).value)" />
            </label>
            <label class="ap-campo ap-campo--cat">Categoría
              <select data-testid="ap-categoria" (change)="categoria.set($any($event.target).value)">
                <option value="" [selected]="!categoria()">Todas</option>
                @for (c of categorias(); track c) { <option [value]="c" [selected]="c === categoria()">{{ c }}</option> }
              </select>
            </label>
            <label class="ap-campo ap-campo--ciudad">Ciudad
              <select data-testid="ap-ciudad" (change)="ciudad.set($any($event.target).value)">
                <option value="" [selected]="!ciudad()">Todas</option>
                @for (c of ciudades(); track c) { <option [value]="c" [selected]="c === ciudad()">{{ c }}</option> }
              </select>
            </label>
            <button type="button" class="ap-btn" data-testid="ap-limpiar" (click)="limpiar()">Limpiar filtros</button>
          </div>
          <div class="ap-tabla-caja">
            <table class="ap-tabla">
              <thead><tr><th class="ap-c"></th><th>Proveedor<span class="ap-flecha ap-flecha--on">↑</span></th><th>NIT</th><th>Categoría</th><th>Ciudad</th><th>Última cotización</th></tr></thead>
              <tbody>
                @for (p of filtrados(); track p.id) {
                  <tr data-testid="ap-fila" [class.ap-ya]="yaAgregados().includes(p.id)" [class.ap-sel]="marcados().includes(p.id)">
                    <td class="ap-c"><input type="checkbox" data-testid="ap-check" [disabled]="yaAgregados().includes(p.id)" [checked]="marcados().includes(p.id)" (change)="alternar(p.id)" [attr.aria-label]="'Agregar ' + p.nombre" /></td>
                    <td>{{ p.nombre }}</td><td>{{ p.nit }}</td><td>{{ p.categoria }}</td><td>{{ p.ciudad }}</td>
                    <td>{{ yaAgregados().includes(p.id) ? 'Ya agregado' : (p.ultimaCotizacion ?? '—') }}</td>
                  </tr>
                } @empty { <tr><td colspan="6" class="ap-vacio">Sin proveedores que coincidan.</td></tr> }
              </tbody>
            </table>
          </div>
        </div>
        <div class="ap-pie">
          <span data-testid="ap-total">{{ marcados().length }} {{ marcados().length === 1 ? 'proveedor seleccionado' : 'proveedores seleccionados' }}</span>
          <div class="ap-botones">
            <button type="button" class="ap-btn" data-testid="ap-cancelar" (click)="cancelar.emit()">Cancelar</button>
            <button type="button" class="ap-btn ap-pri" data-testid="ap-agregar" [disabled]="!marcados().length" (click)="confirmar.emit(marcados())">Agregar</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .ap-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .ap-modal { background: #fff; border-radius: 20px; box-shadow: 0 24px 60px rgba(13, 21, 32, .35); width: min(960px, 94vw); max-height: 88vh; display: flex; flex-direction: column; overflow: hidden; color: #24354e; font-size: 13px; }
    .ap-cab { display: flex; justify-content: space-between; align-items: center; padding: 20px 26px; background: #f6faff; border-bottom: 1px solid #dee1e4; border-radius: 20px 20px 0 0; }
    .ap-cab h3 { margin: 0; font-size: 20px; font-weight: 700; color: #14304f; }
    .ap-cerrar { all: unset; cursor: pointer; display: inline-flex; }
    .ap-cuerpo { padding: 20px 26px; display: flex; flex-direction: column; gap: 16px; flex: 1 1 auto; min-height: 0; overflow-y: auto; }
    .ap-cab, .ap-pie { flex: 0 0 auto; }
    .ap-filtros { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; }
    .ap-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 500; }
    .ap-campo--buscar { flex: 1 1 220px; } .ap-campo--cat { flex: 0 1 210px; } .ap-campo--ciudad { flex: 0 1 150px; }
    .ap-campo input, .ap-campo select { min-height: 38px; box-sizing: border-box; padding: 0 12px; border: 1px solid #dee1e4; border-radius: 12px; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .05); font: inherit; font-size: 13px; font-weight: 400; color: #24354e; }
    .ap-tabla-caja { border-radius: 14px; overflow: auto; max-height: 300px; border: 1px solid #dee1e4; }
    .ap-tabla { width: 100%; border-collapse: separate; border-spacing: 0; }
    .ap-tabla th { text-align: left; padding: 10px 12px; font-size: 13px; font-weight: 700; color: #14304f; background: #d7e5f2; border-bottom: 1px solid #dee1e4; white-space: nowrap; position: sticky; top: 0; }
    .ap-tabla td { padding: 12px 10px; font-size: 12.5px; border-bottom: 1px solid #dee1e4; vertical-align: middle; }
    .ap-c { width: 56px; text-align: center !important; }
    .ap-flecha { margin-left: 4px; color: #5e5e5e; font-size: 11px; } .ap-flecha--on { color: #226cb6; }
    .ap-sel td { background: #f6faff; } .ap-ya td { color: #5e5e5e; }
    .ap-vacio { color: #5e5e5e; text-align: center; }
    .ap-pie { display: flex; justify-content: space-between; align-items: center; padding: 16px 26px; border-top: 1px solid #dee1e4; }
    .ap-pie > span { font-size: 13.5px; color: #5e5e5e; }
    .ap-botones { display: flex; gap: 10px; }
    .ap-btn { display: inline-flex; align-items: center; gap: 6px; height: 37px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; color: #24354e; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; }
    .ap-botones .ap-btn { height: 42px; }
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
      (!t || norm(`${p.nombre} ${p.nit} ${p.correo}`).includes(t)) && (!this.categoria() || p.categoria === this.categoria()) && (!this.ciudad() || p.ciudad === this.ciudad()))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  alternar(id: number): void { this.marcados.update((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id])); }
  limpiar(): void { this.q.set(''); this.categoria.set(''); this.ciudad.set(''); }
}
