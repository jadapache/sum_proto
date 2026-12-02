import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionService } from './aprobacion.service';

describe('AprobacionService (niveles de firma, RULE-004/029)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
  });

  it('por defecto solo los niveles 1 y 2 están activos', () => {
    const a = TestBed.inject(AprobacionService);
    expect(a.nivelesActivos()).toEqual([1, 2]);
    expect(a.niveles()).toHaveLength(6);
  });

  it('cada nivel conoce su rol y su opción de menú', () => {
    const a = TestBed.inject(AprobacionService);
    expect(a.configDe(1)).toMatchObject({ rol: 'ACT-10', menuId: 'mnu_sum_proc_soli_vsol' });
    expect(a.configDe(2)).toMatchObject({ rol: 'ACT-04', menuId: 'mnu_sum_proc_soli_asol' });
    expect(a.configDe(99)).toBeUndefined();
  });

  it('activar un nivel adicional lo incluye en orden (TEST-039)', () => {
    const a = TestBed.inject(AprobacionService);
    a.setActivo(6, true);
    a.setActivo(3, true);
    expect(a.nivelesActivos()).toEqual([1, 2, 3, 6]);
    a.setActivo(3, false);
    expect(a.nivelesActivos()).toEqual([1, 2, 6]);
  });

  it('los niveles 1 y 2 no se pueden desactivar', () => {
    const a = TestBed.inject(AprobacionService);
    a.setActivo(1, false);
    a.setActivo(2, false);
    expect(a.nivelesActivos()).toEqual([1, 2]);
  });

  it('la configuración persiste entre recargas y restablecer vuelve al valor por defecto', () => {
    TestBed.inject(AprobacionService).setActivo(4, true);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const a = TestBed.inject(AprobacionService);
    expect(a.nivelesActivos()).toEqual([1, 2, 4]);
    a.restablecer();
    expect(a.nivelesActivos()).toEqual([1, 2]);
  });
});
