import { ActorId, EstadoRequerimiento } from '../models/enums';
import { RequerimientoStateMachine } from './requerimiento-state-machine';

/** Opción del menú donde continuar con el requerimiento (solo informativa: no abre pantallas, Q-032). */
export interface OpcionMenu {
  /** Módulo y opción, tal como aparecen en el menú lateral. */
  ruta: string;
  /** Pestaña o bloque dentro de la pantalla, si aplica. */
  pestana?: string;
}

export interface GuiaEtapa {
  /** Mensaje para el usuario. */
  mensaje: string;
  /** Siguiente etapa del proceso (o cierre). */
  siguiente: string;
  /** Actores a quienes corresponde actuar; vacío en estados terminales. */
  actores: readonly ActorId[];
  /** Dónde continuar; null cuando actúa el sistema o el requerimiento terminó. */
  opcion: OpcionMenu | null;
  /** true en estados terminales (mensaje de cierre). */
  cierre: boolean;
}

export interface ContextoGuia {
  tipoCompraId: number | null;
  nivelAprobacionActual: number | null;
  devuelto: boolean;
}

const SUM = 'Suministros';
const REQ = 'Requisiciones';

/**
 * Mensaje guía según el estado del requerimiento (A16): indica la siguiente etapa y la opción del menú
 * donde continuar. Función pura; la navegación programática entre pantallas queda fuera (Q-032).
 */
export function guiaEtapa(estado: EstadoRequerimiento, ctx: ContextoGuia): GuiaEtapa {
  const actores = RequerimientoStateMachine.actorPendiente(estado, ctx.nivelAprobacionActual);
  const g = (mensaje: string, siguiente: string, opcion: OpcionMenu | null, cierre = false): GuiaEtapa => ({
    mensaje, siguiente, actores, opcion, cierre
  });

  switch (estado) {
    case 'BORRADOR':
      return ctx.devuelto
        ? g('La solicitud fue devuelta: corrígela y vuelve a enviarla.', 'Corrección y reenvío', { ruta: `${REQ} › Actualizar Solicitudes Devueltas` })
        : g('Completa los datos de la solicitud y envíala.', 'Envío de la solicitud', { ruta: `${SUM} › Crear solicitud` });
    case 'ENVIADO':
      return g('El sistema está evaluando la existencia; pasará solo a despacho o a aprobación.', 'Evaluación de existencia', null);
    case 'EN_DESPACHO':
      return g('Hay existencia: Bodega debe despachar la solicitud.', 'Despacho', { ruta: `${SUM} › Transacciones de inventario`, pestana: 'Despacho' });
    case 'PENDIENTE_APROBACION': {
      const n = ctx.nivelAprobacionActual;
      if (n === 2) return g('Espera la aprobación de Gerencia.', 'Aprobación (nivel 2)', { ruta: `${SUM} › Aprobar solicitud` });
      if (n != null && n > 2) return g(`Espera la firma del nivel ${n}.`, `Aprobación (nivel ${n})`, { ruta: `${REQ} › opciones de aprobación del nivel ${n}` });
      return g('Espera el visto bueno del Profesional Junior de Compras.', 'Visto bueno (nivel 1)', { ruta: `${SUM} › Visto bueno solicitudes` });
    }
    case 'APROBADO':
      return ctx.tipoCompraId == null
        ? g('Compras debe asignar el tipo de compra antes de enviar la RFQ.', 'Tipo de compra', { ruta: `${REQ} › Tipo de Compra` })
        : g('Compras puede enviar la solicitud de cotización (RFQ) a los proveedores.', 'Envío de la RFQ', { ruta: `${SUM} › Cotizaciones`, pestana: 'RFQ' });
    case 'EN_COTIZACION':
      return g('Registra las ofertas de los proveedores invitados y cierra la recepción.', 'Registro de ofertas', { ruta: `${SUM} › Cotizaciones`, pestana: 'Ofertas' });
    case 'EN_VALIDACION_TECNICA':
      return g('Insumo nuevo: el Auxiliar de Compras carga la documentación sanitaria y el Servicio solicitante otorga el aval.', 'Validación técnica y aval', { ruta: `${SUM} › Cotizaciones`, pestana: 'Validación técnica' });
    case 'EN_COMPARATIVO':
      return g('Compara las ofertas y selecciona la adjudicada.', 'Comparativo y adjudicación', { ruta: `${SUM} › Cotizaciones`, pestana: 'Comparativo' });
    case 'PENDIENTE_APROB_SOBRECOSTO':
      return g('Se seleccionó una oferta de mayor valor: Gerencia debe aprobar el sobrecosto.', 'Aprobación de sobrecosto', { ruta: `${SUM} › Aprobar solicitud`, pestana: 'Sobrecosto' });
    case 'ADJUDICADO':
      return g('Adjudicado: continúa para crear el código (insumo nuevo) o asociar el proveedor.', 'Catalogación o asociación de proveedor', { ruta: `${SUM} › Actualiza productos` });
    case 'EN_CATALOGACION':
      return g('El Auxiliar de Compras debe crear el código del insumo.', 'Creación del código', { ruta: `${SUM} › Actualiza productos` });
    case 'EN_ORDEN_COMPRA':
      return g('Compras debe preparar y emitir la orden de compra.', 'Emisión de la OC', { ruta: `${SUM} › Orden de compra` });
    case 'OC_EMITIDA':
      return g('La OC está emitida: envíala al proveedor.', 'Envío de la OC', { ruta: `${SUM} › Orden de compra`, pestana: 'Envío de órdenes de compra' });
    case 'ERROR_ENVIO':
      return g('El envío de la OC falló: reenvíala manualmente.', 'Reenvío de la OC', { ruta: `${SUM} › Orden de compra`, pestana: 'Envío de órdenes de compra' });
    case 'OC_ENVIADA':
      return g('La OC fue enviada: Bodega debe registrar la recepción de la mercancía.', 'Recepción', { ruta: `${SUM} › Transacciones de inventario`, pestana: 'Recepción' });
    case 'RECEPCION_PARCIAL':
      return g('Recepción parcial: Bodega debe registrar el saldo pendiente.', 'Recepción del saldo', { ruta: `${SUM} › Transacciones de inventario`, pestana: 'Recepción' });
    case 'CERRADO':
      return g('Ciclo completo: el requerimiento se cerró por recepción total.', 'Cerrado', null, true);
    case 'ATENDIDO':
      return g('Atendido por despacho de bodega; no requiere compra.', 'Atendido', null, true);
    case 'RECHAZADO':
      return g('El requerimiento fue rechazado; no tiene más etapas.', 'Rechazado', null, true);
    case 'CANCELADO':
      return g('El requerimiento fue cancelado; no tiene más etapas.', 'Cancelado', null, true);
  }
}
