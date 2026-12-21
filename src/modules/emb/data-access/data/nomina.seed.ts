import { EntradaNomina } from '../../domain/liquidacion';

/** Periodo demo de la liquidación (AAAA-MM). */
export const PERIODO_DEMO = '2026-12';

/** Datos de nómina demo y ficticios, ya depurados. El segundo colaborador queda justo con el neto para mostrar el tope de protección. */
export const NOMINA_DEMO: readonly EntradaNomina[] = [
  { cedula: '1000000001', baseEmbargable: 3_200_000, devengado: 3_400_000, neto: 2_900_000, diasLaborados: 30, diasInactividad: 0 },
  { cedula: '1000000002', baseEmbargable: 2_800_000, devengado: 3_000_000, neto: 1_900_000, diasLaborados: 30, diasInactividad: 0 },
  { cedula: '1000000003', baseEmbargable: 1_500_000, devengado: 1_500_000, neto: 1_400_000, diasLaborados: 30, diasInactividad: 0 },
];
