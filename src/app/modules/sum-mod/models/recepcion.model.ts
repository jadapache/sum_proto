/** A19 Recepcion: una entrada de mercancía contra la OC (FEATURE-023). */
export interface Recepcion {
  id: string;
  requerimientoId: string;
  ocNumero: string;
  productoId: number;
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
  cantidad: number;
  lote: string;
  vencimiento: string;
  bodegaId?: string;
}
