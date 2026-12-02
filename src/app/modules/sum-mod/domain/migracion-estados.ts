import { EstadoRequerimiento } from '../models/enums';
import { ESTADO_FLUJO_ETIQUETA, EstadoFlujo } from './flujo-compras';

/**
 * Migración de los 20 estados anteriores (A16) a los 5 del flujo vigente (D-011).
 * Pura: la usan los datos de demo y la lectura de IndexedDB creada con el modelo anterior.
 */

const ESTADO_NUEVO: Record<EstadoRequerimiento, EstadoFlujo> = {
  BORRADOR: 'PENDIENTE',
  ENVIADO: 'PENDIENTE',
  PENDIENTE_APROBACION: 'PENDIENTE',
  APROBADO: 'EN_REVISION',
  EN_DESPACHO: 'EN_REVISION',
  // Se resolvió con existencias: equivale al camino «existencias confirmadas» (Recibido).
  ATENDIDO: 'RECIBIDO',
  EN_COTIZACION: 'COTIZACION',
  EN_VALIDACION_TECNICA: 'COTIZACION',
  EN_COMPARATIVO: 'COTIZACION',
  PENDIENTE_APROB_SOBRECOSTO: 'COTIZACION',
  ADJUDICADO: 'COTIZACION',
  EN_CATALOGACION: 'COTIZACION',
  EN_ORDEN_COMPRA: 'COTIZACION',
  OC_EMITIDA: 'ENVIADO',
  OC_ENVIADA: 'ENVIADO',
  ERROR_ENVIO: 'ENVIADO',
  RECEPCION_PARCIAL: 'ENVIADO',
  CERRADO: 'RECIBIDO',
  // Terminales sin equivalente: pasan a ser una marca de cierre sobre el último estado.
  RECHAZADO: 'PENDIENTE',
  CANCELADO: 'PENDIENTE'
};

/** Estados anteriores que dejan de ser estado y pasan a ser marca de cancelación (ya no hay rechazo). */
const ESTADOS_CANCELADOS: readonly EstadoRequerimiento[] = ['RECHAZADO', 'CANCELADO'];

export interface EstadoMigrado {
  estado: EstadoFlujo;
  cancelada: boolean;
}

/**
 * @param anterior estado en el modelo anterior
 * @param ultimoEstado último estado previo a la cancelación (de la trazabilidad), ya en el modelo nuevo;
 *   si se omite, una solicitud cancelada/rechazada queda en `PENDIENTE`.
 */
export function migrarEstado(anterior: EstadoRequerimiento, ultimoEstado?: EstadoFlujo): EstadoMigrado {
  const cancelada = ESTADOS_CANCELADOS.includes(anterior);
  return {
    estado: cancelada && ultimoEstado ? ultimoEstado : ESTADO_NUEVO[anterior],
    cancelada
  };
}

/** Estado del modelo nuevo equivalente a uno anterior (sin considerar cancelación). */
export function estadoFlujoDe(anterior: EstadoRequerimiento): EstadoFlujo {
  return ESTADO_NUEVO[anterior];
}

/** Etiqueta del estado del flujo vigente (5 estados) para mostrar en pantalla; cancelada/rechazada se muestra «Cancelada». */
export function etiquetaEstado(anterior: EstadoRequerimiento): string {
  return ESTADOS_CANCELADOS.includes(anterior) ? 'Cancelada' : ESTADO_FLUJO_ETIQUETA[ESTADO_NUEVO[anterior]];
}
