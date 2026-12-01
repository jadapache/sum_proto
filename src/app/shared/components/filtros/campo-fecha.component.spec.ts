import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CampoFechaComponent, fechaDeIso } from './campo-fecha.component';

@Component({
  selector: 'app-host-fecha',
  standalone: true,
  imports: [CampoFechaComponent],
  template: `<app-campo-fecha etiqueta="Fecha inicial" testid="f-fecha" [(value)]="valor" />`
})
class HostFechaComponent {
  readonly valor = signal('2026-03-15');
}

function montar() {
  const f = TestBed.createComponent(HostFechaComponent);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const input = () => el.querySelector('[data-testid="f-fecha"]') as HTMLInputElement;
  return { f, el, input };
}

describe('fechaDeIso', () => {
  it('acepta fechas reales y rechaza las que no existen', () => {
    expect(fechaDeIso('2026-02-28')).toBeTruthy();
    expect(fechaDeIso('2026-02-31')).toBeNull();
    expect(fechaDeIso('15/03/2026')).toBeNull();
    expect(fechaDeIso('')).toBeNull();
  });
});

describe('CampoFechaComponent (WI-014)', () => {
  it('muestra el valor y el ícono de calendario dentro del campo', () => {
    const { input, el } = montar();
    expect(input().value).toBe('2026-03-15');
    expect(input().placeholder).toBe('aaaa-mm-dd');
    expect(el.querySelector('[data-testid="fecha-toggle"]')).toBeTruthy();
  });

  it('escribir una fecha válida actualiza el valor; una inválida se descarta al salir', () => {
    const { f, input } = montar();
    input().value = '2026-12-01';
    input().dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.valor()).toBe('2026-12-01');

    input().value = '2026-13-45';
    input().dispatchEvent(new Event('input'));
    input().dispatchEvent(new Event('blur'));
    f.detectChanges();
    expect(f.componentInstance.valor()).toBe('2026-12-01');
    expect(input().value).toBe('2026-12-01');
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('el calendario elige un día, navega entre meses y cierra con Escape', () => {
    const { f, el } = montar();
    (el.querySelector('[data-testid="fecha-toggle"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('[data-testid="fecha-calendario"]')).toBeTruthy();

    (el.querySelector('[data-testid="fecha-mes-sig"]') as HTMLButtonElement).click();
    f.detectChanges();
    const dia = [...el.querySelectorAll<HTMLButtonElement>('[data-testid="fecha-dia"]')].find((b) => b.getAttribute('aria-label') === '2026-04-10')!;
    dia.click();
    f.detectChanges();
    expect(f.componentInstance.valor()).toBe('2026-04-10');
    expect(el.querySelector('[data-testid="fecha-calendario"]')).toBeNull();

    (el.querySelector('[data-testid="fecha-toggle"]') as HTMLButtonElement).click();
    f.detectChanges();
    el.querySelector('app-campo-fecha')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(el.querySelector('[data-testid="fecha-calendario"]')).toBeNull();
  });

  it('Limpiar vacía el valor y un cambio externo actualiza el texto', () => {
    const { f, el, input } = montar();
    (el.querySelector('[data-testid="fecha-toggle"]') as HTMLButtonElement).click();
    f.detectChanges();
    (el.querySelector('[data-testid="fecha-limpiar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.valor()).toBe('');

    f.componentInstance.valor.set('2027-01-02');
    f.detectChanges();
    expect(input().value).toBe('2027-01-02');
  });
});
