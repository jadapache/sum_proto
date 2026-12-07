import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { FiltroAccionComponent } from './filtro-accion.component';

describe('FiltroAccionComponent (WI-031)', () => {
  it('muestra la etiqueta y el contador, y alterna el filtro al pulsar', () => {
    const f = TestBed.createComponent(FiltroAccionComponent);
    f.componentRef.setInput('etiqueta', 'Mis asignadas');
    f.componentRef.setInput('contador', 6);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const btn = el.querySelector('[data-testid="filtro-accion"]') as HTMLButtonElement;
    expect(btn.textContent).toContain('Mis asignadas');
    expect(el.querySelector('[data-testid="filtro-accion-contador"]')!.textContent).toBe('6');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    btn.click(); f.detectChanges();
    expect(f.componentInstance.activo()).toBe(true);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    btn.click(); f.detectChanges();
    expect(f.componentInstance.activo()).toBe(false);
  });
});
