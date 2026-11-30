import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento } from './enums';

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
  justificacion: string;
  impactoClinico: ImpactoClinico | '';
}

/** Autoguardado del formulario en el servicio de contexto (A22: guardar al cambiar cualquier campo). */
export interface BorradorFormulario {
  form: FormSolicitud;
  /** REQ en BORRADOR ya creado con "Guardar borrador", si existe. */
  borradorId: string | null;
}
