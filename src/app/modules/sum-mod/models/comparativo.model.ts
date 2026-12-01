/**
 * Base de "menor valor" (RULE-010, Q-016 abierta). Configurable; por defecto el PROPUESTO del
 * prototipo: valor unitario × cantidad con IVA.
 */
export type BaseMenorValor = 'UNITARIO' | 'TOTAL_IVA' | 'TOTAL_IVA_DESCUENTO';

export const BASES_MENOR_VALOR: { id: BaseMenorValor; nombre: string }[] = [
  { id: 'UNITARIO', nombre: 'Valor unitario' },
  { id: 'TOTAL_IVA', nombre: 'Unitario × cantidad con IVA (propuesto)' },
  { id: 'TOTAL_IVA_DESCUENTO', nombre: 'Total con IVA y descuento' }
];

/** Fila del comparativo: una oferta con su valor comparable. */
export interface FilaComparativo {
  ofertaId: string;
  proveedorId: number;
  proveedor: string;
  valorUnitario: number;
  ivaPct: number;
  descuentoPct: number;
  formaPago: string;
  tiempoEntregaDias: number;
  garantia: string;
  validezDias: number;
  /** Valor según la base configurada (lo que se compara). */
  valorComparable: number;
  esMenor: boolean;
}

/** API-014/015: selección de Compras sobre el comparativo. */
export interface SeleccionComparativo {
  requerimientoId: string;
  ofertaId: string;
  proveedorId: number;
  base: BaseMenorValor;
  valorSeleccionado: number;
  valorMenor: number;
  esMenorValor: boolean;
  justificacion: string | null;
  usuario: string;
  fecha: string;
}
