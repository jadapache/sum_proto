import { Requerimiento, RequerimientoItem } from '../models/requerimiento.model';

/** Cantidad total solicitada (suma de las líneas). */
export function cantidadTotal(r: Pick<Requerimiento, 'items'>): number {
  return r.items.reduce((a, i) => a + i.cantidad, 0);
}

/** ¿La solicitud trae varios insumos? */
export function esMultiItem(r: Pick<Requerimiento, 'items'>): boolean {
  return r.items.length > 1;
}

/** Texto corto de una línea: el nombre del producto codificado o la descripción del insumo nuevo. */
export function descripcionLinea(i: RequerimientoItem, nombreProducto: (id: number) => string | undefined): string {
  return i.productoId ? nombreProducto(i.productoId) ?? String(i.productoId) : i.descripcionNuevo ?? '';
}

/** Resumen para listas: el primer insumo y «+N más» cuando hay varios. */
export function resumenItems(r: Pick<Requerimiento, 'items'>, nombreProducto: (id: number) => string | undefined): string {
  const [primero, ...resto] = r.items;
  const base = primero ? descripcionLinea(primero, nombreProducto) : '';
  return resto.length ? `${base} (+${resto.length} más)` : base;
}
