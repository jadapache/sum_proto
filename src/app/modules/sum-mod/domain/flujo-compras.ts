import { ActorId } from '../models/enums';

/**
 * Flujo de negocio vigente (WI-030, RM-014): nueve estados que ve el usuario (Pendiente, Devuelto, Rechazado, Aprobado, Atendido sin compra, Verificado, Cotizado, Orden de Compra, Cerrado).
 * El avance fino lo gobierna la etapa interna (`EtapasRequerimiento`); cada etapa pertenece a un estado
 * (ver `estadoDeEtapa`). La cancelación no es un estado: es una marca de cierre (`MarcaCancelacion`) que
 * conserva el último estado y solo puede aplicar el Servicio solicitante.
 */

export const ESTADOS_FLUJO = [
  'PENDIENTE', 'DEVUELTO', 'RECHAZADO', 'APROBADO', 'ATENDIDO_SIN_COMPRA', 'VERIFICADO', 'COTIZADO', 'ORDEN_COMPRA', 'CERRADO'
] as const;
export type EstadoFlujo = (typeof ESTADOS_FLUJO)[number];

export const ESTADO_FLUJO_ETIQUETA: Record<EstadoFlujo, string> = {
  PENDIENTE: 'Pendiente',
  DEVUELTO: 'Devuelto',
  RECHAZADO: 'Rechazado',
  APROBADO: 'Aprobado',
  ATENDIDO_SIN_COMPRA: 'Atendido sin compra',
  VERIFICADO: 'Verificado',
  COTIZADO: 'Cotizado',
  ORDEN_COMPRA: 'Orden de Compra',
  CERRADO: 'Cerrado'
};

/** Estado final del ciclo completo (recepción registrada). */
export const ESTADO_FLUJO_FINAL: EstadoFlujo = 'CERRADO';

/** Estados que ya no admiten eventos. Una solicitud cancelada también queda cerrada (ver `estaCerrada`). */
export const ESTADOS_TERMINALES: readonly EstadoFlujo[] = ['CERRADO', 'ATENDIDO_SIN_COMPRA', 'RECHAZADO'];

/** Marca de cierre por cancelación: no cambia el estado; guarda quién, cuándo y por qué. */
export interface MarcaCancelacion {
  fecha: string;
  motivo: string;
  actor: ActorId;
  usuario: string;
}

/** ¿La solicitud ya no admite eventos? (terminal o cancelada) */
export function estaCerrada(estado: EstadoFlujo, cancelada: boolean): boolean {
  return cancelada || ESTADOS_TERMINALES.includes(estado);
}
