import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RolDemoService } from '@sahi/common';
import { UsuarioService } from '../../../data-access/services/usuario.service';
import { SelectorRolComponent } from './selector-rol.component';

describe('SelectorRolComponent (TASK-006, combobox WI-014)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SelectorRolComponent] });
    TestBed.inject(UsuarioService).restablecer();
  });

  /** La tarjeta del usuario es el combobox: un clic despliega la lista. */
  function montar(abrir = true) {
    const f = TestBed.createComponent(SelectorRolComponent);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const trigger = el.querySelector('[data-testid="selector-rol"]') as HTMLButtonElement;
    if (abrir) {
      trigger.click();
      f.detectChanges();
    }
    return { f, el, trigger };
  }

  it('la tarjeta despliega la lista directamente y muestra el rol actual sin «(demo)»', () => {
    const { el, trigger } = montar();
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.textContent).toContain('Servicio solicitante');
    expect(trigger.textContent).not.toContain('(demo)');
    expect(el.querySelectorAll('[data-testid="rol-opcion"]').length).toBe(9);
    expect(el.querySelector('[data-testid="cambiar-rol"]')).toBeNull();
  });

  it('lista un solo usuario de Compras; los otros dos quedan para el modal de asignación (WI-044)', () => {
    const { el } = montar();
    const textos = [...el.querySelectorAll('[data-testid="rol-opcion"]')].map((o) => o.textContent ?? '');
    expect(textos.filter((t) => t.includes('Usuario Aux. Compras')).length).toBe(1);
    expect(textos.some((t) => t.includes('Auxiliar de Compras') && !t.includes('Usuario Aux.'))).toBe(false);
  });

  it('elegir un rol lo cambia de inmediato y cierra la lista', () => {
    const { f, el, trigger } = montar();
    el.querySelectorAll<HTMLElement>('[data-testid="rol-opcion"]')[2].click();
    f.detectChanges();
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-04');
    expect(trigger.textContent).toContain('Gerencia');
    expect(el.querySelector('[role="listbox"]')).toBeNull();
  });

  it('se maneja con el teclado: flechas para moverse y Enter para elegir', () => {
    const { f, trigger } = montar();
    const tecla = (key: string) => {
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      f.detectChanges();
    };
    tecla('ArrowDown');
    tecla('ArrowDown');
    tecla('Enter');
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-04');
  });

  it('Escape cierra la lista sin cambiar el rol', () => {
    const { f, el, trigger } = montar();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(el.querySelector('[role="listbox"]')).toBeNull();
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-01');
  });

  it('filtra los roles por texto y, en Administración de Personal, lista solo los de Nómina', () => {
    const { f, el } = montar();
    const filtro = el.querySelector('[data-testid="rol-filtro"]') as HTMLInputElement;
    filtro.value = 'jefe';
    filtro.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect([...el.querySelectorAll('[data-testid="rol-opcion"]')].every((o) => (o.textContent ?? '').toLowerCase().includes('jefe'))).toBe(true);
    filtro.value = 'zzz';
    filtro.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(el.querySelector('[data-testid="rol-vacio"]')).not.toBeNull();
    TestBed.inject(RolDemoService).fijarModulo('adp');
    filtro.value = '';
    filtro.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect([...el.querySelectorAll('[data-testid="rol-opcion"] .rol__nombre')].map((o) => o.textContent?.trim())).toEqual(['Auxiliar Jr. Nómina', 'Prof. Nómina', 'Jefe de Nómina']);
  });
});
