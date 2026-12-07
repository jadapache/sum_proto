import { SedeId } from './enums';

export type EstadoOrdenCompra = 'BORRADOR' | 'EMITIDA';

/** A19 OrdenCompra (hereda REQ-ID, insumo, cantidad, proveedor y valor adjudicado, RULE-017). */
export interface OrdenCompra {
  id: string;
  /** Entero autoincremental (como texto); se asigna al emitir. */
  numero: string | null;
  requerimientoId: string;
  requerimientoNumero: string;
  productoId: number;
  insumo: string;
  cantidad: number;
  cantidadRecibida: number;
  proveedorId: number;
  valorUnitario: number;
  ivaPct: number;
  /** Valor total adjudicado: unitario × cantidad con IVA y descuento. */
  valorTotal: number;
  estado: EstadoOrdenCompra;
  /** Origen del proveedor y del valor: la adjudicación del comparativo o el homólogo confirmado en En Revisión. */
  origen?: 'ADJUDICACION' | 'HOMOLOGO';
  sedeEntregaId: SedeId | null;
  direccionEntrega: string | null;
  modalidadPago: string | null;
  usuario: string;
  fecha: string;
}

/** Proveedor y valor que Compras fija cuando la OC sale por homólogo (sin cotización ni adjudicación). */
export interface DatosHomologoOC {
  proveedorId: number;
  valorUnitario: number;
  ivaPct: number;
}

/** Datos de entrega y pago obligatorios para emitir (RULE-020). */
export interface ParametrosOC {
  sedeEntregaId: SedeId;
  direccionEntrega: string;
  modalidadPago: string;
}

/** Detalle del bloqueo por duplicidad que muestra el modal (RULE-019). */
export interface DetalleOcDuplicada {
  ocNumero: string;
  proveedor: string;
  cantidadOrdenada: number;
  cantidadPendiente: number;
  sedeId: SedeId;
}

/** OC abierta (pendiente de recepción). */
export interface OcAbierta extends DetalleOcDuplicada {
  productoId: number;
}

/**
 * Estados "abiertos" de una OC para la duplicidad: PROPUESTO (Q-007 abierta). Una OC EMITIDA con saldo
 * pendiente de recepción cuenta como abierta.
 */
export const ESTADOS_OC_ABIERTOS: readonly EstadoOrdenCompra[] = ['EMITIDA'];

/** Modalidades de pago PROVISIONALES (Q-022 abierta). */
export const MODALIDADES_PAGO: readonly string[] = ['Contado', 'Crédito 30 días', 'Crédito 60 días', 'Crédito 90 días'];

/** Dirección y horario de recepción por sede (DATOS MOCK, D-002). */
export const SEDES_ENTREGA: Record<SedeId, { nombre: string; direccion: string; horario: string }> = {
  HIC: { nombre: 'Hospital Internacional de Colombia', direccion: 'Calle 155A # 23-58, Piedecuesta', horario: 'Lun-Vie 7:00-16:00' },
  ICV: { nombre: 'Instituto del Corazón de Bucaramanga', direccion: 'Calle 155A # 23-09, Floridablanca', horario: 'Lun-Vie 7:00-15:00' },
  IMAP: { nombre: 'IMAP', direccion: 'Carrera 5 # 12-30, Bucaramanga', horario: 'Lun-Sáb 7:00-12:00' },
  COM: { nombre: 'Comercializadora', direccion: 'Zona Franca, Bodega 4, Piedecuesta', horario: 'Lun-Vie 8:00-17:00' }
};

/** OC abierta de demostración (para demostrar RULE-019): Sutura Vicryl 3-0 en HIC. */
export const OC_ABIERTAS_DEMO: OcAbierta[] = [
  { productoId: 1004, ocNumero: 'OC-DEMO-0150', proveedor: 'Proveedor Demo C', cantidadOrdenada: 100, cantidadPendiente: 60, sedeId: 'HIC' }
];
