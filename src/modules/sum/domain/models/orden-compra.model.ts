import { SedeId } from './enums';

export type EstadoOrdenCompra = 'BORRADOR' | 'EMITIDA';

/**
 * A19 OrdenCompra (hereda REQ-ID, insumo, cantidad, proveedor y valor adjudicado, RULE-017). WI-043: una OC creada desde el
 * menú sin requerimiento («Sin solicitud») no tiene REQ-ID y su origen es `INDEPENDIENTE`.
 */
export interface LineaOC {
  productoId: number;
  insumo: string;
  cantidad: number;
  cantidadRecibida: number;
  valorUnitario: number;
}

/**
 * Líneas de la OC (WI-024): `lineas` cuando trae varios insumos; en una OC de un solo insumo (o anterior al WI-024) se arma
 * desde los campos de resumen de la propia OC.
 */
export function lineasDeOc(oc: Pick<OrdenCompra, 'lineas' | 'productoId' | 'insumo' | 'cantidad' | 'cantidadRecibida' | 'valorUnitario'>): LineaOC[] {
  return oc.lineas?.length
    ? oc.lineas
    : [{ productoId: oc.productoId, insumo: oc.insumo, cantidad: oc.cantidad, cantidadRecibida: oc.cantidadRecibida, valorUnitario: oc.valorUnitario }];
}

export interface OrdenCompra {
  id: string;
  /** Entero autoincremental (como texto); se asigna al emitir. */
  numero: string | null;
  requerimientoId: string | null;
  requerimientoNumero: string | null;
  /** Resumen: producto e insumo de la primera línea, cantidad y recibido sumados de todas las líneas. */
  productoId: number;
  insumo: string;
  cantidad: number;
  cantidadRecibida: number;
  proveedorId: number;
  valorUnitario: number;
  /** Detalle por línea; solo cuando la OC trae varios insumos (WI-024). Usa `lineasDeOc` para leerlo. */
  lineas?: LineaOC[];
  ivaPct: number;
  /** Valor total adjudicado: unitario × cantidad con IVA y descuento. */
  valorTotal: number;
  estado: EstadoOrdenCompra;
  /** Origen del proveedor y del valor: la adjudicación del comparativo o el homólogo confirmado en En Revisión. */
  origen?: 'ADJUDICACION' | 'HOMOLOGO' | 'INDEPENDIENTE';
  sedeEntregaId: SedeId | null;
  direccionEntrega: string | null;
  /** Ubicación de entrega (nombre) elegida al emitir; se imprime en la nota del PDF. */
  ubicacionEntrega?: string | null;
  modalidadPago: string | null;
  usuario: string;
  fecha: string;
}

/** Línea editada de una OC en borrador: `valorUnitario` solo se exige en los insumos agregados. */
export interface LineaEdicionOc { productoId: number; cantidad: number; valorUnitario?: number }

/** Proveedor y valor que Compras fija cuando la OC sale por homólogo (sin cotización ni adjudicación). */
export interface DatosHomologoOC {
  proveedorId: number;
  valorUnitario: number;
  ivaPct: number;
}

/** Línea de la OC sin requerimiento: producto con código activo, cantidad y valor unitario. */
export interface LineaOcIndependiente {
  productoId: number | null;
  cantidad: number | null;
  valorUnitario: number | null;
}

/** OC sin requerimiento (WI-043; varias líneas en WI-024): Compras elige proveedor y los insumos de la orden. */
export interface DatosOcIndependiente {
  proveedorId: number | null;
  ivaPct: number;
  lineas: LineaOcIndependiente[];
}

/** Datos de entrega y pago obligatorios para emitir (RULE-020). */
export interface ParametrosOC {
  sedeEntregaId: SedeId;
  direccionEntrega: string;
  modalidadPago: string;
  /** Ubicación de entrega elegida al generar la OC; sale en la nota del PDF. */
  ubicacionEntrega?: string;
  /** El usuario entendió la alerta de «OC existente» y decide emitir igual; queda registrado en la bitácora. */
  reconocerDuplicidad?: boolean;
}

/** OC abierta del mismo producto que bloquea la emisión (RULE-019, `OC_DUPLICADA`): fila del modal del tablero. */
export interface DetalleOcDuplicada {
  /** Id interno de la OC previa, para «Ver orden existente». */
  ocId: string;
  ocNumero: string;
  proveedor: string;
  /** Fecha de emisión `AAAA-MM-DD`. */
  fecha: string;
  pedida: number;
  saldo: number;
}

/**
 * Estados "abiertos" de una OC para la duplicidad: PROPUESTO (Q-007 abierta). Una OC EMITIDA con saldo
 * pendiente de recepción cuenta como abierta.
 */
export const ESTADOS_OC_ABIERTOS: readonly EstadoOrdenCompra[] = ['EMITIDA'];

/** Modalidades de pago PROVISIONALES (Q-022 abierta). */
export const MODALIDADES_PAGO: readonly string[] = ['Contado', 'Crédito 30 días', 'Crédito 60 días', 'Crédito 90 días'];

/** Dirección y horario de recepción por sede (DATOS MOCK, D-002; HIC según el tablero OrdenCompra). */
export const SEDES_ENTREGA: Record<SedeId, { nombre: string; direccion: string; horario: string }> = {
  HIC: { nombre: 'Hospital Internacional de Colombia', direccion: 'Calle 155A # 23-58, Piedecuesta', horario: 'Lun–Vie 7:00 a.m. – 4:00 p.m.' },
  ICV: { nombre: 'Instituto del Corazón de Bucaramanga', direccion: 'Calle 155A # 23-09, Floridablanca', horario: 'Lun–Vie 7:00 a.m. – 3:00 p.m.' },
  IMAP: { nombre: 'IMAP', direccion: 'Carrera 5 # 12-30, Bucaramanga', horario: 'Lun–Sáb 7:00 a.m. – 12:00 m.' },
  COM: { nombre: 'Comercializadora', direccion: 'Zona Franca, Bodega 4, Piedecuesta', horario: 'Lun–Vie 8:00 a.m. – 5:00 p.m.' }
};

/**
 * OC abierta de demostración (sección 6 del plan, «OC del 16»): OC 12 de MedEquip del Pacífico S.A. del 2026-11-28 por
 * 20 catéteres venosos centrales 7 Fr con saldo 10, para demostrar la duplicidad bloqueante. El requerimiento 4, el
 * valor unitario y la modalidad de pago son datos de demo inventados.
 */
export const OC_ABIERTAS_DEMO: readonly OrdenCompra[] = [
  {
    id: 'oc-demo-12', numero: '12', requerimientoId: 'demo-req-4', requerimientoNumero: '4', productoId: 1003,
    insumo: 'Catéter venoso central 7 Fr', cantidad: 20, cantidadRecibida: 10, proveedorId: 5, valorUnitario: 216000, ivaPct: 19,
    valorTotal: 5140800, estado: 'EMITIDA', origen: 'ADJUDICACION', sedeEntregaId: 'HIC',
    direccionEntrega: 'Calle 155A # 23-58, Piedecuesta', modalidadPago: 'Crédito 30 días', usuario: 'compras3', fecha: '2026-11-28T10:00:00.000Z'
  }
];
