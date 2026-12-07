import { TestBed } from '@angular/core/testing';
import { provideHotkeys } from '@tanstack/angular-hotkeys';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { MENU_MODULES } from '../shell/menu-data';
import { MenuItem } from '../shell/models/menu.model';
import { FILTROS_REQ_VACIOS } from '../../modules/sum-mod/domain/filtros-requerimientos';
import { RequerimientoContextService } from '../../modules/sum-mod/services/requerimiento-context.service';
import { ADM_MOD_ATAJOS } from '../../modules/adm-mod/adm-mod.registry';
import { SUM_MOD_ATAJOS } from '../../modules/sum-mod/sum-mod.registry';
import { AtajosService } from './atajos.service';
import { ATAJOS_PANTALLA } from './atajos.token';

interface Tecla { key: string; code?: string; ctrl?: boolean; alt?: boolean }

/** Presiona una tecla sobre `document` y devuelve el evento (para ver si se canceló la acción del navegador). */
function presionar(t: Tecla): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key: t.key, code: t.code, ctrlKey: !!t.ctrl, altKey: !!t.alt, bubbles: true, cancelable: true });
  document.dispatchEvent(e);
  return e;
}
const CTRL_S = { key: 's', code: 'KeyS', ctrl: true };
const CTRL_D = { key: 'd', code: 'KeyD', ctrl: true };
const CTRL_O = { key: 'o', code: 'KeyO', ctrl: true };
const CTRL_T = { key: 't', code: 'KeyT', ctrl: true };
const ALT_T = { key: 't', code: 'KeyT', alt: true };
const CTRL_E = { key: 'e', code: 'KeyE', ctrl: true };
const CTRL_I = { key: 'i', code: 'KeyI', ctrl: true };
const CTRL_B = { key: 'b', code: 'KeyB', ctrl: true };
const F1 = { key: 'F1', code: 'F1' };
const F5 = { key: 'F5', code: 'F5' };
const ESC = { key: 'Escape', code: 'Escape' };

function buscar(items: MenuItem[], id: string): MenuItem | undefined {
  for (const it of items) {
    if (it.id === id) return it;
    const h = it.children ? buscar(it.children, id) : undefined;
    if (h) return h;
  }
  return undefined;
}

