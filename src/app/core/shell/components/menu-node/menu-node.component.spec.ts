import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { getForm, tieneFormulario } from '../../form-registry';
import { MenuItem } from '../../models/menu.model';
import { MenuNodeComponent } from './menu-node.component';

const conPantalla: MenuItem = { id: 'mnu_sum_proc_soli_cons_soli', name: 'Solicitudes' } as MenuItem;
const sinPantalla: MenuItem = { id: 'mnu_inexistente_sin_pantalla', name: 'Opción sin pantalla' } as MenuItem;

function montar(item: MenuItem) {
  const f = TestBed.createComponent(MenuNodeComponent);
  f.componentRef.setInput('item', item);
  f.detectChanges();
  const boton = f.nativeElement.querySelector('.leaf-item-btn') as HTMLButtonElement;
  return { f, boton };
}

describe('Registro de pantallas sin ventana genérica (WI-014)', () => {
  it('una opción sin componente no tiene pantalla: getForm devuelve null', () => {
    expect(tieneFormulario(conPantalla.id)).toBe(true);
    expect(getForm(conPantalla.id)).toBeTruthy();
    expect(tieneFormulario(sinPantalla.id)).toBe(false);
    expect(getForm(sinPantalla.id)).toBeNull();
  });
});

describe('MenuNodeComponent: opciones sin pantalla (WI-014)', () => {
  it('la opción con pantalla está habilitada y emite la selección', () => {
    const { f, boton } = montar(conPantalla);
    let emitido: MenuItem | null = null;
    f.componentInstance.itemSelect.subscribe((i) => (emitido = i));
    expect(boton.disabled).toBe(false);
    expect(boton.classList.contains('leaf-off')).toBe(false);
    boton.click();
    expect(emitido).toEqual(conPantalla);
  });

  it('la opción sin pantalla se muestra tenue, inhabilitada y no emite la selección', () => {
    const { f, boton } = montar(sinPantalla);
    let emitido = false;
    f.componentInstance.itemSelect.subscribe(() => (emitido = true));
    expect(boton.disabled).toBe(true);
    expect(boton.classList.contains('leaf-off')).toBe(true);
    expect(boton.title).toContain('sin pantalla');
    boton.click();
    expect(emitido).toBe(false);
  });

  describe('grupos', () => {
    const grupo = (...hijos: MenuItem[]) => ({ id: 'grp', name: 'Grupo', children: hijos }) as MenuItem;
    const boton = (item: MenuItem) => montar(item).f.nativeElement.querySelector('.menu-group-btn') as HTMLButtonElement;

    it('un grupo sin ninguna opción con pantalla se muestra tenue pero se puede abrir', () => {
      const f = TestBed.createComponent(MenuNodeComponent);
      f.componentRef.setInput('item', grupo(sinPantalla, grupo(sinPantalla)));
      f.detectChanges();
      const b = f.nativeElement.querySelector('.menu-group-btn') as HTMLButtonElement;
      expect(b.classList.contains('group-off')).toBe(true);
      expect(b.disabled).toBe(false);
      b.click();
      f.detectChanges();
      expect(f.nativeElement.querySelector('.leaf-item-btn.leaf-off')).toBeTruthy();
    });

    it('un grupo con al menos un descendiente con pantalla se ve normal', () => {
      expect(boton(grupo(sinPantalla, grupo(conPantalla))).classList.contains('group-off')).toBe(false);
    });
  });
});
