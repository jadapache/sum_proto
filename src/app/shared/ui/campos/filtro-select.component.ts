import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { valorDe } from '../../utils/dom';
import { OpcionCampo } from './opcion-campo';

/**
 * Campo de selección de la barra de filtros: etiqueta + `<select>`. Emite el valor en texto (`''` = «todos»).
 * El `data-testid` se aplica al `<select>`; la conversión a número u otro tipo la hace quien lo usa.
 */
@Component({
  selector: 'app-filtro-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <label class="bf-campo" [class.bf-campo--ancho]="ancho()">{{ etiqueta() }}
      <select [attr.data-testid]="testid()" (change)="valorChange.emit(leer($event))">
        @if (todos()) { <option value="" [selected]="sinValor()">{{ todos() }}</option> }
        @for (o of opciones(); track o.valor) { <option [value]="o.valor" [selected]="o.valor === valor()">{{ o.etiqueta }}</option> }
      </select>
    </label>
  `
})
export class FiltroSelectComponent {
  readonly etiqueta = input.required<string>();
  readonly opciones = input.required<readonly OpcionCampo[]>();
  readonly valor = input<string | number | null | undefined>(null);
  /** Texto de la opción vacía («Todos», «Todas»); sin texto no se muestra esa opción. */
  readonly todos = input('');
  readonly testid = input<string | null>(null);
  readonly ancho = input(false);
  readonly valorChange = output<string>();

  protected readonly sinValor = computed(() => this.valor() === null || this.valor() === undefined || this.valor() === '');
  protected readonly leer = valorDe;
}
