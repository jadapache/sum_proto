import { ActorId } from '../models/enums';

/**
 * Flujo de negocio vigente (D-011, RM-012): cinco estados, sin sub-etapas, sin devolución ni rechazo.
 * Lógica pura: no persiste ni tiene efectos. La cancelación no es un estado: es una marca de cierre
 * (ver `MarcaCancelacion`) que conserva el último estado y solo puede aplicar el Servicio solicitante.
 */

export const ESTADOS_FLUJO = ['PENDIENTE', 'EN_REVISION', 'COTIZACION', 'ENVIADO', 'RECIBIDO'] as const;
export type EstadoFlujo = (typeof ESTADOS_FLUJO)[number];

export const ESTADO_FLUJO_ETIQUETA: Record<EstadoFlujo, string> = {
  PENDIENTE: 'Pendiente',
  EN_REVISION: 'En Revisión',
  COTIZACION: 'Cotización',
  ENVIADO: 'Enviado',
  RECIBIDO: 'Recibido'
};

/** Único estado terminal del flujo. Una solicitud cancelada también queda cerrada (ver `estaCerrada`). */
export const ESTADO_FLUJO_FINAL: EstadoFlujo = 'RECIBIDO';

export type EventoFlujo =
  | 'firmar'
  | 'confirmarExistencia'
  | 'confirmarHomologo'
  | 'iniciarCotizacion'
  | 'enviarOC'
  | 'recibir'
  | 'cancelar';

/** Marca de cierre por cancelación: no cambia el estado; guarda quién, cuándo y por qué. */
export interface MarcaCancelacion {
  fecha: string;
  motivo: string;
  actor: ActorId;
  usuario: string;
}

export interface ContextoFlujo {
  /** Solicitud con marca de cancelación: ningún evento posterior es válido. */
  cancelada?: boolean;
  /** `firmar`: niveles de firma activos (RULE-029) y nivel vigente. */
  nivelesActivos?: readonly number[];
  nivelActual?: number | null;
  /** `confirmarExistencia` / `confirmarHomologo`: validado por Auxiliar y Coord. de Planeación e Insumos Médicos. */
  existenciaValidada?: boolean;
  homologoValidado?: boolean;
  /** Confirmación del servicio solicitante (puede ser por WhatsApp: se registra como evento con nota). */
  servicioConfirmo?: boolean;
  /** `enviarOC`: oferta tomada, validada con Coord./servicio/Especialista, y OC válida. */
  ofertaSeleccionada?: boolean;
  ofertaValidadaEspecialista?: boolean;
  codigoDisponible?: boolean;
  ocValida?: boolean;
  /** `recibir`: ingreso registrado en Bodega. */
  ingresoBodega?: boolean;
  /** `cancelar` */
  motivo?: string;
}

export type CodigoErrorFlujo =
  | 'TRANSICION_NO_PERMITIDA'
  | 'ACTOR_NO_PERMITIDO'
  | 'CONDICION_NO_CUMPLIDA'
  | 'MOTIVO_OBLIGATORIO'
  | 'SOLICITUD_CANCELADA';

export class FlujoError extends Error {
  constructor(
    readonly code: CodigoErrorFlujo,
    message: string,
    readonly estado: EstadoFlujo,
    readonly evento: EventoFlujo
  ) {
    super(message);
    this.name = 'FlujoError';
  }
}

export interface ResultadoFlujo {
  origen: EstadoFlujo;
  destino: EstadoFlujo;
  evento: EventoFlujo;
  actor: ActorId;
  /** `firmar`: nivel vigente tras la firma (null cuando ya no quedan niveles). */
  nivelAprobacion?: number | null;
  /** `cancelar`: el estado no cambia; la solicitud queda cerrada con la marca. */
  cancelacion?: boolean;
}

interface DefFlujo {
  origen: readonly EstadoFlujo[];
  evento: EventoFlujo;
  actores: readonly ActorId[];
  /** Devuelve el destino, o `null` si la condición no se cumple. */
  destino: (ctx: ContextoFlujo, origen: EstadoFlujo) => EstadoFlujo | null;
  mensaje: string;
}

const NIVELES_POR_DEFECTO: readonly number[] = [1, 2];

/** Nivel siguiente al vigente; `null` si el vigente era el último. */
export function siguienteNivelFirma(ctx: ContextoFlujo): number | null {
  const niveles = [...(ctx.nivelesActivos ?? NIVELES_POR_DEFECTO)].sort((a, b) => a - b);
  const actual = ctx.nivelActual ?? niveles[0];
  return niveles.find((n) => n > actual) ?? null;
}

const COMPRAS: readonly ActorId[] = ['ACT-05', 'ACT-10', 'ACT-11'];

