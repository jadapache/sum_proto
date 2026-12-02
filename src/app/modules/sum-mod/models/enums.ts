/** Enums del dominio (A16 state-machine, A19 data-dictionary, A14 actores). */

export const ESTADOS_REQUERIMIENTO = [
  'BORRADOR',
  'ENVIADO',
  'EN_DESPACHO',
  'ATENDIDO',
  'PENDIENTE_APROBACION',
  'APROBADO',
  'RECHAZADO',
  'EN_COTIZACION',
  'EN_VALIDACION_TECNICA',
  'EN_COMPARATIVO',
  'PENDIENTE_APROB_SOBRECOSTO',
  'ADJUDICADO',
  'EN_CATALOGACION',
  'EN_ORDEN_COMPRA',
  'OC_EMITIDA',
  'OC_ENVIADA',
  'ERROR_ENVIO',
  'RECEPCION_PARCIAL',
  'CERRADO',
  'CANCELADO'
] as const;
export type EstadoRequerimiento = (typeof ESTADOS_REQUERIMIENTO)[number];

/** Estados terminales (A16: STATE-004, 007, 019, 020). */
export const ESTADOS_TERMINALES: readonly EstadoRequerimiento[] = [
  'ATENDIDO',
  'RECHAZADO',
  'CERRADO',
  'CANCELADO'
];

/** Actores (A14). */
export const ACTORES = [
  'ACT-01',
  'ACT-02',
  'ACT-04',
  'ACT-05',
  'ACT-08',
  'ACT-09',
  'ACT-10',
  'ACT-11',
  'ACT-12'
] as const;
export type ActorId = (typeof ACTORES)[number];
/** Lado de Compras que opera la cotización: Auxiliar y Profesional Junior (D-011). */
export const ACTORES_COMPRAS: readonly ActorId[] = ['ACT-05', 'ACT-10'];

export const ACTOR_NOMBRE: Record<ActorId, string> = {
  'ACT-01': 'Servicio solicitante',
  'ACT-02': 'Bodega/Almacén',
  'ACT-04': 'Gerencia',
  'ACT-05': 'Auxiliar de Compras',
  'ACT-08': 'Sistema',
  'ACT-09': 'Dirección / Presidencia / Costos y Presupuesto',
  'ACT-10': 'Profesional Junior de Compras',
  'ACT-11': 'Coord. Planeación e Insumos Médicos',
  'ACT-12': 'Especialista'
};

export type SedeId = 'HIC' | 'ICV' | 'IMAP' | 'COM';
export type OrigenRequerimiento = 'NECESIDAD' | 'ALERTA_ROTACION';
/** Valores PROPUESTO (A19; pendientes de validar). */
export type ImpactoClinico = 'ALTO' | 'MEDIO' | 'BAJO';
export type ModalidadConsumo = 'CONSTANTE' | 'PUNTUAL';
export type TipoAprobacion = 'REQUERIMIENTO' | 'SOBRECOSTO';
export type DecisionAprobacion = 'APROBADO' | 'RECHAZADO' | 'DEVUELTO';
