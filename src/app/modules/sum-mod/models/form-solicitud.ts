import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento } from './enums';

/** Línea ya agregada al grid de insumos solicitados (R-DCS 101-01). */
export interface LineaForm {
  /** Texto para mostrar (código y nombre del producto, o la descripción del insumo nuevo). */
  texto: string;
  productoId: number | null;
  esNuevo: boolean;
  descripcionNuevo: string;
  presentacionId: number;
  cantidad: number;
  modalidadConsumo: ModalidadConsumo;
  especificaciones: string;
}

/** Estado del formulario Crear solicitud (no es un Requerimiento hasta que se guarda/envía). */
export interface FormSolicitud {
  ubicacionId: number;
  prioridadId: number;
  origen: OrigenRequerimiento;
  busqueda: string;
  productoId: number | null;
  esNuevo: boolean;
  descripcionNuevo: string;
  presentacionId: number;
  cantidad: number | null;
  modalidadConsumo: ModalidadConsumo | '';
  /** Marca y especificaciones de la línea en edición. */
  especificaciones: string;
  justificacion: string;
  impactoClinico: ImpactoClinico | '';
  /** Insumos ya agregados al grid; los campos de insumo de arriba son la línea que se está editando. */
  lineas: LineaForm[];
}

/** Autoguardado del formulario en el servicio de contexto (A22: guardar al cambiar cualquier campo). */
export interface BorradorFormulario {
  form: FormSolicitud;
  /** REQ en BORRADOR ya creado con "Guardar borrador", si existe. */
  borradorId: string | null;
}
