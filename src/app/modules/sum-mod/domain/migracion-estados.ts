import { Etapa } from '../models/enums';
import { ESTADO_FLUJO_ETIQUETA, EstadoFlujo } from './flujo-compras';

/**
 * Estados del modelo anterior (A16, 20 estados). Solo existen como entrada de la migración de datos
 * guardados antes de D-011 (demo e IndexedDB); el sistema ya no los usa.
 */
export type EstadoAnterior =
  | 'BORRADOR' | 'ENVIADO' | 'EN_DESPACHO' | 'ATENDIDO' | 'PENDIENTE_APROBACION' | 'APROBADO' | 'RECHAZADO'
  | 'EN_COTIZACION' | 'EN_VALIDACION_TECNICA' | 'EN_COMPARATIVO' | 'PENDIENTE_APROB_SOBRECOSTO' | 'ADJUDICADO'
  | 'EN_CATALOGACION' | 'EN_ORDEN_COMPRA' | 'OC_EMITIDA' | 'OC_ENVIADA' | 'ERROR_ENVIO' | 'RECEPCION_PARCIAL'
  | 'CERRADO' | 'CANCELADO';

/** Etapa interna vigente equivalente a cada estado anterior. */
const ETAPA_NUEVA: Record<EstadoAnterior, Etapa> = {
  BORRADOR: 'BORRADOR',
  ENVIADO: 'PENDIENTE_APROBACION',
  PENDIENTE_APROBACION: 'PENDIENTE_APROBACION',
  APROBADO: 'APROBADO',
  EN_DESPACHO: 'APROBADO',
  ATENDIDO: 'ATENDIDO',
  EN_COTIZACION: 'EN_COTIZACION',
  EN_VALIDACION_TECNICA: 'EN_VALIDACION_TECNICA',
  EN_COMPARATIVO: 'EN_COMPARATIVO',
  PENDIENTE_APROB_SOBRECOSTO: 'PENDIENTE_APROB_SOBRECOSTO',
  ADJUDICADO: 'ADJUDICADO',
  EN_CATALOGACION: 'EN_CATALOGACION',
  EN_ORDEN_COMPRA: 'EN_ORDEN_COMPRA',
  OC_EMITIDA: 'OC_EMITIDA',
  OC_ENVIADA: 'OC_ENVIADA',
  ERROR_ENVIO: 'ERROR_ENVIO',
  RECEPCION_PARCIAL: 'RECEPCION_PARCIAL',
  CERRADO: 'CERRADO',
  // Terminales sin equivalente: pasan a ser una marca de cierre sobre la última etapa conocida.
  RECHAZADO: 'PENDIENTE_APROBACION',
  CANCELADO: 'PENDIENTE_APROBACION'
};

/** Estado oficial (uno de los siete) al que pertenece cada etapa. */
const ESTADO_DE_ETAPA: Record<Etapa, EstadoFlujo> = {
  BORRADOR: 'SOLICITADO',
  ENVIADO: 'SOLICITADO',
  PENDIENTE_APROBACION: 'SOLICITADO',
  APROBADO: 'APROBADO',
  VERIFICADO: 'VERIFICADO',
  ATENDIDO: 'RECIBIDO',
  EN_COTIZACION: 'COTIZADO',
  EN_VALIDACION_TECNICA: 'COTIZADO',
  EN_COMPARATIVO: 'COTIZADO',
  PENDIENTE_APROB_SOBRECOSTO: 'COTIZADO',
  ADJUDICADO: 'COTIZADO',
  EN_CATALOGACION: 'PRODUCTO_CREADO',
  EN_ORDEN_COMPRA: 'ORDEN_COMPRA',
  OC_EMITIDA: 'ORDEN_COMPRA',
  OC_ENVIADA: 'ORDEN_COMPRA',
  ERROR_ENVIO: 'ORDEN_COMPRA',
  RECEPCION_PARCIAL: 'ORDEN_COMPRA',
  CERRADO: 'RECIBIDO'
};

const ESTADOS_CANCELADOS: readonly EstadoAnterior[] = ['RECHAZADO', 'CANCELADO'];

/** Estado oficial de una etapa. */
export function estadoDeEtapa(etapa: Etapa): EstadoFlujo {
  return ESTADO_DE_ETAPA[etapa];
}

/** Estado nuevo equivalente a uno anterior (sin considerar cancelación). */
export function estadoFlujoDe(anterior: EstadoAnterior): EstadoFlujo {
  return ESTADO_DE_ETAPA[ETAPA_NUEVA[anterior]];
}

export interface EstadoMigrado {
  estado: EstadoFlujo;
  etapa: Etapa;
  cancelada: boolean;
}

/**
 * Migra un estado del modelo anterior al vigente (D-011). Pura: la usan los datos de demo y la lectura de
 * IndexedDB/localStorage creada con el modelo anterior.
 * @param ultimaEtapa etapa previa a la cancelación (de la trazabilidad); si se omite, una solicitud
 *   cancelada/rechazada queda en Pendiente.
 */
export function migrarEstado(anterior: EstadoAnterior, ultimaEtapa?: Etapa): EstadoMigrado {
  const cancelada = ESTADOS_CANCELADOS.includes(anterior);
  const etapa = cancelada && ultimaEtapa ? ultimaEtapa : ETAPA_NUEVA[anterior];
  return { estado: ESTADO_DE_ETAPA[etapa], etapa, cancelada };
}

/** Etiqueta del estado oficial para mostrar en pantalla; una solicitud cancelada se muestra «Cancelada». */
export function etiquetaEstado(estado: EstadoFlujo, cancelada = false): string {
  return cancelada ? 'Cancelada' : ESTADO_FLUJO_ETIQUETA[estado];
}
