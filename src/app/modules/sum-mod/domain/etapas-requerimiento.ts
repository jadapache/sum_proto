import { ActorId, Etapa } from '../models/enums';

/**
 * Etapas del requerimiento (A17 TR-01..26 adaptadas a D-011): pasos internos dentro de los siete estados
 * oficiales de `flujo-compras.ts`. La cancelación no es una etapa: conserva la etapa y marca el cierre.
 * Lógica pura: no persiste ni tiene efectos; los servicios aplican el resultado y registran
 * el evento de trazabilidad (RULE-023) y el documento de expediente (RULE-027).
 */

export type EventoRequerimiento =
  | 'enviar'
  | 'cancelar'
  | 'stockEvaluado'
  | 'aprobar'
  | 'asignarTipoCompra'
  | 'verificar'
  | 'confirmarExistencia'
  | 'confirmarHomologo'
  | 'enviarRFQ'
  | 'cerrarRecepcionOfertas'
  | 'otorgarAval'
  | 'adjudicar'
  | 'solicitarSobrecosto'
  | 'aprobarSobrecosto'
  | 'rechazarSobrecosto'
  | 'continuar'
  | 'completarCatalogacion'
  | 'emitirOC'
  | 'envioExitoso'
  | 'envioFallido'
  | 'reenviar'
  | 'recibir';

/** Datos que cada guarda necesita. Todos opcionales: la guarda valida lo que requiere. */
export interface ContextoTransicion {
  // TR-01 (RULE-001, RULE-024)
  datosCompletos?: boolean;
  // TR-03/04
  existencia?: number;
  cantidadSolicitada?: number;
  // TR-06/07: niveles activos configurados (RULE-029), p. ej. [1, 2]
  nivelActual?: number;
  nivelesActivos?: readonly number[];
  // TR-02b/17: motivo/observación obligatorios
  motivo?: string;
  // TR-10b/10c (Aprobado, D-011): validado por Compras y Coord. de Planeación, confirmado por el servicio
  existenciaValidada?: boolean;
  homologoValidado?: boolean;
  servicioConfirmo?: boolean;
  // TR-10a
  tipoCompraId?: number | null;
  // TR-10 (RULE-005, RULE-006, RULE-030)
  rfqValida?: boolean;
  /** `verificar` (WI-021): validación de Compras y de la Coord. de Planeación e Insumos Médicos. */
  verificadoCompras?: boolean;
  verificadoCoordinacion?: boolean;
  // TR-11/12
  cantidadOfertas?: number;
  esInsumoNuevo?: boolean;
  // TR-13 (RULE-008)
  documentosSanitariosCompletos?: boolean;
  // TR-14/15
  seleccionEsMenorValor?: boolean;
  justificacion?: string;
  // TR-18/19
  tieneCodigoActivo?: boolean;
  // TR-20 (RULE-013..015)
  catalogacionCompleta?: boolean;
  // TR-21 (RULE-016, 019, 020)
  ocValida?: boolean;
  // TR-23
  intentos?: number;
  maxIntentos?: number;
  // TR-25/26
  acumuladoRecibido?: number;
  cantidadOC?: number;
}

export type CodigoErrorTransicion =
  | 'TRANSICION_NO_PERMITIDA'
  | 'CONDICION_NO_CUMPLIDA'
  | 'MOTIVO_OBLIGATORIO';

export class TransicionError extends Error {
  constructor(
    readonly code: CodigoErrorTransicion,
    message: string,
    readonly estado: Etapa,
    readonly evento: EventoRequerimiento
  ) {
    super(message);
    this.name = 'TransicionError';
  }
}

export interface ResultadoTransicion {
  transicionId: string;
  origen: Etapa;
  destino: Etapa;
  evento: EventoRequerimiento;
  /** Actor que ejecuta la transición (A17). */
  actor: readonly ActorId[];
  /** Nivel de firma vigente tras la transición (solo aprobación). */
  nivelAprobacion?: number | null;
  /** `cancelar`: la etapa no cambia; la solicitud queda cerrada con la marca de cancelación. */
  cancelacion?: boolean;
}

interface DefTransicion {
  id: string;
  origen: readonly Etapa[];
  evento: EventoRequerimiento;
  /** Devuelve el destino o un error de guarda. Permite varias definiciones por (origen, evento). */
  condicion: (ctx: ContextoTransicion) => boolean;
  /** Si la condición falla con este código, se reporta en lugar de CONDICION_NO_CUMPLIDA. */
  errorSiFalla?: CodigoErrorTransicion;
  /** `null`: conserva la etapa (cancelación). */
  destino: Etapa | null;
  actor: readonly ActorId[];
}

