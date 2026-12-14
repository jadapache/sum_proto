import { Directive, ElementRef, effect, inject, input, output } from '@angular/core';
import { SIMBOLO_MONEDA } from '../../utils/formato';

/** «$ 1.250.000»; vacío si no hay dígitos. */
const conPuntos = (digitos: string): string =>
  digitos === '' ? '' : `${SIMBOLO_MONEDA} ${digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/**
 * Campo de monto en pesos: mientras se escribe antepone el símbolo de moneda y agrupa los dígitos con punto ($ 1.000, $ 25.000, $ 1.250.000) y emite el
 * número entero (o null si está vacío). Se usa sobre un `<input>`: `<input [appMoneda]="valor" (valorChange)="…" />`.
 */
@Directive({
  selector: 'input[appMoneda]',
  standalone: true,
  host: { type: 'text', inputmode: 'numeric', autocomplete: 'off', '(input)': 'alEscribir()' }
})
export class InputMonedaDirective {
  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  readonly appMoneda = input<number | null>(null);
  readonly valorChange = output<number | null>();

  constructor() {
    // Refleja el valor del modelo (p. ej. al limpiar la fila) sin pisar lo que se está escribiendo.
    effect(() => {
      const v = this.appMoneda();
      const actual = this.el.value.replace(/\D/g, '');
      if ((v == null ? '' : String(v)) !== actual) this.el.value = v == null ? '' : conPuntos(String(Math.trunc(v)));
    });
  }

  alEscribir(): void {
    const el = this.el;
    const caret = el.selectionStart ?? el.value.length;
    const digitosAntes = el.value.slice(0, caret).replace(/\D/g, '').length;
    const digitos = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    el.value = conPuntos(digitos);
    // Devuelve el cursor a la misma posición contando solo dígitos.
    let pos = 0, vistos = 0;
    while (pos < el.value.length && vistos < digitosAntes) { if (/\d/.test(el.value[pos])) vistos++; pos++; }
    el.setSelectionRange(pos, pos);
    this.valorChange.emit(digitos === '' ? null : Number(digitos));
  }
}
