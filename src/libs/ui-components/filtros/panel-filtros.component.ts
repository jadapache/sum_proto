import { ChangeDetectionStrategy, Component, ViewEncapsulation, input, model, output } from '@angular/core';

/**
 * Panel de filtros de búsqueda (patrón de appqas, WI-014): tarjeta plegable «Filtros de búsqueda», campos en
 * rejilla de 3 columnas (se proyectan), y acciones «Limpiar filtros» + «Buscar …». Los filtros se aplican al
 * pulsar Buscar o Enter en un campo, no al escribir.
 *
 * Los campos se proyectan con el patrón `<div class="pf-campo"><label>…</label><input/></div>`; sin
 * encapsulación para que esos controles tomen los estilos `pf-*`.
 */
@Component({
  selector: 'app-panel-filtros',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="pf-card" data-testid="panel-filtros">
      <div class="pf-head" role="button" tabindex="0" data-testid="panel-filtros-toggle"
        [attr.aria-expanded]="abierto()" (click)="abierto.set(!abierto())"
        (keydown.enter)="abierto.set(!abierto())" (keydown.space)="$event.preventDefault(); abierto.set(!abierto())">
        <svg class="pf-head__icono" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>
        </svg>
        <span class="pf-head__titulo">{{ titulo() }}</span>
        @if (!abierto() && activos() > 0) {
          <span class="pf-head__activos" data-testid="filtros-activos">{{ activos() }} activo(s)</span>
        }
        <svg class="pf-head__chevron" [class.pf-head__chevron--cerrado]="!abierto()" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M5 12l5-5 5 5z"/>
        </svg>
      </div>

      @if (abierto()) {
        <div class="pf-body" (keydown.enter)="alEnter($event)">
          <div class="pf-grid"><ng-content /></div>
          <div class="pf-acciones">
            <button type="button" class="pf-btn" data-testid="filtros-limpiar" (click)="limpiar.emit()">
              <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5.3 5.3a1 1 0 011.4 0L10 8.6l3.3-3.3a1 1 0 111.4 1.4L11.4 10l3.3 3.3a1 1 0 01-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 01-1.4-1.4L8.6 10 5.3 6.7a1 1 0 010-1.4z"/></svg>
              Limpiar filtros
            </button>
            <button type="button" class="pf-btn pf-btn--pri" data-testid="filtros-buscar" (click)="buscar.emit()">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>
              {{ textoBuscar() }}
            </button>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    app-panel-filtros { display: block; }
    .pf-card { background: #fff; border: 1px solid #dee1e4; border-radius: 12px; font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; }
    .pf-head { display: flex; align-items: center; gap: 8px; padding: 12px 20px; cursor: pointer; user-select: none; }
    .pf-head:focus-visible { outline: 2px solid #226cb6; outline-offset: -2px; border-radius: 12px; }
    .pf-head__icono { color: #5e5e5e; flex-shrink: 0; }
    .pf-head__titulo { font-size: 14px; font-weight: 600; }
    .pf-head__activos { padding: 1px 8px; border-radius: 9999px; background: #d7e5f2; color: #094e95; font-size: 11px; font-weight: 500; }
    .pf-head__chevron { margin-left: auto; color: #5e5e5e; transition: transform 0.15s; }
    .pf-head__chevron--cerrado { transform: rotate(180deg); }
    .pf-body { padding: 8px 20px 16px; border-top: 1px solid #dee1e4; }
    .pf-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 16px; padding-top: 12px; }
    @media (max-width: 900px) { .pf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) { .pf-grid { grid-template-columns: 1fr; } }
    .pf-campo { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .pf-campo > label { font-size: 12px; font-weight: 500; color: #24354e; }
    .pf-campo input[type='text'], .pf-campo input[type='date'], .pf-campo select {
      height: 36px; width: 100%; box-sizing: border-box; padding: 0 12px; font: inherit; font-size: 12px; color: #24354e;
      background: #fafafa; border: 1px solid #dee1e4; border-radius: 12px; box-shadow: none;
    }
    .pf-campo select { background: #fff; }
    .pf-campo input::placeholder { color: #878888; }
    .pf-campo input:focus, .pf-campo select:focus { outline: 2px solid #226cb6; outline-offset: -1px; background: #fff; }
    .pf-campo__pie { display: flex; justify-content: space-between; font-size: 10px; color: #5e5e5e; min-height: 15px; }
    .pf-campo--check { justify-content: flex-end; }
    .pf-campo--check > label { display: flex; align-items: center; gap: 8px; height: 36px; font-weight: 400; }
    .pf-acciones { display: flex; justify-content: flex-end; gap: 12px; margin-top: 12px; }
    .pf-btn { display: inline-flex; align-items: center; gap: 8px; height: 37px; padding: 0 14px; font: inherit; font-size: 14px; background: #fff; color: #5e5e5e; border: 1px solid #dee1e4; border-radius: 12px; cursor: pointer; }
    .pf-btn:hover { background: #f4f5f7; }
    .pf-btn--pri { background: #226cb6; border-color: transparent; color: #fff; }
    .pf-btn--pri:hover { background: #094e95; }
  `
})
export class PanelFiltrosComponent {
  readonly titulo = input('Filtros de búsqueda');
  readonly textoBuscar = input('Buscar');
  /** Cantidad de filtros aplicados: se muestra en la cabecera cuando el panel está plegado. */
  readonly activos = input(0);
  readonly abierto = model(true);
  readonly buscar = output<void>();
  readonly limpiar = output<void>();

  /** Enter en un campo ejecuta la búsqueda (no en botones, para no duplicar su clic). */
  alEnter(e: Event): void {
    const t = e.target as HTMLElement;
    if (t.tagName === 'INPUT' || t.tagName === 'SELECT') this.buscar.emit();
  }
}
