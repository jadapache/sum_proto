import { Medida, TipoDescuento } from './models/medida.model';
import { compararPrelacion, nivelPrelacion, sinDescuentoPorContrato } from './registro-medida';

/** Datos de nómina del colaborador para el periodo, ya depurados (conceptos base según RULE-EMB-125). */
export interface EntradaNomina {
  cedula: string;
  /** Suma de los conceptos que forman la base de embargo. */
  baseEmbargable: number;
  /** Devengado total, sobre el que se mide el tope del 50 %. */
  devengado: number;
  /** Neto a pagar antes de aplicar embargos y retenciones. */
  neto: number;
  /** Neto del salario: devengado menos las deducciones de ley (salud y pensión). Sobre él se mide el 50 % de las retenciones de cooperativas (RULE-EMB-152); si falta, se usa el neto. */
  netoLey?: number;
  /** Días laborados en el periodo (trabajados o en vacaciones; no cuentan incapacidades ni licencias), de 0 a 30. */
  diasLaborados: number;
  /** Días del periodo en incapacidad por enfermedad general o licencia de maternidad. */
  diasInactividad: number;
}

/** Motivos por los que no se descuenta (RULE-EMB-112) más los dos propios del motor. */
export type MotivoNoDescuento =
  | 'SIN_SALDO'
  | 'INACTIVIDAD_30_DIAS'
  | 'MAYOR_JERARQUIA'
  | 'SIN_DESCUENTO_CONTRATO'
  | 'MINIMO_VITAL'
  | 'SIN_REVISION';

export const ETIQUETA_MOTIVO: Record<MotivoNoDescuento, string> = {
  SIN_SALDO: 'La medida no tiene saldo',
  INACTIVIDAD_30_DIAS: 'Inactividad de 30 días (incapacidad o licencia)',
  MAYOR_JERARQUIA: 'Otra medida de mayor jerarquía agota el tope',
  SIN_DESCUENTO_CONTRATO: 'Practicante o aprendiz: no se descuenta',
  MINIMO_VITAL: 'El neto ya está en el mínimo que se protege',
  SIN_REVISION: 'Pendiente de la revisión de calidad previa a liquidar',
};

/** Paso a paso del cálculo de una línea, para que quien aprueba pueda verificarla (bandeja de revisión, CAP-EMB-15). */
export interface TrazaLiquidacion {
  baseEmbargable: number;
  devengado: number;
  diasLaborados: number;
  smmlv: number;
  /** Neto del colaborador cuando le tocó el turno a esta medida (ya restados los descuentos de medidas de mayor prelación). */
  netoAntes: number;
  netoMinimo: number;
  /** Lo máximo que se puede descontar sin bajar del neto mínimo. */
  capacidad: number;
  saldoAntes: number | null;
  prelacion: 1 | 2 | 3;
  /** Posición entre las medidas activas del colaborador, por prelación (1 = primera). */
  turno: number;
}

export interface LineaLiquidacion {
  medidaId: string;
  cedula: string;
  /** Cuota que resulta de la fórmula, antes de topes y saldo. */
  cuota: number;
  /** Valor que realmente se descuenta. */
  descuento: number;
  /** Parte de la cuota que no se pudo descontar por tope; queda pendiente (RULE-EMB-127). */
  pendiente: number;
  /** Saldo de la medida si se cierra con este descuento; null si no tiene límite. */
  saldoProyectado: number | null;
  motivo: MotivoNoDescuento | null;
  alertas: string[];
  traza: TrazaLiquidacion;
}

const DIAS_MES = 30;

/** Los descuentos van en número entero y el redondeo es hacia arriba (RULE-EMB-133 y 136). La tolerancia evita que el error de coma flotante suba un peso. */
const entero = (n: number) => Math.ceil(n - 1e-9) + 0; // «+ 0» evita el -0

/** Cuota según la fórmula del documento (RULE-EMB-123). La quinta parte prorratea el SMMLV por días laborados (RULE-EMB-122). */
export function cuotaCalculada(m: Medida, baseEmbargable: number, diasLaborados: number, smmlv: number): number {
  switch (m.formula) {
    case 'CUOTA_FIJA':
      return entero(Math.max(0, m.valor ?? 0));
    case 'PORCENTAJE':
      return entero(Math.max(0, (baseEmbargable * (m.valor ?? 0)) / 100));
    case 'QUINTA_PARTE': {
      const dias = Math.min(Math.max(diasLaborados, 0), DIAS_MES);
      return entero(Math.max(0, (baseEmbargable - (smmlv / DIAS_MES) * dias) / 5));
    }
  }
}

/**
 * Neto mínimo que debe quedarle al trabajador (RULE-EMB-030 y 031): en embargos judiciales y alimentos, el 50 % del devengado;
 * en retenciones salariales, 1 SMMLV, o el 50 % del devengado si es mayor.
 */
