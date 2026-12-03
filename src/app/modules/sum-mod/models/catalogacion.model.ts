import { SedeId } from './enums';
import { NivelRiesgo } from './documentacion-sanitaria.model';

/** Sedes donde se activa un código nuevo (RULE-015). */
export const SEDES_ACTIVACION: readonly SedeId[] = ['HIC', 'ICV', 'IMAP', 'COM'];

/** A19 Producto creado por catalogación (insumo médico, tipo 3). Q-011: codLegal/codIac = código por defecto. */
export interface ProductoCatalogado {
  id: number;
  codigo: string;
  codigoBarras: string | null;
  codLegal: string;
  codIac: string;
  nombre: string;
  tipoProducto: 3;
  presentacionId: number;
  nivelRiesgo: NivelRiesgo | null;
  activo: boolean;
  /** Requerimiento que originó el código. */
  requerimientoId: string;
  usuario: string;
  fecha: string;
}

/** A19 ProductoSede: activación del producto en una sede (RULE-015). */
export interface ProductoSede {
  productoId: number;
  sedeId: SedeId;
  activo: boolean;
}

/** FEATURE-017: relación producto-proveedor (Q-008: modelo propuesto, N:M). */
export interface ProductoProveedor {
  productoId: number;
  proveedorId: number;
  requerimientoId: string;
  fecha: string;
}

export interface DatosCodigo {
  codigo: string;
  codigoBarras?: string | null;
  nombre: string;
  presentacionId: number;
}