const conTexto = (s?: string): boolean => !!s && s.trim().length > 0;
const SIEMPRE = (): boolean => true;

const NIVELES_POR_DEFECTO: readonly number[] = [1, 2, 3, 4];

function siguienteNivel(ctx: ContextoTransicion): number | null {
  const niveles = [...(ctx.nivelesActivos ?? NIVELES_POR_DEFECTO)].sort((a, b) => a - b);
  const actual = ctx.nivelActual ?? niveles[0];
  return niveles.find((n) => n > actual) ?? null;
}

/** Tabla A17. Las transiciones con el mismo (origen, evento) se excluyen mutuamente por condición. */
const TRANSICIONES: readonly DefTransicion[] = [
  { id: 'TR-01', origen: ['BORRADOR'], evento: 'enviar', condicion: (c) => c.datosCompletos === true, destino: 'ENVIADO', actor: ['ACT-01'] },
  // D-011: solo el Servicio cancela (marca de cierre) antes de emitir la OC; fuera de Borrador exige motivo. Nunca se rechaza ni se devuelve.
  { id: 'TR-02', origen: ['BORRADOR'], evento: 'cancelar', condicion: SIEMPRE, destino: null, actor: ['ACT-01'] },
  { id: 'TR-02b', origen: ['PENDIENTE_APROBACION', 'APROBADO', 'VERIFICADO', 'EN_COTIZACION', 'EN_VALIDACION_TECNICA', 'EN_COMPARATIVO', 'PENDIENTE_APROB_SOBRECOSTO', 'ADJUDICADO', 'EN_CATALOGACION', 'EN_ORDEN_COMPRA'], evento: 'cancelar', condicion: (c) => conTexto(c.motivo), errorSiFalla: 'MOTIVO_OBLIGATORIO', destino: null, actor: ['ACT-01'] },
  {
    id: 'TR-04', origen: ['ENVIADO'], evento: 'stockEvaluado',
    condicion: SIEMPRE, // D-011: el stock ya no desvía a Despacho; Compras valida existencias en Aprobado.
    destino: 'PENDIENTE_APROBACION', actor: ['ACT-08']
  },
  {
    id: 'TR-06', origen: ['PENDIENTE_APROBACION'], evento: 'aprobar',
    condicion: (c) => siguienteNivel(c) !== null,
    destino: 'PENDIENTE_APROBACION', actor: ['ACT-12', 'ACT-13', 'ACT-04']
  },
  {
    id: 'TR-07', origen: ['PENDIENTE_APROBACION'], evento: 'aprobar',
    condicion: (c) => siguienteNivel(c) === null,
    destino: 'APROBADO', actor: ['ACT-14']
  },
  { id: 'TR-10a', origen: ['APROBADO'], evento: 'asignarTipoCompra', condicion: (c) => c.tipoCompraId != null, destino: 'APROBADO', actor: ['ACT-05', 'ACT-10'] },
  // Aprobado: existencias confirmadas → atendida; homólogo confirmado → orden de compra.
  { id: 'TR-10b', origen: ['APROBADO'], evento: 'confirmarExistencia', condicion: (c) => c.existenciaValidada === true && c.servicioConfirmo === true, destino: 'ATENDIDO', actor: ['ACT-05', 'ACT-10', 'ACT-11'] },
  { id: 'TR-10c', origen: ['APROBADO'], evento: 'confirmarHomologo', condicion: (c) => c.homologoValidado === true && c.servicioConfirmo === true, destino: 'EN_ORDEN_COMPRA', actor: ['ACT-05', 'ACT-10', 'ACT-11'] },
  // WI-021: Verificado = Compras y Coordinación validaron (con tipo de compra asignado); solo entonces se cotiza.
  { id: 'TR-10d', origen: ['APROBADO'], evento: 'verificar', condicion: (c) => c.verificadoCompras === true && c.verificadoCoordinacion === true && c.tipoCompraId != null, destino: 'VERIFICADO', actor: ['ACT-05', 'ACT-10', 'ACT-11'] },
  { id: 'TR-10', origen: ['VERIFICADO'], evento: 'enviarRFQ', condicion: (c) => c.rfqValida === true && c.tipoCompraId != null, destino: 'EN_COTIZACION', actor: ['ACT-05', 'ACT-10'] },
  {
    id: 'TR-11', origen: ['EN_COTIZACION'], evento: 'cerrarRecepcionOfertas',
    condicion: (c) => (c.cantidadOfertas ?? 0) >= 1 && c.esInsumoNuevo === true,
    destino: 'EN_VALIDACION_TECNICA', actor: ['ACT-05', 'ACT-10']
  },
  {
    id: 'TR-12', origen: ['EN_COTIZACION'], evento: 'cerrarRecepcionOfertas',
    condicion: (c) => (c.cantidadOfertas ?? 0) >= 1 && c.esInsumoNuevo === false,
    destino: 'EN_COMPARATIVO', actor: ['ACT-05', 'ACT-10']
  },
  { id: 'TR-13', origen: ['EN_VALIDACION_TECNICA'], evento: 'otorgarAval', condicion: (c) => c.documentosSanitariosCompletos === true, destino: 'EN_COMPARATIVO', actor: ['ACT-01'] },
  { id: 'TR-14', origen: ['EN_COMPARATIVO'], evento: 'adjudicar', condicion: (c) => c.seleccionEsMenorValor === true, destino: 'ADJUDICADO', actor: ['ACT-05', 'ACT-10'] },
  {
    id: 'TR-15', origen: ['EN_COMPARATIVO'], evento: 'solicitarSobrecosto',
    condicion: (c) => c.seleccionEsMenorValor === false && conTexto(c.justificacion),
    destino: 'PENDIENTE_APROB_SOBRECOSTO', actor: ['ACT-05', 'ACT-10']
  },
  { id: 'TR-16', origen: ['PENDIENTE_APROB_SOBRECOSTO'], evento: 'aprobarSobrecosto', condicion: SIEMPRE, destino: 'ADJUDICADO', actor: ['ACT-04'] },
  { id: 'TR-17', origen: ['PENDIENTE_APROB_SOBRECOSTO'], evento: 'rechazarSobrecosto', condicion: (c) => conTexto(c.motivo), errorSiFalla: 'MOTIVO_OBLIGATORIO', destino: 'EN_COMPARATIVO', actor: ['ACT-04'] },
  { id: 'TR-18', origen: ['ADJUDICADO'], evento: 'continuar', condicion: (c) => c.tieneCodigoActivo === false, destino: 'EN_CATALOGACION', actor: ['ACT-08'] },
  { id: 'TR-19', origen: ['ADJUDICADO'], evento: 'continuar', condicion: (c) => c.tieneCodigoActivo === true, destino: 'EN_ORDEN_COMPRA', actor: ['ACT-08'] },
  { id: 'TR-20', origen: ['EN_CATALOGACION'], evento: 'completarCatalogacion', condicion: (c) => c.catalogacionCompleta === true, destino: 'EN_ORDEN_COMPRA', actor: ['ACT-05', 'ACT-10'] },
  { id: 'TR-21', origen: ['EN_ORDEN_COMPRA'], evento: 'emitirOC', condicion: (c) => c.ocValida === true, destino: 'OC_EMITIDA', actor: ['ACT-05', 'ACT-10'] },
  { id: 'TR-22', origen: ['OC_EMITIDA'], evento: 'envioExitoso', condicion: SIEMPRE, destino: 'OC_ENVIADA', actor: ['ACT-08'] },
  {
    id: 'TR-23', origen: ['OC_EMITIDA'], evento: 'envioFallido',
    condicion: (c) => c.intentos !== undefined && c.maxIntentos !== undefined && c.intentos >= c.maxIntentos,
    destino: 'ERROR_ENVIO', actor: ['ACT-08']
  },
  { id: 'TR-24', origen: ['ERROR_ENVIO'], evento: 'reenviar', condicion: SIEMPRE, destino: 'OC_EMITIDA', actor: ['ACT-05'] },
  {
    id: 'TR-25', origen: ['OC_ENVIADA', 'RECEPCION_PARCIAL'], evento: 'recibir',
    condicion: (c) => c.acumuladoRecibido !== undefined && c.cantidadOC !== undefined && c.acumuladoRecibido < c.cantidadOC,
    destino: 'RECEPCION_PARCIAL', actor: ['ACT-02']
  },
  {
    id: 'TR-26', origen: ['OC_ENVIADA', 'RECEPCION_PARCIAL'], evento: 'recibir',
    condicion: (c) => c.acumuladoRecibido !== undefined && c.cantidadOC !== undefined && c.acumuladoRecibido === c.cantidadOC,
    destino: 'CERRADO', actor: ['ACT-02']
  }
];

