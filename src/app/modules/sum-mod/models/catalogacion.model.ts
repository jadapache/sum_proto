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
  unidadMedida?: string;
  nivelRiesgo: NivelRiesgo | null;
  activo: boolean;
  /** Requerimiento que originó el código. */
  requerimientoId: string;
  /** Línea (insumo) del requerimiento que originó el código (WI-024); sin valor equivale a la primera. */
  lineaIndex?: number;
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

/** Datos editables al «Crear y activar código» (WI-039). Nombre, tipo y proveedor se heredan de la solicitud. */
export interface DatosCodigo {
  /** Nombre y tipo del producto: se proponen los de la solicitud y se pueden corregir al crear el código. */
  nombre?: string;
  tipo?: string;
  nivelRiesgo: NivelRiesgo | null;
  presentacionId: number;
  unidadMedida: string;
  /** Sedes marcadas en «Activación multisede». */
  sedes: readonly SedeId[];
  /** Sin código explícito se genera uno autoincremental (1, 2, 3…). */
  codigo?: string;
  codigoBarras?: string | null;
}