describe('AtajosService (comandos y atajos, WI-013)', () => {
  let svc: AtajosService;
  let host: { abrirPantalla: Mock<(formId: string, titulo: string) => void>; enfocarBusqueda: Mock<() => void> };

  const contexto = (modulo: string, pantalla: string | null = null, nombre = modulo, titulo = '') => {
    svc.contexto.set({ modulo, moduloNombre: nombre, pantalla, pantallaTitulo: titulo });
    TestBed.tick();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHotkeys(), { provide: ATAJOS_PANTALLA, useValue: [...SUM_MOD_ATAJOS, ...ADM_MOD_ATAJOS] }] });
    svc = TestBed.inject(AtajosService);
    host = { abrirPantalla: vi.fn<(formId: string, titulo: string) => void>(), enfocarBusqueda: vi.fn<() => void>() };
    svc.conectar(host);
    svc.instalada.set(false);
    TestBed.inject(RequerimientoContextService).filtrosRequerimientos.set({ ...FILTROS_REQ_VACIOS });
    contexto('sum', null, 'Suministros');
  });

  describe('acceso a pantallas de Suministros (legado)', () => {
    it('Ctrl+S abre Crear solicitud y cancela el guardado del navegador', () => {
      const e = presionar(CTRL_S);
      expect(host.abrirPantalla).toHaveBeenCalledWith('mnu_sum_proc_soli_soli', 'Crear solicitud');
      expect(e.defaultPrevented).toBe(true);
    });

    it('Ctrl+S abre Requerimientos en la pestaña «Requerimiento» sin edición pendiente', () => {
      const ctx = TestBed.inject(RequerimientoContextService);
      ctx.pestanaRequerimientos.set('CONSULTAR');
      ctx.edicionId.set('x');
      presionar(CTRL_S);
      expect(ctx.pestanaRequerimientos()).toBe('REQUERIMIENTO');
      expect(ctx.edicionId()).toBeNull();
    });

    it('Ctrl+D abre Requerimientos › Consultar con «Requieren mi acción» ya activo', () => {
      const ctx = TestBed.inject(RequerimientoContextService);
      ctx.filtrosRequerimientos.set({ ...FILTROS_REQ_VACIOS, q: 'otra cosa', estado: 'APROBADO' });
      ctx.pestanaRequerimientos.set('REQUERIMIENTO');
      const e = presionar(CTRL_D);
      expect(host.abrirPantalla).toHaveBeenCalledWith('mnu_sum_proc_soli_cons_soli', 'Solicitudes pendientes');
      expect(ctx.filtrosRequerimientos()).toEqual({ ...FILTROS_REQ_VACIOS, requierenAccion: true });
      expect(ctx.pestanaRequerimientos()).toBe('CONSULTAR');
      expect(e.defaultPrevented).toBe(true);
    });

    it('Ctrl+O abre Orden de compra', () => {
      presionar(CTRL_O);
      expect(host.abrirPantalla).toHaveBeenCalledWith('mnu_sum_proc_comp_orde', 'Orden de compra');
    });
  });

  describe('Transacciones de inventario: Ctrl+T solo en la aplicación instalada (PWA)', () => {
    it('en una pestaña responde a Alt+T y no a Ctrl+T', () => {
      presionar(CTRL_T);
      expect(host.abrirPantalla).not.toHaveBeenCalled();
      presionar(ALT_T);
      expect(host.abrirPantalla).toHaveBeenCalledWith('mnu_sum_proc_inve_tran', 'Transacciones de inventario');
      expect(svc.atajoDe('mnu_sum_proc_inve_tran', 'sum')).toBe('Alt+T');
    });

    it('instalada responde a Ctrl+T (y a Alt+T) y muestra Ctrl+T', () => {
      svc.instalada.set(true);
      TestBed.tick();
      const e = presionar(CTRL_T);
      expect(host.abrirPantalla).toHaveBeenCalledWith('mnu_sum_proc_inve_tran', 'Transacciones de inventario');
      expect(e.defaultPrevented).toBe(true);
      presionar(ALT_T);
      expect(host.abrirPantalla).toHaveBeenCalledTimes(2);
      expect(svc.atajoDe('mnu_sum_proc_inve_tran', 'sum')).toBe('Ctrl+T');
    });
  });

  describe('ámbito por módulo activo', () => {
    it('los atajos de Suministros no se disparan en Admisiones y viceversa', () => {
      contexto('adm', null, 'Admisiones');
      presionar(CTRL_S);
      presionar(CTRL_O);
      expect(host.abrirPantalla).not.toHaveBeenCalled();
      presionar(CTRL_E);
      expect(host.abrirPantalla).toHaveBeenCalledWith('mnu_Adm_Proc_Aten', 'Abrir Atención del Paciente');
      presionar(CTRL_I);
      expect(host.abrirPantalla).toHaveBeenLastCalledWith('mnu_Adm_Proc_Cita', 'Abrir Citas');
    });

    it('Ctrl+E no hace nada en Suministros (sin pantalla de etiquetas en el prototipo)', () => {
      presionar(CTRL_E);
      expect(host.abrirPantalla).not.toHaveBeenCalled();
    });

    it('en un módulo sin atajos solo quedan los transversales', () => {
      contexto('apl', null, 'Administración de Aplicación');
      presionar(CTRL_S);
      expect(host.abrirPantalla).not.toHaveBeenCalled();
      presionar(CTRL_B);
      expect(host.enfocarBusqueda).toHaveBeenCalled();
    });
  });

  describe('transversales', () => {
    it('Ctrl+B enfoca la búsqueda global', () => {
      const e = presionar(CTRL_B);
      expect(host.enfocarBusqueda).toHaveBeenCalledTimes(1);
      expect(e.defaultPrevented).toBe(true);
    });

    it('F1 abre y cierra el catálogo; Esc lo cierra', () => {
      presionar(F1);
      expect(svc.catalogoAbierto()).toBe(true);
      TestBed.tick();
      presionar(F1);
      expect(svc.catalogoAbierto()).toBe(false);
      presionar(F1);
      TestBed.tick();
      presionar(ESC);
      expect(svc.catalogoAbierto()).toBe(false);
    });

    it('con el catálogo abierto solo funcionan F1 y Esc', () => {
      presionar(F1);
      TestBed.tick();
      presionar(CTRL_S);
      presionar(CTRL_B);
      expect(host.abrirPantalla).not.toHaveBeenCalled();
      expect(host.enfocarBusqueda).not.toHaveBeenCalled();
    });

    it('Esc sin catálogo no cancela la acción del navegador', () => {
      expect(presionar(ESC).defaultPrevented).toBe(false);
    });

    it('F5 ejecuta la acción registrada y evita el refresco del navegador', () => {
      const actualizar = vi.fn();
      const quitar = svc.registrarActualizar(actualizar);
      const e = presionar(F5);
      expect(actualizar).toHaveBeenCalledTimes(1);
      expect(e.defaultPrevented).toBe(true);
      quitar();
      expect(presionar(F5).defaultPrevented).toBe(false);
      expect(actualizar).toHaveBeenCalledTimes(1);
    });

    it('registrar otra acción reemplaza a la anterior y quitar la vieja no borra la nueva', () => {
      const a = vi.fn(), b = vi.fn();
      const quitarA = svc.registrarActualizar(a);
      svc.registrarActualizar(b);
      quitarA();
      presionar(F5);
      expect(b).toHaveBeenCalledTimes(1);
      expect(a).not.toHaveBeenCalled();
    });
  });

  describe('atajos de la pantalla activa', () => {
    it('solo están vigentes mientras esa pantalla está activa', () => {
      const guardar = vi.fn();
      svc.registrarComandos('mnu_x', [{ id: 'x.guardar', titulo: 'Guardar', descripcion: 'Guardar el registro', teclas: [{ tecla: 'Alt+G' }], ejecutar: guardar }]);
      const ALT_G = { key: 'g', code: 'KeyG', alt: true };
      presionar(ALT_G);
      expect(guardar).not.toHaveBeenCalled();
      contexto('sum', 'mnu_x', 'Suministros', 'Pantalla X');
      presionar(ALT_G);
      expect(guardar).toHaveBeenCalledTimes(1);
      contexto('sum', 'mnu_otra', 'Suministros', 'Otra');
      presionar(ALT_G);
      expect(guardar).toHaveBeenCalledTimes(1);
    });

    it('un comando no vigente se oculta y se deshabilita; quitar el registro lo elimina', () => {
      let vigente = true;
      const ejecutar = vi.fn();
      const quitar = svc.registrarComandos('mnu_x', [{ id: 'x.a', titulo: 'A', descripcion: 'a', teclas: [{ tecla: 'Alt+A' }], ejecutar, vigente: () => vigente }]);
      contexto('sum', 'mnu_x', 'Suministros', 'X');
      expect(svc.catalogo()[2].items.map((i) => i.id)).toEqual(['x.a']);
      vigente = false;
      contexto('sum', 'mnu_x', 'Suministros', 'X ');
      expect(svc.catalogo()[2].items).toEqual([]);
      vigente = true;
      contexto('sum', 'mnu_x', 'Suministros', 'X');
      quitar();
      TestBed.tick();
      expect(svc.catalogo()[2].items).toEqual([]);
    });
  });

  describe('catálogo (F1)', () => {
    it('agrupa en transversales, módulo activo y pantalla activa, con «sin atajo» cuando está vacío', () => {
      const g = svc.catalogo();
      expect(g.map((x) => x.titulo)).toEqual(['1. Transversales', '2. Módulo activo: Suministros', '3. Pantalla activa: ninguna']);
      expect(g[0].items.map((i) => i.tecla)).toEqual(['F1', 'Esc', 'Ctrl+B', 'F5']);
      expect(g[1].items.map((i) => [i.titulo, i.tecla])).toEqual([
        ['Crear solicitud', 'Ctrl+S'], ['Solicitudes pendientes', 'Ctrl+D'], ['Orden de compra', 'Ctrl+O'], ['Transacciones de inventario', 'Alt+T']
      ]);
      expect(g[2].items).toEqual([]);
      expect(g[2].vacio).toContain('Sin ventana activa');
    });

    it('cambia con el módulo activo', () => {
      contexto('adm', null, 'Admisiones');
      const g = svc.catalogo();
      expect(g[1].titulo).toBe('2. Módulo activo: Admisiones');
      expect(g[1].items.map((i) => i.tecla)).toEqual(['Ctrl+E', 'Ctrl+I']);
    });

    it('con el catálogo abierto sigue mostrando todos los atajos vigentes aunque solo F1 y Esc funcionen', () => {
      svc.catalogoAbierto.set(true);
      expect(svc.catalogo()[1].items.map((i) => i.tecla)).toEqual(['Ctrl+S', 'Ctrl+D', 'Ctrl+O', 'Alt+T']);
      expect(svc.vigentes().map((c) => c.id)).toEqual(['catalogo', 'cerrar']);
    });
  });

  describe('menú', () => {
    it('muestra el atajo en las opciones que lo tienen, sin modificar el menú original', () => {
      const original = buscar(MENU_MODULES.find((m) => m.code === 'sum')!.items, 'mnu_sum_proc_soli_soli');
      const antes = original?.shortcut;
      const modulos = svc.decorarMenu(MENU_MODULES);
      const sum = modulos.find((m) => m.code === 'sum')!;
      expect(buscar(sum.items, 'mnu_sum_proc_soli_soli')?.shortcut).toBe('Ctrl+S');
      expect(buscar(sum.items, 'mnu_sum_proc_comp_orde')?.shortcut).toBe('Ctrl+O');
      expect(buscar(sum.items, 'mnu_sum_proc_inve_tran')?.shortcut).toBe('Alt+T');
      expect(buscar(sum.items, 'mnu_sum_proc_comp_coti')?.shortcut).toBeUndefined();
      expect(original?.shortcut).toBe(antes);
    });

    it('Admisiones conserva Ctrl+E y Ctrl+I', () => {
      const adm = svc.decorarMenu(MENU_MODULES).find((m) => m.code === 'adm')!;
      expect(buscar(adm.items, 'mnu_Adm_Proc_Aten')?.shortcut).toBe('Ctrl+E');
      expect(buscar(adm.items, 'mnu_Adm_Proc_Cita')?.shortcut).toBe('Ctrl+I');
    });

    it('instalada, Transacciones de inventario muestra Ctrl+T', () => {
      svc.instalada.set(true);
      const sum = svc.decorarMenu(MENU_MODULES).find((m) => m.code === 'sum')!;
      expect(buscar(sum.items, 'mnu_sum_proc_inve_tran')?.shortcut).toBe('Ctrl+T');
    });
  });
});
