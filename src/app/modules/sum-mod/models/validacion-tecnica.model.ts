/** Clase de riesgo sanitario del producto (A19 Producto.nivelRiesgo). */
export type NivelRiesgo = 'I' | 'IIA' | 'IIB' | 'III';
export const NIVELES_RIESGO: readonly NivelRiesgo[] = ['I', 'IIA', 'IIB', 'III'];

/** RULE-008: UDI obligatorio si el riesgo es IIB o III (IIA/I pendiente de Q-017). */
export function udiObligatorio(riesgo: NivelRiesgo): boolean {
  return riesgo === 'IIB' || riesgo === 'III';
}

/** FEATURE-009: documentación sanitaria de un insumo nuevo. */
export interface DocumentacionSanitaria {
  requerimientoId: string;
  nivelRiesgo: NivelRiesgo;
  invimaNumero: string;
  /** Fecha ISO (AAAA-MM-DD) de vigencia; debe ser posterior a hoy (RULE-008). */
  invimaVigencia: string;
  /** Verificación manual en el portal INVIMA (fuera de alcance consultarlo). */
  invimaVerificado: boolean;
  udi: string | null;
  /** Documento de expediente de la ficha técnica (PDF). */
  fichaDocumentoId: string;
  usuario: string;
  fecha: string;
}

/** FEATURE-010: decisión del aval técnico (Q-018 abierta: quién lo otorga). */
export interface AvalTecnico {
  requerimientoId: string;
  decision: 'OTORGADO' | 'NEGADO';
  observacion: string;
  usuario: string;
  fecha: string;
}
