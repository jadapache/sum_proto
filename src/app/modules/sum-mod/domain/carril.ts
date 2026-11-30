import { EstadoRequerimiento } from '../models/enums';

/** Carriles de la barra de progreso del expediente (UI-L-13). */
export const CARRILES = ['Requerimiento', 'Cotización', 'Códigos', 'Orden de compra', 'Recepción'] as const;
export type Carril = (typeof CARRILES)[number];

const POR_ESTADO: Record<EstadoRequerimiento, Carril> = {
  BORRADOR: 'Requerimiento', ENVIADO: 'Requerimiento', EN_DESPACHO: 'Requerimiento', ATENDIDO: 'Requerimiento',
  PENDIENTE_APROBACION: 'Requerimiento', APROBADO: 'Requerimiento', RECHAZADO: 'Requerimiento', CANCELADO: 'Requerimiento',
  EN_COTIZACION: 'Cotización', EN_VALIDACION_TECNICA: 'Cotización', EN_COMPARATIVO: 'Cotización',
  PENDIENTE_APROB_SOBRECOSTO: 'Cotización', ADJUDICADO: 'Cotización',
  EN_CATALOGACION: 'Códigos',
  EN_ORDEN_COMPRA: 'Orden de compra', OC_EMITIDA: 'Orden de compra', OC_ENVIADA: 'Orden de compra', ERROR_ENVIO: 'Orden de compra',
  RECEPCION_PARCIAL: 'Recepción', CERRADO: 'Recepción'
};

export function carrilDe(estado: EstadoRequerimiento): Carril {
  return POR_ESTADO[estado];
}

/** Estado de cada carril respecto al estado actual: completado, actual o pendiente. */
export function progresoCarriles(estado: EstadoRequerimiento): { carril: Carril; estado: 'hecho' | 'actual' | 'pendiente' }[] {
  const idx = CARRILES.indexOf(carrilDe(estado));
  const cerrado = estado === 'CERRADO';
  return CARRILES.map((carril, i) => ({
    carril,
    estado: cerrado || i < idx ? 'hecho' : i === idx ? 'actual' : 'pendiente'
  }));
}
