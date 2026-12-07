import { EstadoFlujo } from '../../domain/flujo-compras';

/** Colores del chip de estado (plan de rediseño, sección 3.1). */
export const ESTADO_CHIP: Record<EstadoFlujo, { fondo: string; texto: string }> = {
  PENDIENTE: { fondo: '#fff3cd', texto: '#7a4b05' },
  DEVUELTO: { fondo: '#ffe2c7', texto: '#9a3412' },
  RECHAZADO: { fondo: '#f8d7da', texto: '#b91c1c' },
  APROBADO: { fondo: '#d4edda', texto: '#166534' },
  ATENDIDO_SIN_COMPRA: { fondo: '#dff3ef', texto: '#0f5f52' },
  VERIFICADO: { fondo: '#e6e0f8', texto: '#4c3a99' },
  COTIZADO: { fondo: '#d7e5f2', texto: '#094e95' },
  ORDEN_COMPRA: { fondo: '#cdebf2', texto: '#0b5568' },
  CERRADO: { fondo: '#e3e8ee', texto: '#334155' }
};
