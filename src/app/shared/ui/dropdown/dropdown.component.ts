import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { valorDe } from '../../utils/dom';
import { OpcionDropdown } from './opcion-dropdown';

/**
 * Lista desplegable única de la aplicación: etiqueta + `<select>` con la tipografía y medidas de los tokens (`tokens.css`).
 * Emite el valor en texto (`''` = sin selección); quien lo usa convierte a número u otro tipo.
 *
 * ```html
 * <app-dropdown etiqueta="Estado" todos="Todos" [opciones]="estados" [valor]="estado()" (valorChange)="estado.set($event)" />
 * ```
 *
 * - `todos`: texto de la opción vacía («Todos», «Seleccione…»); sin texto no se muestra esa opción.
 * - `filtro`: dentro de `app-barra-filtros` (ancho flexible de la barra); `ancho` lo amplía.
 * - El `data-testid` (`testid`) se aplica al `<select>`.
 */
@Component({
  selector: 'app-dropdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.display]': "filtro() ? 'contents' : 'block'" },
  template: `
    <label class="ui-campo" [class.bf-campo]="filtro()" [class.bf-campo--ancho]="ancho()">
      @if (etiqueta()) {
        <span>{{ etiqueta() }}@if (requerido()) { <span class="req" aria-hidden="true">*</span> }</span>
      }
      <select [attr.data-testid]="testid()" [class.ui-mal]="invalido()" [disabled]="deshabilitado()" [attr.aria-required]="requerido() || null"
        [attr.aria-invalid]="invalido() || null" (change)="valorChange.emit(leer($event))">
        @if (todos()) { <option value="" [selected]="sinValor()">{{ todos() }}</option> }
        @for (o of opciones(); track o.valor) { <option [value]="o.valor" [selected]="o.valor === valor()" [disabled]="o.deshabilitada">{{ o.etiqueta }}</option> }
      </select>
    </label>
  `
})
export class DropdownComponent {
  readonly etiqueta = input('');
  readonly opciones = input.required<readonly OpcionDropdown[]>();
  readonly valor = input<string | number | null | undefined>(null);
  readonly todos = input('');
  readonly testid = input<string | null>(null);
  readonly requerido = input(false);
  readonly invalido = input(false);
  readonly deshabilitado = input(false);
  readonly filtro = input(false);
  readonly ancho = input(false);
  readonly valorChange = output<string>();

  protected readonly sinValor = computed(() => this.valor() === null || this.valor() === undefined || this.valor() === '');
  protected readonly leer = valorDe;
}
