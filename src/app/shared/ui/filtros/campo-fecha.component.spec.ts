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

  it('el calendario empieza el domingo, elige un día, navega entre meses y cierra con Escape', () => {
    const { f, el } = montar();
    (el.querySelector('[data-testid="fecha-toggle"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('[data-testid="fecha-calendario"]')).toBeTruthy();
    expect(el.querySelector('.fecha__dow')?.textContent).toBe('DO');
    expect(el.querySelector('[data-testid="fecha-titulo"]')?.textContent).toContain('Marzo');

    (el.querySelector('[data-testid="fecha-sig"]') as HTMLButtonElement).click();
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

  it('el título pasa de días a meses y a años (década) y se elige año, mes y día', () => {
    const { f, el } = montar();
    const click = (t: string) => { (el.querySelector('[data-testid="' + t + '"]') as HTMLElement).click(); f.detectChanges(); };
    click('fecha-toggle');
    click('fecha-titulo'); // meses
    expect(el.querySelectorAll('[data-testid="fecha-mes"]').length).toBe(12);
    expect(el.querySelector('[data-testid="fecha-titulo"]')?.textContent).toContain('2026');
    click('fecha-titulo'); // años
    expect(el.querySelector('[data-testid="fecha-titulo"]')?.textContent).toContain('2020 – 2029');
    const anio = [...el.querySelectorAll<HTMLElement>('[data-testid="fecha-anio"]')].find((b) => b.textContent!.trim() === '2028')!;
    anio.click(); f.detectChanges();
    const mes = [...el.querySelectorAll<HTMLElement>('[data-testid="fecha-mes"]')].find((b) => b.textContent!.trim() === 'Jul')!;
    mes.click(); f.detectChanges();
    const dia = [...el.querySelectorAll<HTMLButtonElement>('[data-testid="fecha-dia"]')].find((b) => b.getAttribute('aria-label') === '2028-07-04')!;
    dia.click(); f.detectChanges();
    expect(f.componentInstance.valor()).toBe('2028-07-04');
  });

  it('«Hoy» elige el día actual y el botón de limpiar vacía el valor', () => {
    const { f, el, input } = montar();
    const click = (t: string) => { (el.querySelector('[data-testid="' + t + '"]') as HTMLElement).click(); f.detectChanges(); };
    click('fecha-toggle');
    click('fecha-hoy');
    const hoy = new Date();
    const iso = [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'), String(hoy.getDate()).padStart(2, '0')].join('-');
    expect(f.componentInstance.valor()).toBe(iso);
    click('fecha-limpiar');
    expect(f.componentInstance.valor()).toBe('');
    expect(el.querySelector('[data-testid="fecha-limpiar"]')).toBeNull();

    f.componentInstance.valor.set('2027-01-02');
    f.detectChanges();
    expect(input().value).toBe('2027-01-02');
  });
});
