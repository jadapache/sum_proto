export type CodigoServicio =
  | 'VALIDACION'
  | 'PRODUCTO_FUERA_ALCANCE'
  | 'ESTADO_INVALIDO'
  | 'NO_ENCONTRADO'
  | 'ROL_NO_AUTORIZADO'
  | 'TIPO_COMPRA_REQUERIDO'
  | 'OBSERVACION_REQUERIDA'
  | 'ARCHIVO_NO_PERMITIDO'
  | 'ARCHIVO_EXCEDE_TAMANO'
  | 'PROVEEDOR_NO_INVITADO'
  | 'SIN_OFERTAS'
  | 'INVIMA_VENCIDO'
  | 'UDI_REQUERIDO'
  | 'DOCUMENTACION_INCOMPLETA'
  | 'JUSTIFICACION_REQUERIDA'
  | 'CODIGO_DUPLICADO'
  | 'PRECONDICION_NO_CUMPLIDA';

/** Error de servicio con `code` (A24/A25). */
export class ServicioError extends Error {
  constructor(
    readonly code: CodigoServicio,
    message: string,
    readonly campos?: string[]
  ) {
    super(message);
    this.name = 'ServicioError';
  }
}