export class EtapasRequerimiento {
  /** Transiciones definidas (para pruebas y documentación). */
  static readonly transiciones = TRANSICIONES;

  /** Eventos que, desde un estado, tienen al menos una transición definida. */
  static eventosDisponibles(estado: Etapa): EventoRequerimiento[] {
    return [...new Set(TRANSICIONES.filter((t) => t.origen.includes(estado)).map((t) => t.evento))];
  }

  /** Aplica el evento. Lanza TransicionError si no está permitido o no se cumple la condición. */
  static transicionar(
    estado: Etapa,
    evento: EventoRequerimiento,
    ctx: ContextoTransicion = {}
  ): ResultadoTransicion {
    const candidatas = TRANSICIONES.filter((t) => t.origen.includes(estado) && t.evento === evento);
    if (candidatas.length === 0) {
      throw new TransicionError(
        'TRANSICION_NO_PERMITIDA',
        `El evento '${evento}' no está permitido en el estado ${estado}.`,
        estado,
        evento
      );
    }

    const aplicable = candidatas.find((t) => t.condicion(ctx));
    if (!aplicable) {
      const code = candidatas.find((t) => t.errorSiFalla)?.errorSiFalla ?? 'CONDICION_NO_CUMPLIDA';
      throw new TransicionError(
        code,
        code === 'MOTIVO_OBLIGATORIO'
          ? `El evento '${evento}' exige motivo/observación.`
          : `No se cumple la condición para '${evento}' en ${estado} (${candidatas.map((t) => t.id).join('/')}).`,
        estado,
        evento
      );
    }

    const resultado: ResultadoTransicion = {
      transicionId: aplicable.id,
      origen: estado,
      destino: aplicable.destino ?? estado,
      evento,
      actor: aplicable.actor
    };

    if (aplicable.destino === null) resultado.cancelacion = true;
    if (aplicable.id === 'TR-04') {
      resultado.nivelAprobacion = (ctx.nivelesActivos ?? NIVELES_POR_DEFECTO)[0];
    } else if (aplicable.id === 'TR-06') {
      resultado.nivelAprobacion = siguienteNivel(ctx);
    } else if (aplicable.id === 'TR-07') {
      resultado.nivelAprobacion = null;
    }
    return resultado;
  }

