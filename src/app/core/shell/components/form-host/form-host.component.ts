import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, resource } from '@angular/core';
import { FormDefinition } from '../../form-registry';

/** Muestra la pantalla de una opción del menú, descargándola bajo demanda la primera vez que se abre. */
@Component({
  selector: 'app-form-host',
  standalone: true,
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pantalla.value(); as componente) {
      <ng-container [ngComponentOutlet]="componente" />
    } @else if (pantalla.error()) {
      <p class="fh-estado" role="alert" data-testid="form-error">No se pudo cargar la pantalla. Intenta abrirla de nuevo.</p>
    } @else {
      <p class="fh-estado" data-testid="form-cargando">Cargando…</p>
    }
  `,
  styles: `.fh-estado { margin: 24px; font-size: 13px; color: #6b7480; }`
})
export class FormHostComponent {
  readonly form = input.required<FormDefinition>();

  protected readonly pantalla = resource({
    params: () => this.form(),
    loader: ({ params }) => params.loadComponent()
  });
}
