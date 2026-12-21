import { ETIQUETA_MOTIVO, LineaLiquidacion } from './liquidacion';

/**
 * Prenómina y bandeja consolidada de revisión (WI-054, RM-EMB-005, CAP-EMB-15 y 16). Agrupa el cálculo del periodo por
 * colaborador para que quien aprueba vea, antes del cierre, qué se descuenta, qué quedó limitado y qué está bloqueado.
 */
export type EstadoRevision = 'LISTA' | 'REVISAR' | 'BLOQUEADA';

export const ETIQUETA_REVISION: Record<EstadoRevision, string> = {
  LISTA: 'Lista',
  REVISAR: 'Revisar',
  BLOQUEADA: 'Bloqueada',
};

export interface FilaPrenomina {
  cedula: string;
  nombre: string;
  medidas: number;
  cuota: number;
  descuento: number;
  pendiente: number;
  /** Neto del colaborador después de todas sus medidas. */
  netoFinal: number;
  estado: EstadoRevision;
  observaciones: string[];
}

export interface AprobacionPrenomina {
  fecha: string;
  usuario: string;
  /** Huella del cálculo que se aprobó: si el cálculo cambia, la aprobación deja de valer. */
  firma: string;
  total: number;
}

/** Huella estable del cálculo: medida, descuento y pendiente de cada línea. */
export function firmaPrenomina(lineas: readonly LineaLiquidacion[]): string {
  return [...lineas].map((l) => `${l.medidaId}:${l.descuento}:${l.pendiente}`).sort().join('|');
}

export function consolidarPrenomina(lineas: readonly LineaLiquidacion[], nombreDe: (cedula: string) => string): FilaPrenomina[] {
  const porColaborador = new Map<string, LineaLiquidacion[]>();
  for (const l of lineas) porColaborador.set(l.cedula, [...(porColaborador.get(l.cedula) ?? []), l]);
  const filas: FilaPrenomina[] = [];
  for (const [cedula, ls] of porColaborador) {
    const ultima = [...ls].sort((a, b) => a.traza.turno - b.traza.turno).at(-1)!;
    const observaciones: string[] = [];
    for (const l of ls) {
      if (l.motivo) observaciones.push(`${l.medidaId}: ${ETIQUETA_MOTIVO[l.motivo]}`);
      else if (l.pendiente > 0 && l.alertas.length === 0) observaciones.push(`${l.medidaId}: limitada por el tope, quedan pendientes`);
      for (const a of l.alertas) observaciones.push(`${l.medidaId}: ${a}`);
    }
    const bloqueada = ls.some((l) => l.motivo === 'SIN_REVISION');
    filas.push({
      cedula,
      nombre: nombreDe(cedula),
      medidas: ls.length,
      cuota: ls.reduce((t, l) => t + l.cuota, 0),
      descuento: ls.reduce((t, l) => t + l.descuento, 0),
      pendiente: ls.reduce((t, l) => t + l.pendiente, 0),
      netoFinal: ultima.traza.netoAntes - ultima.descuento,
      estado: bloqueada ? 'BLOQUEADA' : observaciones.length > 0 ? 'REVISAR' : 'LISTA',
      observaciones,
    });
  }
  return filas.sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Informe de inactividades temporales por embargos (CAP-EMB-16): medidas que no se descuentan por incapacidad o licencia de 30 días. */
export function inactividadesDelPeriodo(lineas: readonly LineaLiquidacion[]): LineaLiquidacion[] {
  return lineas.filter((l) => l.motivo === 'INACTIVIDAD_30_DIAS');
}
