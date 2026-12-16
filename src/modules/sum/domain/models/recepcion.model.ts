/** A19 Recepcion: una entrada de mercancía contra la OC (FEATURE-023). */
export interface Recepcion {
  id: string;
  requerimientoId: string;
  ocNumero: string;
  productoId: number;
  /** Línea de la OC recibida (WI-024); sin valor equivale a la primera. */
  lineaIndex?: number;
  bodegaId: string;
  cantidad: number;
  lote: string;
  /** Fecha ISO (AAAA-MM-DD) de vencimiento del lote. */
  vencimiento: string;
  /** Total recibido de la OC tras esta recepción. */
  acumulado: number;
  cantidadOC: number;
  usuario: string;
  fecha: string;
}

export interface DatosRecepcion {
  /** Línea de la OC que se recibe; obligatoria cuando la OC trae varios insumos. */
  lineaIndex?: number;
  cantidad: number;
  lote: string;
  vencimiento: string;
  bodegaId?: string;
}
