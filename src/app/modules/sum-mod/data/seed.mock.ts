/**
 * DATOS MOCK (D-002, A29). Valores ficticios para demo; NO provienen del legado ni lo representan
 * (Q-003 pendiente). Reemplazables por un export puntual de solo lectura.
 */
import { ActorId, SedeId } from '../models/enums';
import { NivelAprobacionConfig } from '../models/requerimiento.model';

export interface Ubicacion { id: number; nombre: string; sedeId: SedeId }
export interface Prioridad { id: number; nombre: string }
export interface Presentacion { id: number; nombre: string }
/** Solo insumos médicos (IdProductoTipo = 3, RULE-024). */
export interface ProductoMock { id: number; codigo: string; nombre: string; tipoProducto: number; activo: boolean; presentacionId: number }
export interface StockBodega { productoId: number; bodegaId: string; sedeId: SedeId; existencia: number; minimo: number }
export interface AntecedenteCompra { productoId: number; fecha: string; proveedor: string; valorUnitario: number; ocNumero: string }
export interface UsuarioMock { usuario: string; nombre: string; actor: ActorId; ubicacionId: number | null }

export const UBICACIONES: Ubicacion[] = [
  { id: 1, nombre: 'Cirugía', sedeId: 'HIC' },
  { id: 2, nombre: 'Urgencias', sedeId: 'HIC' },
  { id: 3, nombre: 'UCI Adultos', sedeId: 'ICV' },
  { id: 4, nombre: 'Consulta Externa', sedeId: 'IMAP' }
];

export const PRIORIDADES: Prioridad[] = [
  { id: 1, nombre: 'Alta' },
  { id: 2, nombre: 'Media' },
  { id: 3, nombre: 'Baja' }
];

export const PRESENTACIONES: Presentacion[] = [
  { id: 1, nombre: 'Unidad' },
  { id: 2, nombre: 'Caja x 50' },
  { id: 3, nombre: 'Caja x 100' }
];

export const PRODUCTOS: ProductoMock[] = [
  { id: 1001, codigo: 'INS-0001', nombre: 'Guantes de nitrilo talla M', tipoProducto: 3, activo: true, presentacionId: 3 },
  { id: 1002, codigo: 'INS-0002', nombre: 'Jeringa desechable 10 ml', tipoProducto: 3, activo: true, presentacionId: 2 },
  { id: 1003, codigo: 'INS-0003', nombre: 'Catéter venoso central 7 Fr', tipoProducto: 3, activo: true, presentacionId: 1 },
  { id: 1004, codigo: 'INS-0004', nombre: 'Sutura Vicryl 3-0', tipoProducto: 3, activo: true, presentacionId: 2 },
  // Fuera de alcance a propósito para probar RULE-024 (medicamento, tipo ≠ 3)
  { id: 2001, codigo: 'MED-0001', nombre: 'Paracetamol 500 mg', tipoProducto: 1, activo: true, presentacionId: 2 }
];

export const STOCK: StockBodega[] = [
  { productoId: 1001, bodegaId: 'CSH-ALM', sedeId: 'HIC', existencia: 500, minimo: 100 },
  { productoId: 1002, bodegaId: 'CSH-ALM', sedeId: 'HIC', existencia: 40, minimo: 60 },
  { productoId: 1003, bodegaId: 'CSH-ALM', sedeId: 'HIC', existencia: 0, minimo: 5 },
  { productoId: 1004, bodegaId: 'ICV-ALM', sedeId: 'ICV', existencia: 25, minimo: 10 }
];

export const ANTECEDENTES: AntecedenteCompra[] = [
  { productoId: 1002, fecha: '2026-09-12', proveedor: 'Proveedor Demo A', valorUnitario: 850, ocNumero: 'OC-DEMO-0101' },
  { productoId: 1003, fecha: '2026-08-03', proveedor: 'Proveedor Demo B', valorUnitario: 145000, ocNumero: 'OC-DEMO-0087' }
];

/** Un usuario por actor para la demo multi-rol (A14). */
export const USUARIOS: UsuarioMock[] = [
  { usuario: 'solicitante', nombre: 'Servicio solicitante (demo)', actor: 'ACT-01', ubicacionId: 1 },
  { usuario: 'bodega', nombre: 'Bodega/Almacén (demo)', actor: 'ACT-02', ubicacionId: null },
  { usuario: 'cda', nombre: 'Profesional Junior CDA (demo)', actor: 'ACT-03', ubicacionId: null },
  { usuario: 'gerencia', nombre: 'Gerencia (demo)', actor: 'ACT-04', ubicacionId: null },
  { usuario: 'compras', nombre: 'Auxiliar de Compras (demo)', actor: 'ACT-05', ubicacionId: null },
  { usuario: 'junior', nombre: 'Profesional Junior de Compras (demo)', actor: 'ACT-10', ubicacionId: null },
  { usuario: 'coordinacion', nombre: 'Coord. Planeación e Insumos Médicos (demo)', actor: 'ACT-11', ubicacionId: null },
  { usuario: 'especialista', nombre: 'Especialista (demo)', actor: 'ACT-12', ubicacionId: null },
  { usuario: 'codigos', nombre: 'Analista de Códigos (demo)', actor: 'ACT-06', ubicacionId: null },
  { usuario: 'direccion', nombre: 'Dirección/Presidencia (demo)', actor: 'ACT-09', ubicacionId: null }
];

/** RULE-004/029 + D-005: niveles 1–2 activos; adicionales inactivos por defecto. */
export const NIVELES_APROBACION: NivelAprobacionConfig[] = [
  { nivel: 1, nombre: 'Visto bueno CDA', rol: 'ACT-03', menuId: 'mnu_sum_proc_soli_vsol', activo: true, condicion: null },
  { nivel: 2, nombre: 'Aprobar solicitud (Gerencia)', rol: 'ACT-04', menuId: 'mnu_sum_proc_soli_asol', activo: true, condicion: null },
  // Niveles adicionales de Requisiciones (RULE-029, Q-027): inactivos por defecto. El ORDEN 3..6 es PROPUESTO.
  { nivel: 3, nombre: 'PreAprobación', rol: 'ACT-09', menuId: 'mnu_req_proc_pap', activo: false, condicion: null },
  { nivel: 4, nombre: 'V.B. Dirección/Gerencia', rol: 'ACT-09', menuId: 'mnu_req_proc_vod', activo: false, condicion: null },
  { nivel: 5, nombre: 'Aprobación Presidencia', rol: 'ACT-09', menuId: 'mnu_req_proc_apd', activo: false, condicion: null },
  { nivel: 6, nombre: 'V.B. Costos y Presupuesto', rol: 'ACT-09', menuId: 'mnu_req_proc_vibo', activo: false, condicion: null }
];

/**
 * Catálogo PROVISIONAL de tipos de compra (Q-031 abierta: no se conocen los valores reales ni su
 * efecto en el flujo). Valores ficticios; no tienen efecto más allá de ser obligatorios antes de la RFQ (RULE-030).
 */
export interface TipoCompra { id: number; nombre: string }
export const TIPOS_COMPRA: TipoCompra[] = [
  { id: 1, nombre: 'Compra directa (provisional)' },
  { id: 2, nombre: 'Cotización con proveedores (provisional)' },
  { id: 3, nombre: 'Compra urgente (provisional)' }
];
