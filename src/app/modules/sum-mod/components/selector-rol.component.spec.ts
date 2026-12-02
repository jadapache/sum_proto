import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { UsuarioService } from '../services/usuario.service';
import { SelectorRolComponent } from './selector-rol.component';

describe('SelectorRolComponent (TASK-006, combobox WI-014)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SelectorRolComponent] });
    TestBed.inject(UsuarioService).restablecer();
  });

  /** Despliega «Cambiar de rol» y abre la lista del combobox. */
  function abrir() {
    const f = TestBed.createComponent(SelectorRolComponent);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    (el.querySelector('[data-testid="cambiar-rol"]') as HTMLButtonElement).click();
    f.detectChanges();
    const trigger = el.querySelector('[data-testid="selector-rol"]') as HTMLButtonElement;
    trigger.click();
    f.detectChanges();
    const q = (t: string) => el.querySelector(t) as HTMLButtonElement;
    return { f, el, trigger, q };
  }

  it('elegir un rol lo deja pendiente y «Cambiarse» actualiza el actor actual', () => {
    const { f, el, trigger, q } = abrir();
    expect(trigger.getAttribute('role')).toBe('combobox');
    const opciones = el.querySelectorAll<HTMLElement>('[data-testid="rol-opcion"]');
    expect(opciones.length).toBe(10);

    const u = TestBed.inject(UsuarioService);
    expect(u.actor()).toBe('ACT-01');
    opciones[3].click();
    f.detectChanges();
    expect(u.actor()).toBe('ACT-01'); // aún pendiente
    expect(trigger.textContent).toContain('Gerencia');

    q('[data-testid="confirmar-rol"]').click();
    f.detectChanges();
    expect(u.actor()).toBe('ACT-04');
    expect(el.querySelector('[data-testid="selector-rol"]')).toBeNull();
  });

  it('«Cancelar» descarta el rol elegido y cierra el formulario', () => {
    const { f, el, q } = abrir();
    el.querySelectorAll<HTMLElement>('[data-testid="rol-opcion"]')[4].click();
    f.detectChanges();
    q('[data-testid="cancelar-rol"]').click();
    f.detectChanges();
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-01');
    expect(el.querySelector('[data-testid="selector-rol"]')).toBeNull();
  });

  it('«Cambiarse» está deshabilitado mientras no se elija otro rol', () => {
    const { q } = abrir();
    expect(q('[data-testid="confirmar-rol"]').disabled).toBe(true);
  });

  it('se maneja con el teclado: flechas para moverse y Enter para elegir', () => {
    const { f, trigger, q } = abrir();
    const tecla = (key: string) => {
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      f.detectChanges();
    };
    tecla('ArrowDown');
    tecla('ArrowDown');
    tecla('Enter');
    q('[data-testid="confirmar-rol"]').click();
    f.detectChanges();
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-03');
  });

  it('Escape cierra la lista sin cambiar el rol', () => {
    const { f, el, trigger } = abrir();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(el.querySelector('[role="listbox"]')).toBeNull();
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-01');
  });
});