export function netoMinimo(tipo: TipoDescuento, devengado: number, smmlv: number): number {
  const mitad = devengado / 2;
  return tipo === 'RETENCION' ? Math.max(smmlv, mitad) : mitad;
}

function lineaCero(m: Medida, cuota: number, motivo: MotivoNoDescuento, traza: TrazaLiquidacion): LineaLiquidacion {
  return { medidaId: m.id, cedula: m.cedula, cuota, descuento: 0, pendiente: 0, saldoProyectado: m.saldo, motivo, alertas: [], traza };
}

/**
 * Liquida las medidas activas de un colaborador en orden de prelación: cada una descuenta lo que su cuota pide, sin pasar
 * del saldo ni dejar el neto por debajo del mínimo protegido (RULE-EMB-032, 033, 037). Solo se liquidan las medidas «Nuevo»;
 * las que están en cola esperan. El cálculo es una simulación: el saldo solo baja en el cierre definitivo (RULE-EMB-039).
 */
export function liquidarColaborador(medidas: readonly Medida[], nomina: EntradaNomina, smmlv: number, exigirRevision = false): LineaLiquidacion[] {
  const nuevas = medidas.filter((m) => m.cedula === nomina.cedula && m.estado === 'NUEVO').sort(compararPrelacion);
  // Sin la revisión de calidad aprobada (CAP-EMB-05) la medida no se liquida ni consume el tope de las demás.
  const activas = exigirRevision ? nuevas.filter((m) => m.revision) : nuevas;
  const lineas: LineaLiquidacion[] = [];
  let neto = nomina.neto;

  for (const m of nuevas.filter((x) => !activas.includes(x))) {
    const traza: TrazaLiquidacion = {
      baseEmbargable: nomina.baseEmbargable, devengado: nomina.devengado, diasLaborados: nomina.diasLaborados, smmlv, netoAntes: neto,
      netoMinimo: netoMinimo(m.tipoDescuento, nomina.devengado, smmlv), capacidad: 0, saldoAntes: m.saldo, prelacion: nivelPrelacion(m.tipoDescuento), turno: 0,
    };
    lineas.push(lineaCero(m, cuotaCalculada(m, nomina.baseEmbargable, nomina.diasLaborados, smmlv), 'SIN_REVISION', traza));
  }

  for (const [i, m] of activas.entries()) {
    const cuota = cuotaCalculada(m, nomina.baseEmbargable, nomina.diasLaborados, smmlv);
    const minimo = netoMinimo(m.tipoDescuento, nomina.devengado, smmlv);
    // El 50 % se mide sobre la base embargable (RULE-EMB-138): lo descontado en total no la puede pasar.
    const referencia50 = m.tipoDescuento === 'RETENCION' ? (nomina.netoLey ?? nomina.neto) : nomina.baseEmbargable;
    const topeBase = Math.max(0, referencia50 / 2 - lineas.reduce((t, l) => t + l.descuento, 0));
    const capacidad = Math.max(0, Math.min(neto - minimo, topeBase));
    const traza: TrazaLiquidacion = {
      baseEmbargable: nomina.baseEmbargable, devengado: nomina.devengado, diasLaborados: nomina.diasLaborados, smmlv,
      netoAntes: neto, netoMinimo: minimo, capacidad, saldoAntes: m.saldo, prelacion: nivelPrelacion(m.tipoDescuento), turno: i + 1,
    };
    if (sinDescuentoPorContrato(m.tipoContrato)) { lineas.push(lineaCero(m, cuota, 'SIN_DESCUENTO_CONTRATO', traza)); continue; }
    if (nomina.diasInactividad >= DIAS_MES) { lineas.push(lineaCero(m, cuota, 'INACTIVIDAD_30_DIAS', traza)); continue; }
    if (m.saldo !== null && m.saldo <= 0) { lineas.push(lineaCero(m, cuota, 'SIN_SALDO', traza)); continue; }

    const tope = m.saldo === null ? cuota : Math.min(cuota, m.saldo);
    const descuento = entero(Math.min(tope, capacidad));
    const alertas: string[] = [];
    const motivo: MotivoNoDescuento | null = descuento === 0 && tope > 0
      ? (lineas.some((l) => l.descuento > 0) ? 'MAYOR_JERARQUIA' : 'MINIMO_VITAL')
      : null;
    if (descuento > 0 && descuento < tope) alertas.push('El tope de protección limita el descuento; la diferencia queda pendiente.');
    if (m.saldo !== null && descuento > 0 && m.saldo - descuento <= 0) alertas.push('Último descuento: la medida termina al cerrar.');
    if (m.saldo !== null && cuota > m.saldo) alertas.push('La cuota supera el saldo: se descuenta solo el saldo restante.');
    lineas.push({
      medidaId: m.id, cedula: m.cedula, cuota, descuento, pendiente: Math.max(0, tope - descuento),
      saldoProyectado: m.saldo === null ? null : m.saldo - descuento, motivo, alertas, traza,
    });
    neto -= descuento;
  }
  return lineas;
}
