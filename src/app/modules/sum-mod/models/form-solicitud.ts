import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento, TipoProductoSolicitud } from './enums';

/** Fila de la grilla de insumos solicitados (R-DCS 101-01), editable directamente en el formulario. */
export interface LineaForm {
  /** Texto del buscador (código — nombre del producto elegido, o lo que se está escribiendo). */
  busqueda: string;
  productoId: number | null;
  esNuevo: boolean;
  descripcionNuevo: string;
  presentacionId: number;
  cantidad: number | null;
  modalidadConsumo: ModalidadConsumo | '';
  /** Marca y especificaciones. */
  especificaciones: string;
}

export function lineaVacia(): LineaForm {
  return { busqueda: '', productoId: null, esNuevo: false, descripcionNuevo: '', presentacionId: 1, cantidad: null, modalidadConsumo: '', especificaciones: '' };
}

/** Estado del formulario Crear solicitud (no es un Requerimiento hasta que se guarda/envía). */
export interface FormSolicitud {
  ubicacionId: number;
  prioridadId: number;
  origen: OrigenRequerimiento;
  tipoProducto: TipoProductoSolicitud;
  /** Número de la atención del paciente (solo con observación Cirugía). */
  numeroAtencion: string;
  justificacion: string;
  impactoClinico: ImpactoClinico | '';
  /** Filas de la grilla; siempre queda una fila vacía al final para seguir agregando. */
  lineas: LineaForm[];
}

/** Autoguardado del formulario en el servicio de contexto (A22: guardar al cambiar cualquier campo). */
export interface BorradorFormulario {
  form: FormSolicitud;
  /** REQ en BORRADOR ya creado con "Guardar borrador", si existe. */
  borradorId: string | null;
}
