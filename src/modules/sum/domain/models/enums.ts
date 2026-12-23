/** Enums del dominio (A16 state-machine, A19 data-dictionary, A14 actores). */

/**
 * Etapas internas del requerimiento: pasos dentro de los siete estados oficiales (D-014, ver `flujo-compras.ts`).
 * El estado vigente es siempre uno de los cinco; la etapa solo indica el paso en curso (p. ej. comparativo, OC emitida).
 */
export const ETAPAS = [
  'BORRADOR',
  'ENVIADO',
  'PENDIENTE_APROBACION',
  'DEVUELTO',
  'RECHAZADO',
  'APROBADO',
  'VERIFICADO',
  'ATENDIDO',
  'EN_COTIZACION',
  'EN_COMPARATIVO',
  'ADJUDICADO',
  'EN_CATALOGACION',
  'EN_ORDEN_COMPRA',
  'OC_EMITIDA',
  'OC_ENVIADA',
  'ERROR_ENVIO',
  'RECEPCION_PARCIAL',
  'CERRADO'
] as const;
export type Etapa = (typeof ETAPAS)[number];

/** Etapas finales: la solicitud queda Recibida (la cancelación es una marca, no una etapa). */
export const ETAPAS_TERMINALES: readonly Etapa[] = ['ATENDIDO', 'CERRADO', 'RECHAZADO'];

/** Actores (A14). */
export const ACTORES = [
  'ACT-01',
  'ACT-02',
  'ACT-04',
  'ACT-05',
  'ACT-08',
  'ACT-11',
  'ACT-12',
  'ACT-13',
  'ACT-15',
  'ACT-16',
  'ACT-17',
  'ACT-18',
  'ACT-19'
] as const;
export type ActorId = (typeof ACTORES)[number];
/** Lado de Compras que opera la cotización y la OC: el Auxiliar de Compras (WI-030; el Jefe de Compras asigna). */
export const ACTORES_COMPRAS: readonly ActorId[] = ['ACT-05'];

export const ACTOR_NOMBRE: Record<ActorId, string> = {
  'ACT-01': 'Servicio solicitante',
  'ACT-02': 'Bodega/Almacén',
  'ACT-04': 'Gerencia',
  'ACT-05': 'Auxiliar de Compras',
  'ACT-08': 'Sistema',
  'ACT-11': 'Coord. Planeación e Insumos Médicos',
  'ACT-12': 'Especialista',
  'ACT-13': 'Jefe del Servicio',
  'ACT-15': 'Jefe de Compras',
  'ACT-16': 'Tablas Básicas',
  'ACT-17': 'Auxiliar Jr. Nómina',
  'ACT-18': 'Prof. Nómina',
  'ACT-19': 'Jefe de Nómina'
};

export type SedeId = 'HIC' | 'ICV' | 'IMAP' | 'COM';
export type OrigenRequerimiento = 'NECESIDAD' | 'ALERTA_ROTACION';

/** «Solicitud por:» del formato R-DCS 101-01. */
export const SOLICITUD_POR = [{ id: 'NUEVO', nombre: 'Nuevo' }, { id: 'BAJA', nombre: 'Baja' }] as const;
export type SolicitudPor = (typeof SOLICITUD_POR)[number]['id'];

/** Forma de facturación de cada insumo solicitado (obligatoria). */
export const FORMAS_FACTURACION = [{ id: 'VENTA_PACIENTE', nombre: 'Venta a paciente' }, { id: 'CONSUMO', nombre: 'Consumo' }] as const;
export type FormaFacturacion = (typeof FORMAS_FACTURACION)[number]['id'];

/** Tipo de producto de la solicitud (combobox de Crear solicitud) y su código en el catálogo (`tipoProducto`). */
export const TIPOS_PRODUCTO = [
  { id: 'INSUMO', nombre: 'Insumo', codigo: 3 },
  { id: 'MEDICAMENTO', nombre: 'Medicamento', codigo: 1 },
  { id: 'BIEN_DEVOLUTIVO', nombre: 'Activo Fijo-Bien Devolutivo', codigo: 4 },
  { id: 'REACTIVO', nombre: 'Reactivo', codigo: 5 }
] as const;
export type TipoProductoSolicitud = (typeof TIPOS_PRODUCTO)[number]['id'];
export const codigoTipoProducto = (t: TipoProductoSolicitud | undefined | null): number => TIPOS_PRODUCTO.find((x) => x.id === (t ?? 'INSUMO'))!.codigo;
/** Nivel de prioridad para ordenar bandejas (de mayor a menor urgencia). */
export const NIVELES_PRIORIDAD = [
  { id: 'CRITICO', nombre: 'Crítico' },
  { id: 'ALTO', nombre: 'Alto' },
  { id: 'MEDIO', nombre: 'Medio' },
  { id: 'BAJO', nombre: 'Bajo' }
] as const;
export type NivelPrioridad = (typeof NIVELES_PRIORIDAD)[number]['id'];
export const ordenNivelPrioridad = (n: NivelPrioridad): number => NIVELES_PRIORIDAD.findIndex((x) => x.id === n);
/** Valores PROPUESTO (A19; pendientes de validar). */
export type ImpactoClinico = 'ALTO' | 'MEDIO' | 'BAJO';
export type ModalidadConsumo = 'CONSTANTE' | 'PUNTUAL';
export type TipoAprobacion = 'REQUERIMIENTO';
export type DecisionAprobacion = 'APROBADO' | 'RECHAZADO' | 'DEVUELTO';
