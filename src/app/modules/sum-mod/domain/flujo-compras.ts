import { ActorId } from '../models/enums';

/**
 * Flujo de negocio vigente (D-014, RM-013): siete estados que ve el usuario, sin devolución ni rechazo.
 * El avance fino lo gobierna la etapa interna (`EtapasRequerimiento`); cada etapa pertenece a un estado
 * (ver `estadoDeEtapa`). La cancelación no es un estado: es una marca de cierre (`MarcaCancelacion`) que
 * conserva el último estado y solo puede aplicar el Servicio solicitante.
 */

export const ESTADOS_FLUJO = ['SOLICITADO', 'APROBADO', 'VERIFICADO', 'COTIZADO', 'PRODUCTO_CREADO', 'ORDEN_COMPRA', 'RECIBIDO'] as const;
export type EstadoFlujo = (typeof ESTADOS_FLUJO)[number];

export const ESTADO_FLUJO_ETIQUETA: Record<EstadoFlujo, string> = {
  SOLICITADO: 'Solicitado',
  APROBADO: 'Aprobado',
  VERIFICADO: 'Verificado',
  COTIZADO: 'Cotizado',
  PRODUCTO_CREADO: 'Producto Creado',
  ORDEN_COMPRA: 'Orden de Compra',
  RECIBIDO: 'Recibido'
};

/** Único estado terminal del flujo. Una solicitud cancelada también queda cerrada (ver `estaCerrada`). */
export const ESTADO_FLUJO_FINAL: EstadoFlujo = 'RECIBIDO';

/** Marca de cierre por cancelación: no cambia el estado; guarda quién, cuándo y por qué. */
export interface MarcaCancelacion {
  fecha: string;
  motivo: string;
  actor: ActorId;
  usuario: string;
}

/** ¿La solicitud ya no admite eventos? (recibida o cancelada) */
export function estaCerrada(estado: EstadoFlujo, cancelada: boolean): boolean {
  return cancelada || estado === ESTADO_FLUJO_FINAL;
}
