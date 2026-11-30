export type CodigoServicio =
  | 'VALIDACION'
  | 'PRODUCTO_FUERA_ALCANCE'
  | 'ESTADO_INVALIDO'
  | 'NO_ENCONTRADO'
  | 'ROL_NO_AUTORIZADO'
  | 'TIPO_COMPRA_REQUERIDO'
  | 'OBSERVACION_REQUERIDA'
  | 'ARCHIVO_NO_PERMITIDO'
  | 'ARCHIVO_EXCEDE_TAMANO';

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
