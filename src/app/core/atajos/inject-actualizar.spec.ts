import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHotkeys } from '@tanstack/angular-hotkeys';
import { describe, expect, it, vi } from 'vitest';
import { AtajosService } from './atajos.service';
import { injectAccionActualizar } from './inject-actualizar';

const accion = vi.fn();

@Component({ selector: 'app-pantalla-prueba', standalone: true, template: '' })
class PantallaPruebaComponent {
  constructor() {
    injectAccionActualizar(() => accion());
  }
}

function f5(): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key: 'F5', code: 'F5', bubbles: true, cancelable: true });
  document.dispatchEvent(e);
  return e;
}

describe('injectAccionActualizar (F5 mientras la pantalla existe)', () => {
  it('F5 ejecuta Actualizar de la pantalla y se retira al destruirla', () => {
    TestBed.configureTestingModule({ providers: [provideHotkeys()] });
    TestBed.inject(AtajosService);
    const f = TestBed.createComponent(PantallaPruebaComponent);
    f.detectChanges();
    TestBed.tick();

    const e = f5();
    expect(accion).toHaveBeenCalledTimes(1);
    expect(e.defaultPrevented).toBe(true);

    f.destroy();
    const sin = f5();
    expect(accion).toHaveBeenCalledTimes(1);
    expect(sin.defaultPrevented).toBe(false);
  });
});

