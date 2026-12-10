import { DatosOcIndependiente, LineaOcIndependiente, OrdenCompra, lineasDeOc } from '../models/orden-compra.model';
import { pesos } from '../../../shared/utils/formato';

export type EstadoEnvioOc = 'Enviada' | 'Enviando…' | 'Error de envío';

/** Fila en blanco del formulario de la OC sin solicitud. */
export const lineaOcVacia = (): LineaOcIndependiente => ({ productoId: null, cantidad: null, valorUnitario: null });

/** Formulario de la OC sin solicitud: IVA 19 % como las ofertas por defecto y una fila de insumo en blanco. */
export const formularioOcVacio = (): DatosOcIndependiente => ({ proveedorId: null, ivaPct: 19, lineas: [lineaOcVacia()] });

/** Total de una fila con IVA incluido. */
export const totalLineaOc = (l: LineaOcIndependiente, ivaPct: number): number =>
  (l.cantidad ?? 0) * (l.valorUnitario ?? 0) * (1 + ivaPct / 100);

/** Total redondeado del formulario con IVA incluido. */
export const totalFormularioOc = (d: DatosOcIndependiente): number =>
  Math.round(d.lineas.reduce((acumulado, l) => acumulado + totalLineaOc(l, d.ivaPct), 0));

/** Edita una fila; al elegir el producto de la última se agrega una fila en blanco (como el grid de Crear solicitud). */
export function conLineaEditada(d: DatosOcIndependiente, indice: number, parcial: Partial<LineaOcIndependiente>): DatosOcIndependiente {
  const lineas = d.lineas.map((l, k) => (k === indice ? { ...l, ...parcial } : l));
  if (lineas[lineas.length - 1].productoId != null) lineas.push(lineaOcVacia());
  return { ...d, lineas };
}

/** «Activo en las 3 sedes» / «Activo en 2 de 3 sedes». */
export const textoSedesActivas = (activas: number, total: number): string =>
  activas === total ? `Activo en las ${activas} sedes` : `Activo en ${activas} de ${total} sedes`;

/** Misma lectura en el detalle y en la lista: sin registro de envío una OC de demo cuenta como enviada. */
export function estadoEnvioOc(oc: Pick<OrdenCompra, 'requerimientoId'>, envio: { estado: string } | undefined): EstadoEnvioOc {
  if (envio?.estado === 'ERROR') return 'Error de envío';
  return envio || oc.requerimientoId?.startsWith('demo-') ? 'Enviada' : 'Enviando…';
}

export interface LineaVistaOc { codigo: string; insumo: string; cantidad: number; unitario: string; total: string }

/** Líneas de la OC con su valor con IVA; el descuento de la oferta se reparte para que sumen el total de la OC. */
export function lineasVistaOc(oc: OrdenCompra, codigoProducto: (productoId: number) => string): LineaVistaOc[] {
  const lineas = lineasDeOc(oc);
  const iva = 1 + oc.ivaPct / 100;
  const bruto = lineas.reduce((a, l) => a + l.valorUnitario * l.cantidad * iva, 0);
  const factor = bruto > 0 ? oc.valorTotal / bruto : 1;
  return lineas.map((l) => ({
    codigo: codigoProducto(l.productoId), insumo: l.insumo, cantidad: l.cantidad,
    unitario: pesos(bruto > 0 ? l.valorUnitario * iva * factor : oc.valorTotal / oc.cantidad),
    total: pesos(bruto > 0 ? l.valorUnitario * l.cantidad * iva * factor : oc.valorTotal)
  }));
}
