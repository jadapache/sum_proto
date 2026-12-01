import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { InventarioService } from './inventario.service';

describe('InventarioService (existencias simuladas, RULE-002)', () => {
  let inv: InventarioService;
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    inv = TestBed.inject(InventarioService);
  });

  it('existencia = semilla; por sede y total', () => {
    expect(inv.existenciaTotal(1001, 'HIC')).toBe(500);
    expect(inv.existenciaTotal(1001, 'ICV')).toBe(0);
    expect(inv.existenciaTotal(1004)).toBe(25);
    expect(inv.stock(1004, 'ICV')[0].bodegaId).toBe('ICV-ALM');
    expect(inv.stock(1004, 'HIC')).toEqual([]);
  });

  it('un producto sin existencias sembradas tiene existencia 0', () => {
    expect(inv.existenciaTotal(999999)).toBe(0);
  });

  it('los movimientos suman o restan a la bodega (despacho y recepción)', () => {
    inv.registrarMovimiento({ productoId: 1001, bodegaId: 'CSH-ALM', delta: -10, motivo: 'DESPACHO', requerimientoId: 'r1', usuario: 'bodega' });
    expect(inv.existenciaTotal(1001, 'HIC')).toBe(490);
    inv.registrarMovimiento({ productoId: 1001, bodegaId: 'CSH-ALM', delta: 4, motivo: 'RECEPCION', requerimientoId: 'r2', usuario: 'bodega' });
    expect(inv.existenciaTotal(1001, 'HIC')).toBe(494);
    expect(inv.movimientos().map((m) => m.motivo)).toEqual(['DESPACHO', 'RECEPCION']);
  });

  it('cada movimiento recibe id y fecha', () => {
    const m = inv.registrarMovimiento({ productoId: 1002, bodegaId: 'CSH-ALM', delta: 1, motivo: 'RECEPCION', requerimientoId: 'r', usuario: 'u' });
    expect(m.id).toBeTruthy();
    expect(Number.isNaN(Date.parse(m.fecha))).toBe(false);
  });

  it('los movimientos persisten entre recargas y restablecer los borra', () => {
    inv.registrarMovimiento({ productoId: 1002, bodegaId: 'CSH-ALM', delta: 5, motivo: 'RECEPCION', requerimientoId: 'r', usuario: 'u' });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const otra = TestBed.inject(InventarioService);
    expect(otra.existenciaTotal(1002, 'HIC')).toBe(45);
    otra.restablecer();
    expect(otra.existenciaTotal(1002, 'HIC')).toBe(40);
  });

  it('antecedentes de compra por producto; vacío si no hay (TEST-034)', () => {
    expect(inv.antecedentes(1003)).toHaveLength(1);
    expect(inv.antecedentes(1003)[0].ocNumero).toBe('OC-DEMO-0087');
    expect(inv.antecedentes(1001)).toEqual([]);
  });
});
