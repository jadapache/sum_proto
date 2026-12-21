import { ETIQUETA_MOTIVO, LineaLiquidacion } from './liquidacion';
import { Colaborador, ETIQUETA_TIPO, Medida, Tercero } from './models/medida.model';

/**
 * Reportes a entidades (WI-056, RM-EMB-006b): relación de retenciones por tercero (CAP-EMB-19), medidas no aplicadas con su
 * oficio de respuesta (CAP-EMB-22) y la llave con la que se asocian comprobantes y envíos (CAP-EMB-20 y 23).
 */
export interface DetalleRelacion {
  medidaId: string;
  cedula: string;
  nombre: string;
  /** Pagaré o crédito de la medida. */
  pagare: string;
  cuota: number;
  /** Saldo que queda después del descuento; null si la medida no tiene límite. */
  saldoPendiente: number | null;
}

export interface RelacionTercero {
  terceroId: string;
  nit: string;
  nombre: string;
  correo: string;
  total: number;
  detalle: DetalleRelacion[];
}

export interface MedidaNoAplicada {
  medidaId: string;
  colaborador: string;
  cedula: string;
  /** Radicado o pagaré. */
  referencia: string;
  terceroId: string | null;
  entidad: string;
  correo: string;
  motivo: string;
  oficio: string;
}

/** Retenciones salariales que se descontaron en el periodo, agrupadas por entidad con la relación de colaboradores (RULE-EMB-046). */
export function relacionesPorTercero(lineas: readonly LineaLiquidacion[], medidas: readonly Medida[], terceros: readonly Tercero[]): RelacionTercero[] {
  const grupos = new Map<string, RelacionTercero>();
  for (const l of lineas) {
    if (l.descuento <= 0) continue;
    const m = medidas.find((x) => x.id === l.medidaId);
    if (!m || m.tipoDescuento !== 'RETENCION' || !m.terceroId) continue;
    const t = terceros.find((x) => x.id === m.terceroId);
    if (!t) continue;
    const g = grupos.get(t.id) ?? { terceroId: t.id, nit: t.nit, nombre: t.nombre, correo: t.correo ?? '', total: 0, detalle: [] };
    g.total += l.descuento;
    g.detalle.push({ medidaId: m.id, cedula: m.cedula, nombre: m.nombreColaborador, pagare: m.numeroPagare, cuota: l.descuento, saldoPendiente: l.saldoProyectado });
    grupos.set(t.id, g);
  }
  return [...grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Texto del oficio de respuesta, pre-diligenciado con los datos de la medida y el motivo exacto (RULE-EMB-053). */
export function oficioRespuesta(entidad: string, colaborador: string, referencia: string, motivo: string, periodo: string): string {
  return [
    `Señores ${entidad}`,
    '',
    `Asunto: respuesta a la medida sobre ${colaborador}, radicado o pagaré ${referencia}.`,
    '',
    `De manera atenta les informamos que en la nómina del periodo ${periodo} no fue posible aplicar el descuento ordenado, por el siguiente motivo: ${motivo.charAt(0).toLowerCase()}${motivo.slice(1)}.`,
    '',
    'Quedamos atentos a cualquier requerimiento adicional.',
    '',
    'Cordialmente,',
    'Nómina',
  ].join('\n');
}

/** Medidas que estaban vigentes y no se descontaron en el periodo, con el motivo y el oficio listo para revisión de Jurídico Laboral. */
export function medidasNoAplicadas(
  lineas: readonly LineaLiquidacion[],
  medidas: readonly Medida[],
  terceros: readonly Tercero[],
  colaboradores: readonly Colaborador[],
  periodo: string,
): MedidaNoAplicada[] {
  const salida: MedidaNoAplicada[] = [];
  for (const l of lineas) {
    // «Sin revisión» es un control interno previo a liquidar, no una razón que se le explique a la entidad.
    if (l.descuento > 0 || !l.motivo || l.motivo === 'SIN_REVISION') continue;
    const m = medidas.find((x) => x.id === l.medidaId);
    if (!m) continue;
    const t = terceros.find((x) => x.id === m.terceroId);
    const entidad = t?.nombre ?? m.terceroSolicitado ?? 'la entidad';
    const col = colaboradores.find((c) => c.cedula === m.cedula);
    const motivo = ETIQUETA_MOTIVO[l.motivo];
    salida.push({
      medidaId: m.id,
      colaborador: m.nombreColaborador,
      cedula: m.cedula,
      referencia: m.datosBanco?.radicado || m.numeroPagare,
      terceroId: m.terceroId,
      entidad,
      correo: t?.correo ?? '',
      motivo,
      oficio: oficioRespuesta(entidad, col ? `${col.nombres} ${col.apellidos}` : m.nombreColaborador, m.datosBanco?.radicado || m.numeroPagare, motivo, periodo),
    });
  }
  return salida;
}

/** Texto corto del tipo de medida para las tablas. */
export const tipoCorto = (m: Medida): string => ETIQUETA_TIPO[m.tipoDescuento];
