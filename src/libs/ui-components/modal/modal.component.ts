import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Cascarón único de los diálogos modales: fondo, panel, cabecera con título y botón de cierre, cuerpo y pie.
 *
 * Uso:
 * ```html
 * <app-modal titulo="Asignar requerimientos" [ancho]="760" (cerrar)="cancelar()">
 *   …contenido…
 *   <ng-container modal-pie>…acciones…</ng-container>
 * </app-modal>
 * ```
 * El `data-testid` se pone en la etiqueta `<app-modal>`. Escape o clic en el fondo emiten `cerrar` si `cerrable` es verdadero.
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrarSiPuede()' },
  template: `
    <div class="modal-fondo" (click)="cerrarSiPuede()">
      <div class="modal-panel" role="dialog" aria-modal="true" [attr.aria-label]="titulo()" [style.width]="'min(' + ancho() + 'px, 94vw)'"
        (click)="$event.stopPropagation()">
        <header class="modal-cab">
          <div class="modal-titulos">
            <h3>{{ titulo() }}</h3>
            @if (subtitulo()) { <div class="modal-sub">{{ subtitulo() }}</div> }
          </div>
          @if (cerrable()) {
            <button type="button" class="modal-x" aria-label="Cerrar" data-testid="modal-cerrar" (click)="cerrar.emit()">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          }
        </header>
        <div class="modal-cuerpo"><ng-content /></div>
        <footer class="modal-pie"><ng-content select="[modal-pie]" /></footer>
      </div>
    </div>
  `,
  styles: `
    .modal-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .modal-panel { display: flex; flex-direction: column; max-height: 88vh; overflow: hidden; background: #fff; border-radius: 20px; box-shadow: 0 24px 60px rgba(13, 21, 32, .35);
      color: #24354e; font-size: 13px; font-family: var(--font-family-primary, 'Poppins', sans-serif); }
    .modal-cab { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 18px 24px; background: #f6faff; border-bottom: 1px solid #dee1e4; }
    .modal-cab h3 { margin: 0; font-size: 18px; font-weight: 700; color: #14304f; }
    .modal-sub { margin-top: 2px; font-size: 12.5px; color: #5e5e5e; }
    .modal-x { border: 0; background: none; color: #24354e; cursor: pointer; padding: 4px; border-radius: 8px; display: flex; }
    .modal-cuerpo { padding: 20px 24px; overflow: auto; flex: 1 1 auto; display: flex; flex-direction: column; gap: 12px; }
    .modal-pie { display: flex; justify-content: flex-end; align-items: center; gap: 10px; padding: 0 24px 18px; }
    .modal-pie:empty { display: none; }
  `
})
export class ModalComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  /** Ancho máximo del panel en píxeles (siempre limitado al 94 % de la ventana). */
  readonly ancho = input(640);
  /** Muestra el botón de cierre y permite cerrar con Escape o con clic en el fondo. */
  readonly cerrable = input(true);
  readonly cerrar = output<void>();

  protected cerrarSiPuede(): void {
    if (this.cerrable()) this.cerrar.emit();
  }
}
