import { EtapasRequerimiento } from './etapas-requerimiento';
import { ActorId } from '../models/enums';
import { ESTADOS_FLUJO, ESTADO_FLUJO_ETIQUETA, EstadoFlujo } from './flujo-compras';
import { EventoTrazabilidad, Requerimiento } from '../models/requerimiento.model';

export type FiltroEstado = EstadoFlujo | 'CANCELADA' | '';

/** Opciones del filtro de estado: los siete estados y las canceladas. */
export const OPCIONES_ESTADO: readonly { valor: Exclude<FiltroEstado, ''>; etiqueta: string }[] = [
  ...ESTADOS_FLUJO.map((valor) => ({ valor, etiqueta: ESTADO_FLUJO_ETIQUETA[valor] })),
  { valor: 'CANCELADA', etiqueta: 'Cancelada' }
];

export interface FiltrosBandeja {
  q: string;
  /** Estado oficial o `CANCELADA` (marca de cierre). */
  estado: FiltroEstado;
  /** yyyy-MM-dd (fecha de registro) */
  desde: string;
  hasta: string;
  pendientes: boolean;
  /** Tipos de producto elegidos (vacío = todos). */
  tipos: string[];
}

export const FILTROS_VACIOS: FiltrosBandeja = { q: '', estado: '', desde: '', hasta: '', pendientes: false, tipos: [] };

/** Incluye eventos históricos (rechazar/devolver) de datos creados con el modelo anterior (D-011). */
const EVENTOS_FIRMA = ['aprobar', 'rechazar', 'devolver'];

/**
 * "Pendiente de mi acción" (A22): el actor pendiente del estado/nivel incluye mi rol; el servicio
 * solicitante solo actúa sobre solicitudes de su ubicación.
 */
export function pendienteDeMiAccion(r: Requerimiento, actor: ActorId, ubicacionId: number | null): boolean {
  if (r.cancelacion || !EtapasRequerimiento.actorPendiente(r.etapa, r.nivelAprobacionActual).includes(actor)) return false;
  return actor !== 'ACT-01' || ubicacionId === null || ubicacionId === r.ubicacionId;
}

/** Mis Solicitudes: soy el solicitante o firmé (aprobé/rechacé/devolví) el requerimiento. */
export function esMia(r: Requerimiento, usuario: string, eventos: readonly EventoTrazabilidad[]): boolean {
  return (
    r.solicitanteUsuario === usuario ||
    eventos.some((e) => e.requerimientoId === r.id && e.usuario === usuario && EVENTOS_FIRMA.includes(e.evento))
  );
}

export function aplicarFiltros(
  lista: readonly Requerimiento[],
  f: FiltrosBandeja,
  esPendiente: (r: Requerimiento) => boolean,
  textoInsumo: (r: Requerimiento) => string
): Requerimiento[] {
  const q = f.q.trim().toLowerCase();
  return lista.filter((r) => {
    if (q && !r.numero.toLowerCase().includes(q) && !textoInsumo(r).toLowerCase().includes(q)) return false;
    if (f.estado === 'CANCELADA' ? !r.cancelacion : f.estado && (!!r.cancelacion || r.estado !== f.estado)) return false;
    const dia = r.fechaRegistro.slice(0, 10);
    if (f.desde && dia < f.desde) return false;
    if (f.hasta && dia > f.hasta) return false;
    if (f.pendientes && !esPendiente(r)) return false;
    if (f.tipos?.length && !f.tipos.includes(r.tipoProducto ?? 'INSUMO')) return false;
    return true;
  });
}

export function diasEnEtapa(desdeIso: string, ahora = Date.now()): number {
  return Math.max(0, Math.floor((ahora - new Date(desdeIso).getTime()) / 86_400_000));
}
