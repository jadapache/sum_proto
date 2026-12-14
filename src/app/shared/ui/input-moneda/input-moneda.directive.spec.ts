import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { InputMonedaDirective } from './input-moneda.directive';

@Component({
  standalone: true, imports: [InputMonedaDirective],
  template: `<input [appMoneda]="valor()" (valorChange)="valor.set($event)" />`
})
class Anfitrion { readonly valor = signal<number | null>(null); }

describe('InputMonedaDirective', () => {
  function escribir(texto: string) {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    const el = f.nativeElement.querySelector('input') as HTMLInputElement;
    el.value = texto; el.dispatchEvent(new Event('input')); f.detectChanges();
    return { f, el };
  }

  it('agrupa cientos, miles y millones mientras se escribe y emite el número', () => {
    expect(escribir('250').el.value).toBe('$ 250');
    expect(escribir('2500').el.value).toBe('$ 2.500');
    const { f, el } = escribir('1250000');
    expect(el.value).toBe('$ 1.250.000');
    expect(f.componentInstance.valor()).toBe(1250000);
  });

  it('ignora letras y emite null si queda vacío', () => {
    const { f, el } = escribir('12a3.4');
    expect(el.value).toBe('$ 1.234');
    el.value = ''; el.dispatchEvent(new Event('input')); f.detectChanges();
    expect(f.componentInstance.valor()).toBeNull();
  });

  it('refleja el valor del modelo al limpiarlo desde fuera', () => {
    const { f, el } = escribir('5000');
    f.componentInstance.valor.set(null); f.detectChanges();
    expect(el.value).toBe('');
  });
});
