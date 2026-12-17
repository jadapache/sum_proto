import { NivelRiesgo } from './documentacion-sanitaria.model';
import { SedeId } from './enums';

/** Soportes técnicos y sanitarios que exige la creación de un código (WI-039, tablero Codigo). */
export type SoporteCodigo = 'FICHA_TECNICA' | 'REGISTRO_INVIMA' | 'CODIGO_UDI' | 'AVAL_TECNICO';

export const SOPORTES_CODIGO: readonly { id: SoporteCodigo; nombre: string }[] = [
  { id: 'FICHA_TECNICA', nombre: 'Ficha técnica' },
  { id: 'REGISTRO_INVIMA', nombre: 'Registro INVIMA' },
  { id: 'CODIGO_UDI', nombre: 'Código UDI' },
  { id: 'AVAL_TECNICO', nombre: 'Aval técnico del servicio solicitante' }
];

/** Nombre del archivo (o número de registro) de cada soporte; `null` = falta el soporte. */
export type SoportesSolicitud = Record<SoporteCodigo, string | null>;

/** Estados de la solicitud (decisión del usuario, WI-039): Devuelta espera que el auxiliar complete y reenvíe. */
export type EstadoSolicitudCodigo = 'PENDIENTE' | 'DEVUELTA' | 'CREADA';

/** Observación con la que Tablas Básicas devuelve la solicitud al auxiliar (pasa a Devuelta). */
export interface DevolucionSolicitudCodigo {
  observacion: string;
  usuario: string;
  fecha: string;
}

/** Solicitud de creación de código de un producto nuevo (Auxiliar de Compras → Tablas Básicas). */
export interface SolicitudCodigo {
  id: string;
  /** ID visible: número del requerimiento que originó la solicitud. */
  numero: string;
  /** Requerimiento de origen; `null` en los datos demo sin requerimiento. */
  requerimientoId: string | null;
  /** Línea (insumo) del requerimiento a codificar (WI-024): cada insumo sin código tiene su solicitud; sin valor equivale a la primera. */
  lineaIndex?: number | null;
  producto: string;
  /** Tipo de producto tal como se muestra («Insumo médico», «Activo Fijo-Bien Devolutivo»…). */
  tipo: string;
  proveedorId: number | null;
  /** Proveedor adjudicado (nombre). */
  proveedor: string;
  solicitadoPor: string;
  /** yyyy-MM-dd */
  fecha: string;
  soportes: SoportesSolicitud;
  nivelRiesgo: NivelRiesgo | null;
  presentacionId: number | null;
  unidadMedida: string;
  estado: EstadoSolicitudCodigo;
  /** Última devolución pendiente de atender por el auxiliar; se limpia al reenviar. */
  devolucion: DevolucionSolicitudCodigo | null;
  /** Producto creado y sedes donde quedó activo (estado Creada). */
  productoId: number | null;
  sedes: SedeId[];
}

/** Datos del producto que el auxiliar diligencia al solicitar el código y Tablas Básicas puede corregir al revisarla. */
export interface DatosProductoSolicitud {
  nombre: string;
  tipo: string;
  nivelRiesgo: NivelRiesgo | null;
  presentacionId: number | null;
  unidadMedida: string;
}
/** Tipos de producto que se pueden elegir en la solicitud. */
export const TIPOS_SOLICITUD: readonly string[] = ['Insumo médico', 'Medicamento', 'Activo Fijo-Bien Devolutivo', 'Reactivo'];

/** Unidades de medida del código (lista del prototipo). */
export const UNIDADES_MEDIDA: readonly string[] = ['Unidad', 'Caja', 'Paquete', 'Frasco', 'Kit'];

/** Etiquetas de la clasificación de riesgo como las muestra el tablero («IIb»). */
export const ETIQUETA_RIESGO: Record<NivelRiesgo, string> = { I: 'I', IIA: 'IIa', IIB: 'IIb', III: 'III' };

export function soportesCargados(s: Pick<SolicitudCodigo, 'soportes'>): number {
  return SOPORTES_CODIGO.filter((x) => !!s.soportes[x.id]?.trim()).length;
}

export function soportesCompletos(s: Pick<SolicitudCodigo, 'soportes'>): boolean {
  return soportesCargados(s) === SOPORTES_CODIGO.length;
}

export const SOPORTES_VACIOS: SoportesSolicitud = { FICHA_TECNICA: null, REGISTRO_INVIMA: null, CODIGO_UDI: null, AVAL_TECNICO: null };
