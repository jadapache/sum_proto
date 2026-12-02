import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionService } from './aprobacion.service';

describe('AprobacionService (niveles de firma, RULE-004/029)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
  });

  it('por defecto la cadena tiene los cuatro niveles activos (D-014)', () => {
    const a = TestBed.inject(AprobacionService);
    expect(a.nivelesActivos()).toEqual([1, 2, 3, 4]);
    expect(a.niveles()).toHaveLength(4);
  });

  it('cada nivel conoce su rol y su opción de menú', () => {
    const a = TestBed.inject(AprobacionService);
    expect(a.niveles().map((n) => n.rol)).toEqual(['ACT-12', 'ACT-13', 'ACT-04', 'ACT-14']); // Especialista, Jefe, Gerencia, Calidad
    expect(a.configDe(1)).toMatchObject({ rol: 'ACT-12', menuId: 'mnu_sum_proc_soli_asol' });
    expect(a.configDe(3)).toMatchObject({ rol: 'ACT-04', menuId: 'mnu_sum_proc_soli_asol' });
    expect(a.configDe(99)).toBeUndefined();
  });

  it('la configuración guardada con niveles fuera de la cadena (más de 4) se descarta al leerla', () => {
    localStorage.setItem('sum.nivelesAprobacion.v2', JSON.stringify([
      { nivel: 1, nombre: 'a', rol: 'ACT-12', menuId: 'm1', activo: true, condicion: null },
      { nivel: 2, nombre: 'b', rol: 'ACT-13', menuId: 'm2', activo: true, condicion: null },
      { nivel: 5, nombre: 'c', rol: 'ACT-09', menuId: 'm5', activo: true, condicion: null }
    ]));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(AprobacionService).nivelesActivos()).toEqual([1, 2]);
    localStorage.removeItem('sum.nivelesAprobacion.v2');
  });
});
