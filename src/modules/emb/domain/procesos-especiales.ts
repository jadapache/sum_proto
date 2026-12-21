import { EntradaNomina, LineaLiquidacion, liquidarColaborador } from './liquidacion';
import { Medida } from './models/medida.model';
import { compararPrelacion, sinDescuentoPorContrato } from './registro-medida';

/** Prestaciones que una medida puede afectar; solo cuando la solicitud las nombra (RULE-EMB-141). */
export type Prestacion = 'PRIMA' | 'CESANTIAS' | 'INTERESES_CESANTIAS' | 'VACACIONES';
export type ProcesoEspecial = Prestacion | 'LIQUIDACION_CONTRATO';

export const ETIQUETA_PROCESO: Record<ProcesoEspecial, string> = {
  PRIMA: 'Prima', CESANTIAS: 'Cesantías', INTERESES_CESANTIAS: 'Intereses de cesantías', VACACIONES: 'Vacaciones', LIQUIDACION_CONTRATO: 'Liquidación de contrato',
};

export interface EntradaProceso {
  cedula: string;
  proceso: ProcesoEspecial;
  /** Valor del proceso sobre el que se descuenta. En liquidación de contrato no incluye indemnizaciones (RULE-EMB-140). */
  valorDisponible: number;
  /** Lo que otros procesos del mismo periodo ya reservan de cada medida y aún no cierra: evita pasar el límite (Q-EMB-095, supuesto). */
  reservado?: Readonly<Record<string, number>>;
}

export interface LineaProceso {
  medidaId: string;
  proceso: ProcesoEspecial;
  cuota: number;
  descuento: number;
  saldoProyectado: number | null;
  motivo: 'SIN_SALDO' | 'SIN_DESCUENTO_CONTRATO' | 'NO_NOMBRA_PRESTACION' | null;
  alertas: string[];
}

const entero = (n: number) => Math.ceil(n - 1e-9) + 0;

/** ¿La medida alcanza este proceso? Las prestaciones exigen que la solicitud las nombre; la liquidación de contrato las alcanza todas. */
export const afectaProceso = (m: Medida, p: ProcesoEspecial): boolean =>
  puedeAfectarPrestaciones(m) && (p === 'LIQUIDACION_CONTRATO' || (m.prestaciones ?? []).includes(p));

/** Las prestaciones son inembargables salvo para alimentos y cooperativas (CST 344, Ley 1098 art. 130; RULE-EMB-150): un embargo judicial ordinario no las toca. */
export const puedeAfectarPrestaciones = (m: Medida): boolean => m.tipoDescuento === 'ALIMENTOS' || m.tipoDescuento === 'RETENCION';

/**
 * Descuento sobre prestaciones y liquidación de contrato. En liquidación de contrato no se aplican topes (RULE-EMB-140);
 * en prestaciones, supuesto provisional: tope del 50 % del valor. El saldo solo baja al cerrar el proceso (RULE-EMB-143).
 */
export function liquidarProceso(medidas: readonly Medida[], e: EntradaProceso): LineaProceso[] {
  const propias = medidas.filter((m) => m.cedula === e.cedula && m.estado === 'NUEVO').sort(compararPrelacion);
  const tope50 = e.proceso === 'LIQUIDACION_CONTRATO' ? Infinity : e.valorDisponible / 2;
  let restante = e.valorDisponible;
  let descontado = 0;
  return propias.map((m): LineaProceso => {
    const base = { medidaId: m.id, proceso: e.proceso, alertas: [] as string[] };
    const cuota = m.formula === 'PORCENTAJE' ? entero((e.valorDisponible * (m.valor ?? 0)) / 100)
      : m.formula === 'QUINTA_PARTE' ? entero(e.valorDisponible / 5) : entero(m.valor ?? 0);
    if (sinDescuentoPorContrato(m.tipoContrato)) return { ...base, cuota, descuento: 0, saldoProyectado: m.saldo, motivo: 'SIN_DESCUENTO_CONTRATO' };
    if (!afectaProceso(m, e.proceso)) return { ...base, cuota, descuento: 0, saldoProyectado: m.saldo, motivo: 'NO_NOMBRA_PRESTACION' };
    const saldo = m.saldo === null ? null : m.saldo - (e.reservado?.[m.id] ?? 0);
    if (saldo !== null && saldo <= 0) return { ...base, cuota, descuento: 0, saldoProyectado: m.saldo, motivo: 'SIN_SALDO' };
    const deseado = saldo === null ? cuota : Math.min(cuota, saldo);
    const descuento = entero(Math.max(0, Math.min(deseado, restante, tope50 - descontado)));
    restante -= descuento;
    descontado += descuento;
    if (descuento < deseado) base.alertas.push('El valor disponible no alcanza: la diferencia queda pendiente.');
    if (saldo !== null && descuento > 0 && saldo - descuento <= 0) base.alertas.push('Último descuento: la medida termina al cerrar.');
    return { ...base, cuota, descuento, saldoProyectado: m.saldo === null ? null : m.saldo - descuento, motivo: null };
  });
}

export interface ResultadoRecalculo {
  lineas: LineaLiquidacion[];
  /** Cuánto bajó en total el descuento por el cambio de la retención (RULE-EMB-142). */
  reduccion: number;
}

/**
 * Si la retención en la fuente sube después de calcular, cambia el neto y lo que se disminuye es el embargo o la retención
 * salarial, no la retención ni los aportes (RULE-EMB-142). Cuándo se congela el cálculo sigue abierto (Q-EMB-054).
 */
export function recalcularPorRetencion(
  medidas: readonly Medida[], nomina: EntradaNomina, smmlv: number, retencionAnterior: number, retencionNueva: number, exigirRevision = false,
): ResultadoRecalculo {
  const antes = liquidarColaborador(medidas, nomina, smmlv, exigirRevision);
  const delta = retencionNueva - retencionAnterior;
  const lineas = liquidarColaborador(medidas, { ...nomina, neto: nomina.neto - delta }, smmlv, exigirRevision);
  const suma = (ls: LineaLiquidacion[]) => ls.reduce((t, l) => t + l.descuento, 0);
  return { lineas, reduccion: Math.max(0, suma(antes) - suma(lineas)) };
}

export interface Voluntario { id: string; concepto: string; valor: number; /** Menor número = se descuenta primero. */ orden: number }
export interface ResultadoCascada { aplicados: Voluntario[]; pausados: Voluntario[]; netoFinal: number }

/** Cascada de descuentos voluntarios: tras las medidas, se aplican por orden mientras alcance el neto sobre el mínimo; el resto se pausa (CAP-EMB-13). */
export function cascadaVoluntarios(voluntarios: readonly Voluntario[], netoTrasMedidas: number, minimoProtegido: number): ResultadoCascada {
  let neto = netoTrasMedidas;
  const aplicados: Voluntario[] = [];
  const pausados: Voluntario[] = [];
  for (const v of [...voluntarios].sort((a, b) => a.orden - b.orden)) {
    // En cascada: al primero que no cabe se pausan él y todos los de menor orden.
    if (pausados.length === 0 && neto - v.valor >= minimoProtegido) { aplicados.push(v); neto -= v.valor; } else pausados.push(v);
  }
  return { aplicados, pausados, netoFinal: neto };
}
