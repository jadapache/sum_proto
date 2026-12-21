/**
 * SMMLV por año: constante parametrizada que se actualiza cada año (RULE-EMB-088). Nunca va escrita dentro de una fórmula.
 * El valor de 2026 sale de la plantilla de liquidación (1.750.905); el funcional dictó 1.750.000 aproximado.
 */
export const SMMLV_POR_ANIO: Readonly<Record<number, number>> = {
  2026: 1_750_905,
};

/** SMMLV vigente del año, o null si el año aún no está parametrizado: el motor se detiene en vez de suponer un valor. */
export function smmlvDelAnio(anio: number, tabla: Readonly<Record<number, number>> = SMMLV_POR_ANIO): number | null {
  return tabla[anio] ?? null;
}

/**
 * Día del mes después del cual ya no se alcanza el ajuste de nómina del periodo (RULE-EMB-137, «generalmente después del 20»).
 * Es un parámetro del calendario de nómina que varía con festivos y novedades (RULE-EMB-108): aquí un valor fijo de demo.
 */
export const DIA_CORTE_NOMINA = 20;

/** ¿La fecha (AAAA-MM-DD) cae después del corte de nómina de su mes? */
export function fueraDeCorte(fecha: string, diaCorte = DIA_CORTE_NOMINA): boolean {
  const dia = Number(fecha.slice(8, 10));
  return Number.isFinite(dia) && dia > diaCorte;
}

/** Días, contados desde el envío, que tiene el colaborador para allegar la orden de levantamiento (en el correo actual: 3 días). */
export const DIAS_PLAZO_LEVANTAMIENTO = 3;

/** Equipo de nómina que va en copia de la notificación: parámetro de demo, con una dirección ficticia. */
export const COPIA_NOTIFICACION: readonly string[] = ['equipo.nomina@ejemplo.test'];

/**
 * Parámetros del archivo plano del Banco Agrario (WI-055). Los códigos de tipo de identificación y los datos del consignante
 * son supuestos de demo hasta confirmarlos con Tesorería: la macro los toma del «número entre paréntesis» de una lista.
 */
export const CODIGO_TIPO_ID_BANCO: Readonly<Record<'CC' | 'CE' | 'NIT' | 'TI' | 'PASAPORTE', string>> = { CC: '1', CE: '2', NIT: '3', TI: '4', PASAPORTE: '5' };
/** Pago en línea (PSE): la oficina de origen es siempre 30 (RULE-EMB-072). */
export const OFICINA_ORIGEN_BANCO = '30';
/** Quien consigna (el pagador). Datos ficticios de demo. */
export const CONSIGNANTE_DEMO = { tipoId: 'NIT' as const, identificacion: '900000000', apellidos: 'FUNDACION DEMO', nombres: 'EMBARGOS' };
