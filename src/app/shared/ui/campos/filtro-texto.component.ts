import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { valorDe } from '../../utils/dom';

/** Campo de texto de la barra de filtros: etiqueta + `<input>`. El `data-testid` se aplica al `<input>`. */
@Component({
  selector: 'app-filtro-texto',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <label class="bf-campo" [class.bf-campo--ancho]="ancho()">{{ etiqueta() }}
      <input type="text" [attr.data-testid]="testid()" [placeholder]="placeholder()" [attr.maxlength]="maxlength()" [value]="valor()"
        (input)="valorChange.emit(leer($event))" />
    </label>
  `
})
export class FiltroTextoComponent {
  readonly etiqueta = input.required<string>();
  readonly valor = input('');
  readonly placeholder = input('');
  readonly maxlength = input(80);
  readonly testid = input<string | null>(null);
  readonly ancho = input(false);
  readonly valorChange = output<string>();

  protected readonly leer = valorDe;
}
