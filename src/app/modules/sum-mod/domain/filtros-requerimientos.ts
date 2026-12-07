import { FiltroEstado } from './bandeja';
import { Requerimiento } from '../models/requerimiento.model';

/** Período de la fecha de solicitud: últimos N días; vacío = todo el historial. */
export type PeriodoRequerimientos = '7' | '30' | '90' | '';

export const OPCIONES_PERIODO: readonly { valor: PeriodoRequerimientos; etiqueta: string }[] = [
  { valor: '7', etiqueta: 'Últimos 7 días' },
  { valor: '30', etiqueta: 'Últimos 30 días' },
  { valor: '90', etiqueta: 'Últimos 90 días' },
  { valor: '', etiqueta: 'Todo el historial' }
];

/** Filtros de Requerimientos › Consultar (WI-032). */
export interface FiltrosRequerimientos {
  /** Número de requerimiento o texto de un insumo. */
  q: string;
  estado: FiltroEstado;
  /** Id del tipo de producto; vacío = todos. */
  tipo: string;
  /** Id del servicio (ubicación); `null` = todos. */
  servicioId: number | null;
  periodo: PeriodoRequerimientos;
  requierenAccion: boolean;
}

/** Por defecto: los últimos 30 días, como en el tablero. */
export const FILTROS_REQ_VACIOS: FiltrosRequerimientos = { q: '', estado: '', tipo: '', servicioId: null, periodo: '30', requierenAccion: false };

const DIA_MS = 86_400_000;

export function aplicarFiltrosRequerimientos(
  lista: readonly Requerimiento[], f: FiltrosRequerimientos, ahora: number,
  textoInsumo: (r: Requerimiento) => string, requiereMiAccion: (r: Requerimiento) => boolean
): Requerimiento[] {
  const q = f.q.trim().toLowerCase();
  const desde = f.periodo ? ahora - Number(f.periodo) * DIA_MS : null;
  return lista.filter((r) => {
    if (q && !r.numero.toLowerCase().includes(q) && !textoInsumo(r).toLowerCase().includes(q)) return false;
    if (f.estado === 'CANCELADA' ? !r.cancelacion : f.estado && (!!r.cancelacion || r.estado !== f.estado)) return false;
    if (f.tipo && (r.tipoProducto ?? 'INSUMO') !== f.tipo) return false;
    if (f.servicioId !== null && r.ubicacionId !== f.servicioId) return false;
    if (desde !== null && new Date(r.fechaRegistro).getTime() < desde) return false;
    if (f.requierenAccion && !requiereMiAccion(r)) return false;
    return true;
  });
}

/** Cantidad de filtros distintos del valor por defecto (se muestra con el panel plegado). */
export function filtrosActivos(f: FiltrosRequerimientos): number {
  return [f.q, f.estado, f.tipo, f.servicioId !== null, f.periodo !== FILTROS_REQ_VACIOS.periodo].filter(Boolean).length;
}
