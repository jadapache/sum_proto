/** Tipo de descuento (bloque 4 del formulario, RULE-EMB-013): define el nivel de prelación. */
export type TipoDescuento = 'ALIMENTOS' | 'RETENCION' | 'EMBARGO_JUDICIAL';

/** Forma de calcular la cuota: lo que diga el documento (RULE-EMB-123). */
export type FormulaDescuento = 'CUOTA_FIJA' | 'PORCENTAJE' | 'QUINTA_PARTE';

/** Estados de la medida (RULE-EMB-098). «En revisión» es el inicial: la Prof. Nómina la aprueba y recién ahí pasa a «Nuevo», «En cola» o «Pendiente por tercero».  «Vuelve a llegar» no es un estado: es un reenvío sin efecto. */
export type EstadoMedida =
  | 'EN_REVISION'
  | 'NUEVO'
  | 'EN_COLA'
  | 'PENDIENTE_TERCERO'
  | 'NO_LIQUIDAR'
  | 'SUSPENDIDO'
  | 'SUSPENDIDO_INSOLVENCIA'
  | 'LEVANTADO'
  | 'TERMINADO';

export type TipoContrato = 'INDEFINIDO' | 'FIJO' | 'OBRA_LABOR' | 'APRENDIZ' | 'PRACTICANTE';

export const ETIQUETA_CONTRATO: Record<TipoContrato, string> = {
  INDEFINIDO: 'Término indefinido',
  FIJO: 'Término fijo',
  OBRA_LABOR: 'Obra o labor',
  APRENDIZ: 'Aprendiz',
  PRACTICANTE: 'Practicante',
};

export interface Colaborador {
  cedula: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  tipoContrato: TipoContrato;
  activo: boolean;
  /** Empresa a la que está vinculado (aparece en la notificación). */
  empresa?: string;
  /** Correo institucional, al que se envía la notificación de la medida. */
  correo?: string;
  /** Solo cuando el colaborador está retirado. */
  fechaRetiro?: string;
}

/** Tercero del maestro: juzgado, entidad o cooperativa a la que se consigna. */
export interface Tercero {
  id: string;
  nit: string;
  nombre: string;
  /** Cuenta judicial del despacho en el Banco Agrario (11 o 12 dígitos); vive en el maestro y no se digita por oficio (RULE-EMB-111). */
  cuentaJudicial?: string;
  /** Oficina de destino de 4 dígitos, de la lista de cuentas judiciales activas que publica el banco (RULE-EMB-075). */
  oficinaDestino?: string;
  /** Correo de la entidad al que se envían la relación de retenciones y los oficios. */
  correo?: string;
}

/** Tipos de identificación que acepta el archivo del banco. */
export type TipoIdBanco = 'CC' | 'CE' | 'NIT' | 'TI' | 'PASAPORTE';

/** Datos de la medida que exige el archivo plano del Banco Agrario (embargos judiciales y alimentos). */
export interface DatosBanco {
  /** Radicado del proceso: 23 dígitos (despacho 12 + año 4 + expediente 5 + 2 de solicitudes; RULE-EMB-094). */
  radicado: string;
  demandanteTipoId: TipoIdBanco;
  demandanteId: string;
  demandanteApellidos: string;
  demandanteNombres: string;
}

export type TipoTercero = 'JUZGADO' | 'COOPERATIVA' | 'ENTIDAD';

export const ETIQUETA_TIPO_TERCERO: Record<TipoTercero, string> = {
  JUZGADO: 'Juzgado',
  COOPERATIVA: 'Cooperativa o fondo',
  ENTIDAD: 'Otra entidad',
};

/** Solicitud a Contabilidad para crear un tercero que no está en el maestro (CAP-EMB-08). */
export interface SolicitudTercero {
  nombre: string;
  nit: string;
  tipo: TipoTercero;
  observaciones: string;
}

/** Datos de la cuenta del beneficiario: solo en embargos por alimentos (RULE-EMB-095). */
export interface CuentaBeneficiario {
  banco: string;
  numeroCuenta: string;
}

/** Notificación enviada al colaborador desde el sistema (RULE-EMB-016). */
export interface NotificacionMedida {
  fecha: string;
  usuario: string;
  correo: string;
  asunto: string;
  cuerpo: string;
}

/** Revisión de calidad aprobada por la profesional de nómina antes de liquidar (CAP-EMB-05). */
export interface RevisionMedida {
  fecha: string;
  usuario: string;
  observaciones: string;
}

/** Prestaciones que la solicitud nombra expresamente (RULE-EMB-141); se elige por medida. */
export type PrestacionMedida = 'PRIMA' | 'CESANTIAS' | 'INTERESES_CESANTIAS' | 'VACACIONES';

/** PDF del oficio recibido que adjunta el auxiliar al crear la medida (simulado: el binario vive en el almacén de documentos). */
export interface DocumentoMedida {
  nombre: string;
  tamano: number;
}

export interface Medida {
  /** PDF del documento recibido; la Prof. Nómina lo previsualiza al revisar. */
  documento?: DocumentoMedida;
  /** Prestaciones afectadas por esta medida; vacío o ausente = solo nómina. */
  prestaciones?: PrestacionMedida[];
  /** Consecutivo interno e inmutable, cronológico (RULE-EMB-001 y 105). */
  id: string;
  /** Código de trazabilidad: fecha y hora de llegada; desempata medidas de igual jerarquía del mismo día. */
  codigoTrazabilidad: string;
  cedula: string;
  nombreColaborador: string;
  tipoContrato: TipoContrato;
  /** Null cuando el tercero aún no existe y se solicitó su creación a Contabilidad (CAP-EMB-08). */
  terceroId: string | null;
  terceroSolicitado?: string;
  /** Número de proceso o pagaré: asocia levantamientos y suspensiones a la medida correcta. */
  numeroPagare: string;
  tipoDescuento: TipoDescuento;
  formula: FormulaDescuento;
  /** Cuota en pesos, o porcentaje (0–100) según la fórmula; no aplica a la quinta parte. */
  valor: number | null;
  /** Tope de la medida; null = sin límite. */
  limite: number | null;
  saldo: number | null;
  afectaPrestaciones: boolean;
  cuentaBeneficiario?: CuentaBeneficiario;
  estado: EstadoMedida;
  fechaRecepcion: string;
  fechaRadicacion: string;
  observaciones: string;
  notificacion?: NotificacionMedida;
  revision?: RevisionMedida;
  /** Se captura al registrar o gestionar la medida; la usa el archivo del Banco Agrario. */
  datosBanco?: DatosBanco;
}

export const ETIQUETA_TIPO: Record<TipoDescuento, string> = {
  ALIMENTOS: 'Alimentos',
  RETENCION: 'Retención salarial',
  EMBARGO_JUDICIAL: 'Embargo judicial',
};

export const ETIQUETA_FORMULA: Record<FormulaDescuento, string> = {
  CUOTA_FIJA: 'Cuota fija',
  PORCENTAJE: 'Porcentaje',
  QUINTA_PARTE: 'Quinta parte',
};

export const ETIQUETA_ESTADO: Record<EstadoMedida, string> = {
  EN_REVISION: 'En revisión',
  NUEVO: 'Nuevo',
  EN_COLA: 'En cola',
  PENDIENTE_TERCERO: 'Pendiente por tercero',
  NO_LIQUIDAR: 'No liquidar',
  SUSPENDIDO: 'Suspendido',
  SUSPENDIDO_INSOLVENCIA: 'Suspendido por insolvencia',
  LEVANTADO: 'Levantado',
  TERMINADO: 'Terminado',
};
