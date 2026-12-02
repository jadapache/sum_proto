import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CatalogoService } from './catalogo.service';

describe('CatalogoService (catálogos de solo lectura, RULE-024)', () => {
  let c: CatalogoService;
  beforeEach(() => {
    TestBed.configureTestingModule({});
    c = TestBed.inject(CatalogoService);
  });

  it('solo ofrece insumos médicos tipo 3 (TEST-033)', () => {
    const todos = c.insumos();
    expect(todos.length).toBeGreaterThan(0);
    expect(todos.every((p) => p.tipoProducto === 3 && p.activo)).toBe(true);
    expect(todos.some((p) => p.codigo === 'MED-0001')).toBe(false);
  });

  it('el medicamento existe en el catálogo pero no se ofrece como insumo', () => {
    expect(c.producto(2001)?.tipoProducto).toBe(1);
    expect(c.insumos('paracetamol')).toEqual([]);
  });

  it('busca por nombre o por código, sin distinguir mayúsculas', () => {
    expect(c.insumos('guantes').map((p) => p.id)).toEqual([1001]);
    expect(c.insumos('INS-0004').map((p) => p.id)).toEqual([1004]);
    expect(c.insumos('  JERINGA  ').map((p) => p.id)).toEqual([1002]);
    expect(c.insumos('zzz')).toEqual([]);
  });

  it('producto devuelve undefined si no existe', () => {
    expect(c.producto(999999)).toBeUndefined();
  });

  it('expone ubicaciones, prioridades, presentaciones y tipos de compra provisionales', () => {
    expect(c.ubicaciones().map((u) => u.nombre)).toContain('Cirugía');
    expect(c.prioridades().map((p) => p.nombre)).toEqual([
      'Antes de 6 Horas', 'Crítico 1 hora', 'Crítico 3 días', 'Crítico 6 horas', 'Inmediato', 'Neonatos - Primera Vez', 'Otros Días', 'Resultado Crítico', 'Un Día'
    ]);
    expect(c.presentaciones().length).toBeGreaterThan(0);
    expect(c.tiposCompra()).toHaveLength(3);
    expect(c.tiposCompra().every((t) => t.nombre.includes('provisional'))).toBe(true);
  });

  it('cada ubicación pertenece a una sede válida', () => {
    expect(c.ubicaciones().every((u) => ['HIC', 'ICV', 'IMAP', 'COM'].includes(u.sedeId))).toBe(true);
  });
});
