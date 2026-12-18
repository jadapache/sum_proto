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
