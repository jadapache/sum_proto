import { ChangeDetectionStrategy, Component, ViewEncapsulation, input, model } from '@angular/core';

/**
 * Botón de filtro rápido con contador (WI-031): «Requieren mi acción» en Requerimientos, «Mis asignadas» en
 * Cotizaciones. Activado, la grilla muestra solo lo que depende del rol del usuario.
 */
@Component({
  selector: 'app-filtro-accion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <button type="button" class="fa-btn" [class.fa-btn--on]="activo()" [attr.aria-pressed]="activo()" data-testid="filtro-accion"
      (click)="activo.set(!activo())">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      {{ etiqueta() }}
      <span class="fa-cont" data-testid="filtro-accion-contador">{{ contador() }}</span>
    </button>
  `,
  styles: `
    .fa-btn { display: inline-flex; align-items: center; gap: 8px; height: 37px; padding: 0 14px; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; background: #f5f5f5; color: #6b7480; border: 1px solid #e3e6e9; }
    .fa-btn--on { background: #d7e5f2; color: #094e95; border-color: #226cb6; }
    .fa-cont { padding: 1px 8px; border-radius: 9px; font-size: 11px; font-weight: 600; background: #e3e6e9; color: #5e5e5e; }
    .fa-btn--on .fa-cont { background: #226cb6; color: #fff; }
  `
})
export class FiltroAccionComponent {
  readonly etiqueta = input('Requieren mi acción');
  readonly contador = input(0);
  readonly activo = model(false);
}