  /** Actor pendiente a mostrar en el expediente (RULE-028, columna Actor de A16). */
  static actorPendiente(estado: Etapa, nivelAprobacion?: number | null): readonly ActorId[] {
    switch (estado) {
      case 'BORRADOR': return ['ACT-01'];
      case 'ENVIADO': return ['ACT-08'];
      case 'PENDIENTE_APROBACION':
        // D-014: 1 Especialista, 2 Jefe del Servicio, 3 Gerencia, 4 Analista Junior de Calidad.
        if (nivelAprobacion === 2) return ['ACT-13'];
        if (nivelAprobacion === 3) return ['ACT-04'];
        if (nivelAprobacion === 4) return ['ACT-14'];
        return ['ACT-12'];
      case 'APROBADO': return ['ACT-05', 'ACT-10', 'ACT-11'];
      case 'VERIFICADO': return ['ACT-05', 'ACT-10'];
      case 'EN_COTIZACION': return ['ACT-05', 'ACT-10'];
      case 'EN_VALIDACION_TECNICA': return ['ACT-05', 'ACT-10', 'ACT-01'];
      case 'EN_COMPARATIVO': return ['ACT-05', 'ACT-10', 'ACT-11', 'ACT-12'];
      case 'PENDIENTE_APROB_SOBRECOSTO': return ['ACT-04'];
      case 'ADJUDICADO': return ['ACT-05', 'ACT-10'];
      case 'EN_CATALOGACION': return ['ACT-05', 'ACT-10'];
      case 'EN_ORDEN_COMPRA': return ['ACT-05', 'ACT-10'];
      case 'OC_EMITIDA': return ['ACT-08'];
      case 'OC_ENVIADA': return ['ACT-02'];
      case 'ERROR_ENVIO': return ['ACT-05'];
      case 'RECEPCION_PARCIAL': return ['ACT-02'];
      default: return []; // terminales: ATENDIDO, CERRADO
    }
  }
}
