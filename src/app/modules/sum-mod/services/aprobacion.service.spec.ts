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
    expect(a.niveles()).toHaveLength(2);
  });

  it('cada nivel conoce su rol y su opción de menú', () => {
    const a = TestBed.inject(AprobacionService);
    expect(a.configDe(1)).toMatchObject({ rol: 'ACT-10', menuId: 'mnu_sum_proc_soli_vsol' });
    expect(a.configDe(2)).toMatchObject({ rol: 'ACT-04', menuId: 'mnu_sum_proc_soli_asol' });
    expect(a.configDe(99)).toBeUndefined();
  });

  it('la configuración guardada con los niveles retirados (3–6) se descarta al leerla', () => {
    localStorage.setItem('sum.nivelesAprobacion.v1', JSON.stringify([
      { nivel: 1, nombre: 'a', rol: 'ACT-10', menuId: 'm1', activo: true, condicion: null },
      { nivel: 2, nombre: 'b', rol: 'ACT-04', menuId: 'm2', activo: true, condicion: null },
      { nivel: 4, nombre: 'c', rol: 'ACT-09', menuId: 'm4', activo: true, condicion: null }
    ]));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(AprobacionService).nivelesActivos()).toEqual([1, 2]);
  });
});
