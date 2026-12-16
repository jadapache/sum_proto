/** Proveedor de demostración (semillas en `data/proveedores.mock.ts`; Q-003 pendiente). */
export interface Proveedor {
  id: number;
  nombre: string;
  nit: string;
  /** Última cotización anterior al prototipo (tablero CotizacionProveedores); la cubre una oferta más reciente. */
  cotizacionPrevia?: string;
  correo: string;
  categoria: string;
  ciudad: string;
  /** Para el PDF de la solicitud de cotización; si falta se muestra la ciudad. */
  direccion?: string;
  telefono?: string;
}

/** API-009: RFQ enviada a uno o más proveedores para un requerimiento. */
export interface Rfq {
  id: string;
  /** Consecutivo propio de cada solicitud de cotización enviada (1, 2, 3…), por proveedor invitado: es el «N°.» de su PDF. */
  numeros: Record<number, number>;
  requerimientoId: string;
  proveedorIds: number[];
  fechaEnvio: string;
  usuario: string;
  /** Fecha en que Compras cerró la recepción de ofertas (API-011). */
  fechaCierre: string | null;
}

/** API-010: cotización de un proveedor invitado. */
export interface Oferta {
  id: string;
  requerimientoId: string;
  proveedorId: number;
  /** Valor unitario de la primera línea (única línea en solicitudes de un insumo). */
  valorUnitario: number;
  /** Valor unitario por línea, en el orden de `items` del requerimiento (WI-024); ausente en ofertas de un solo insumo. */
  preciosLinea?: number[];
  /** IVA en porcentaje (0–100). */
  ivaPct: number;
  /** Descuento en porcentaje (0–100). */
  descuentoPct: number;
  formaPago: string;
  tiempoEntregaDias: number;
  garantia: string;
  validezDias: number;
  /** Soporte de la cotización (nombre del archivo adjunto, simulado). */
  soporte?: string | null;
  fecha: string;
  usuario: string;
}

export type DatosOferta = Omit<Oferta, 'id' | 'requerimientoId' | 'fecha' | 'usuario' | 'soporte' | 'valorUnitario'> & { valorUnitario?: number } & { soporte?: string | null };
