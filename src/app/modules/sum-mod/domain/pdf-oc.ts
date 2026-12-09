import { generarPdfSimple } from './pdf';

export interface DatosPdfOc {
  ocNumero: string;
  fecha: string;
  requerimientoNumero: string;
  proveedor: { nombre: string; nit: string; correo: string };
  insumo: string;
  cantidad: number;
  valorUnitario: number;
  /** Detalle por línea cuando la OC trae varios insumos (WI-024). */
  lineas?: { insumo: string; cantidad: number; valorUnitario: number }[];
  ivaPct: number;
  valorTotal: number;
  modalidadPago: string;
  entrega: { sede: string; direccion: string; horario: string };
  firma: { usuario: string; rol: string; fecha: string };
}

/**
 * PDF de la orden de compra en formato cliente: datos de la OC, proveedor, entrega con horario de
 * recepción de la sede y firma (registro del aprobador). Documento de prototipo, sin valor legal.
 */
export function generarPdfOc(d: DatosPdfOc): Uint8Array {
  return generarPdfSimple(`ORDEN DE COMPRA ${d.ocNumero}`, [
    `Fecha de emision: ${d.fecha}`,
    `Requerimiento: ${d.requerimientoNumero}`,
    '',
    'PROVEEDOR',
    `${d.proveedor.nombre} - NIT ${d.proveedor.nit}`,
    `Correo: ${d.proveedor.correo}`,
    '',
    'DETALLE',
    ...(d.lineas && d.lineas.length > 1
      ? [...d.lineas.map((l, i) => `${i + 1}. ${l.insumo} - Cantidad: ${l.cantidad} - Valor unitario: ${l.valorUnitario}`), `IVA: ${d.ivaPct}%`]
      : [`Insumo: ${d.insumo}`, `Cantidad: ${d.cantidad}`, `Valor unitario: ${d.valorUnitario} (IVA ${d.ivaPct}%)`]),
    `Valor total: ${d.valorTotal}`,
    `Modalidad de pago: ${d.modalidadPago}`,
    '',
    'ENTREGA',
    `Sede: ${d.entrega.sede}`,
    `Direccion: ${d.entrega.direccion}`,
    `Horario de recepcion: ${d.entrega.horario}`,
    '',
    'FIRMA',
    `Firmado por: ${d.firma.usuario} (${d.firma.rol}) - ${d.firma.fecha}`,
    '',
    'Documento de prototipo sin valor legal.'
  ]);
}