const TABLA: readonly DefFlujo[] = [
  {
    origen: ['PENDIENTE'],
    evento: 'firmar',
    actores: ['ACT-01', 'ACT-04', 'ACT-09'],
    // La última firma pasa la solicitud a En Revisión; antes sigue Pendiente.
    destino: (c) => (siguienteNivelFirma(c) === null ? 'EN_REVISION' : 'PENDIENTE'),
    mensaje: 'Solo se firma una solicitud Pendiente'
  },
  {
    origen: ['EN_REVISION'],
    evento: 'confirmarExistencia',
    actores: COMPRAS,
    destino: (c) => (c.existenciaValidada && c.servicioConfirmo ? 'RECIBIDO' : null),
    mensaje: 'Requiere existencia validada (Auxiliar y Coord. de Planeación) y confirmación del servicio'
  },
  {
    origen: ['EN_REVISION'],
    evento: 'confirmarHomologo',
    actores: COMPRAS,
    destino: (c) => (c.homologoValidado && c.servicioConfirmo ? 'ENVIADO' : null),
    mensaje: 'Requiere homólogo validado y confirmación del servicio'
  },
  {
    origen: ['EN_REVISION'],
    evento: 'iniciarCotizacion',
    actores: COMPRAS,
    destino: () => 'COTIZACION',
    mensaje: 'Solo se cotiza desde En Revisión'
  },
  {
    origen: ['COTIZACION'],
    evento: 'enviarOC',
    actores: COMPRAS,
    destino: (c) =>
      c.ofertaSeleccionada && c.ofertaValidadaEspecialista && c.codigoDisponible && c.ocValida ? 'ENVIADO' : null,
    mensaje: 'Requiere oferta seleccionada y validada por el Especialista, código disponible y OC válida'
  },
  {
    origen: ['ENVIADO'],
    evento: 'recibir',
    actores: ['ACT-02'],
    destino: (c) => (c.ingresoBodega ? 'RECIBIDO' : null),
    mensaje: 'Requiere el ingreso registrado en Bodega'
  },
  {
    // Cancelar: solo el Servicio, antes de emitir la OC (Pendiente, En Revisión o Cotización).
    origen: ['PENDIENTE', 'EN_REVISION', 'COTIZACION'],
    evento: 'cancelar',
    actores: ['ACT-01'],
    destino: (_c, o) => o,
    mensaje: 'Solo se cancela antes de emitir la OC'
  }
];

/** ¿La solicitud ya no admite eventos? (recibida o cancelada) */
export function estaCerrada(estado: EstadoFlujo, cancelada: boolean): boolean {
  return cancelada || estado === ESTADO_FLUJO_FINAL;
}

/** Eventos que el actor puede intentar desde el estado (sin evaluar condiciones). */
export function eventosDisponibles(estado: EstadoFlujo, actor: ActorId, cancelada = false): EventoFlujo[] {
  if (estaCerrada(estado, cancelada)) return [];
  return TABLA.filter((t) => t.origen.includes(estado) && t.actores.includes(actor)).map((t) => t.evento);
}

/** Valida y resuelve la transición; lanza `FlujoError` si no procede. */
export function transicionar(
  estado: EstadoFlujo,
  evento: EventoFlujo,
  actor: ActorId,
  ctx: ContextoFlujo = {}
): ResultadoFlujo {
  if (ctx.cancelada) {
    throw new FlujoError('SOLICITUD_CANCELADA', 'La solicitud está cancelada', estado, evento);
  }
  const def = TABLA.find((t) => t.evento === evento && t.origen.includes(estado));
  if (!def) {
    throw new FlujoError('TRANSICION_NO_PERMITIDA', `No existe «${evento}» desde ${estado}`, estado, evento);
  }
  if (!def.actores.includes(actor)) {
    throw new FlujoError('ACTOR_NO_PERMITIDO', `El actor ${actor} no puede ejecutar «${evento}»`, estado, evento);
  }
  if (evento === 'cancelar' && !(ctx.motivo && ctx.motivo.trim().length > 0)) {
    throw new FlujoError('MOTIVO_OBLIGATORIO', 'La cancelación exige un motivo', estado, evento);
  }
  const destino = def.destino(ctx, estado);
  if (destino === null) {
    throw new FlujoError('CONDICION_NO_CUMPLIDA', def.mensaje, estado, evento);
  }
  const res: ResultadoFlujo = { origen: estado, destino, evento, actor };
  if (evento === 'firmar') res.nivelAprobacion = siguienteNivelFirma(ctx);
  if (evento === 'cancelar') res.cancelacion = true;
  return res;
}
