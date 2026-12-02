import type { AtencionPaciente } from '../data/seed.mock';
import {
  DecisionAprobacion,
  Etapa,
  ImpactoClinico,
  ModalidadConsumo,
  OrigenRequerimiento,
  TipoProductoSolicitud,
  SedeId,
  TipoAprobacion
} from './enums';
import { EstadoFlujo, MarcaCancelacion } from '../domain/flujo-compras';

/** A19: línea del requerimiento (formato R-DCS 101-01: una solicitud trae uno o varios insumos, D-014). */
export interface RequerimientoItem {
  productoId: number | null;
  descripcionNuevo: string | null;
  cantidad: number;
  presentacionId: number;
  modalidadConsumo: ModalidadConsumo;
  /** Marca y especificaciones del producto solicitado (R-DCS 101-01). */
  especificaciones?: string | null;
  /** Calculado: true si no hay productoId (RULE-007). */
  esNuevo: boolean;
}

export interface Requerimiento {
  id: string;
  /** REQ-AAAA-NNNNN (RULE-023). */
  numero: string;
  ubicacionId: number;
  sedeId: SedeId;
  prioridadId: number;
  origen: OrigenRequerimiento;
  /** Tipo de producto de la solicitud; sin valor equivale a Insumo (datos anteriores). */
  tipoProducto?: TipoProductoSolicitud;
  /** Atención del paciente vinculada cuando la observación es Cirugía (datos del paciente al momento de solicitar). */
  atencion?: AtencionPaciente | null;
  justificacion: string;
  impactoClinico: ImpactoClinico;
  /** Estado oficial: Solicitado, Aprobado, Verificado, Cotizado, Producto Creado, Orden de Compra o Recibido (D-014). */
  estado: EstadoFlujo;
  /** Paso interno dentro del estado (p. ej. comparativo, OC emitida). */
  etapa: Etapa;
  /** Marca de cierre por cancelación (solo el Servicio); no cambia el estado. */
  cancelacion: MarcaCancelacion | null;
  /** Insumos solicitados (grid del formato R-DCS 101-01); siempre al menos uno. */
  items: RequerimientoItem[];
  solicitanteUsuario: string;
  fechaRegistro: string;
  fechaModifica: string;
  /** Obligatorio antes de enviar RFQ (RULE-030). */
  tipoCompraId: number | null;
  /** Nivel de firma vigente mientras el estado es PENDIENTE_APROBACION. */
  nivelAprobacionActual: number | null;
}

export interface Aprobacion {
  requerimientoId: string;
  tipo: TipoAprobacion;
  nivel: number;
  rolRequerido: string;
  decision: DecisionAprobacion | null;
  observacion: string | null;
  usuario: string | null;
  fecha: string | null;
}

/** A19: NivelAprobacionConfig (RULE-029). */
export interface NivelAprobacionConfig {
  nivel: number;
  nombre: string;
  rol: string;
  menuId: string;
  activo: boolean;
  condicion: Record<string, unknown> | null;
}

/** A19: EventoTrazabilidad (RULE-023). */
export interface EventoTrazabilidad {
  id: string;
  requerimientoId: string;
  estadoAnterior: Etapa | null;
  estadoNuevo: Etapa;
  evento: string;
  transicionId: string | null;
  usuario: string;
  fecha: string;
  detalle: Record<string, unknown> | null;
}

/** A19: Expediente documental (D-006, RULE-025..028, RULE-031). */
export interface Expediente {
  requerimientoId: string;
  etapaActual: Etapa;
  actorPendienteRol: string | null;
  actorPendienteUsuario: string | null;
  desde: string;
}

export interface DocumentoExpediente {
  id: string;
  expedienteId: string;
  tipo: string;
  titulo: string;
  origen: 'MANUAL' | 'SISTEMA';
  entidadOrigen: string | null;
}

export interface VersionDocumento {
  documentoId: string;
  version: number;
  nombreArchivo: string;
  mime: 'application/pdf';
  /** Bytes; máximo 10.485.760 (RULE-031, D-008). */
  tamano: number;
  hashSha256: string;
  blobRef: string;
  autor: string;
  fecha: string;
  comentario: string | null;
}

export const MAX_TAMANO_PDF_BYTES = 10_485_760;
