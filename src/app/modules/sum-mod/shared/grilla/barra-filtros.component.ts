import { ChangeDetectionStrategy, Component, ViewEncapsulation, output } from '@angular/core';

/**
 * Barra de filtros en una sola fila (tableros de Requerimientos, Aprobación, Asignación y Cotizaciones, WI-031/032):
 * los campos se proyectan como `<label class="bf-campo">Etiqueta<control/></label>`, seguidos de «Limpiar filtros»,
 * «Buscar» y, si se proyecta con `bf-extra`, el filtro rápido («Requieren mi acción»). Enter en un campo busca.
 */
@Component({
  selector: 'app-barra-filtros',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="bf-card" data-testid="barra-filtros" (keydown.enter)="buscar.emit()">
      <div class="bf-fila">
        <ng-content />
        <button type="button" class="bf-btn" data-testid="filtros-limpiar" (click)="limpiar.emit()">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          Limpiar filtros
        </button>
        <button type="button" class="bf-btn bf-btn--pri" data-testid="filtros-buscar" (click)="buscar.emit()">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          Buscar
        </button>
        <ng-content select="[bf-extra]" />
      </div>
    </section>
  `,
  styles: `
    app-barra-filtros { display: block; }
    .bf-card { background: #fff; border: 1px solid #dee1e4; border-radius: 20px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; }
    .bf-fila { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; padding: 14px 18px; }
        .bf-campo { display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 500; color: #24354e; flex: 0 1 190px; }
    .bf-campo--ancho { flex: 1 1 240px; }
        .bf-campo input, .bf-campo select { min-height: 42px; box-sizing: border-box; padding: 0 16px; border: 1px solid #dee1e4; border-radius: 14px; background: #fafafa; box-shadow: none; font: inherit; font-weight: 400; font-size: 14px; color: #24354e; }
    .bf-campo input:focus, .bf-campo select:focus { background: #fff; outline: 2px solid #226cb6; outline-offset: -1px; }
    .bf-campo input::placeholder { color: #6b7480; }
    .bf-btn { display: inline-flex; align-items: center; gap: 6px; height: 37px; padding: 0 14px; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; background: #fff; color: #24354e; border: 1px solid #dee1e4; }
    .bf-btn--pri { background: #226cb6; color: #fff; border-color: #226cb6; }
  `
})
export class BarraFiltrosComponent {
  readonly buscar = output<void>();
  readonly limpiar = output<void>();
}
