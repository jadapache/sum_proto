import { Injectable, computed, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ANTECEDENTES, AntecedenteCompra, STOCK, StockBodega } from '../data/seed.mock';
import { SedeId } from '../models/enums';

const CLAVE = 'sum.inventario.movimientos.v1';

/** Movimiento de inventario simulado (despacho: delta < 0; recepción: delta > 0). */
export interface MovimientoInventario {
  id: string;
  productoId: number;
  bodegaId: string;
  delta: number;
  motivo: 'DESPACHO' | 'RECEPCION';
  requerimientoId: string;
  usuario: string;
  fecha: string;
}

/**
 * Existencias y antecedentes (MOCK: no hay API real de stock, A29). RULE-002.
 * La existencia = semilla + movimientos simulados registrados por el prototipo.
 */
@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly _movs = signal<MovimientoInventario[]>(leerJson<MovimientoInventario[]>(CLAVE, []));
  readonly movimientos = this._movs.asReadonly();

  private readonly todo = computed<StockBodega[]>(() =>
    STOCK.map((s) => ({
      ...s,
      existencia: s.existencia + this._movs().filter((m) => m.productoId === s.productoId && m.bodegaId === s.bodegaId).reduce((a, m) => a + m.delta, 0)
    }))
  );

  stock(productoId: number, sedeId?: SedeId): StockBodega[] {
    return this.todo().filter((s) => s.productoId === productoId && (!sedeId || s.sedeId === sedeId));
  }

  /** Existencia local: suma de todas las bodegas de la sede, sin la Bodega Consignación. */
  existenciaTotal(productoId: number, sedeId?: SedeId): number {
    return this.stock(productoId, sedeId).filter((s) => !s.consignacion).reduce((a, s) => a + s.existencia, 0);
  }

  /** Existencias en Bodega Consignación (no cuentan como existencia local). */
  existenciaConsignacion(productoId: number, sedeId?: SedeId): number {
    return this.stock(productoId, sedeId).filter((s) => s.consignacion).reduce((a, s) => a + s.existencia, 0);
  }

  antecedentes(productoId: number): AntecedenteCompra[] {
    return ANTECEDENTES.filter((a) => a.productoId === productoId);
  }

  registrarMovimiento(m: Omit<MovimientoInventario, 'id' | 'fecha'>): MovimientoInventario {
    const nuevo: MovimientoInventario = { ...m, id: crypto.randomUUID(), fecha: new Date().toISOString() };
    this._movs.update((l) => [...l, nuevo]);
    escribirJson(CLAVE, this._movs());
    return nuevo;
  }

  restablecer(): void {
    this._movs.set([]);
    borrarClave(CLAVE);
  }
}
