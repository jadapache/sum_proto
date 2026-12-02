import { ACTOR_NOMBRE, ActorId, Etapa } from '../models/enums';
import { EtapasRequerimiento } from './etapas-requerimiento';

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
  /** Versión de una línea: «A la espera de firma del Especialista», o el cierre. */
  resumen: string;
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
  cancelada?: boolean;
}

const SUM = 'Suministros';
const REQ = 'Requisiciones';

/**
 * Mensaje guía según el estado del requerimiento (A16): indica la siguiente etapa y la opción del menú
 * donde continuar. Función pura; la navegación programática entre pantallas queda fuera (Q-032).
 */
export function guiaEtapa(estado: Etapa, ctx: ContextoGuia): GuiaEtapa {
  const actores = EtapasRequerimiento.actorPendiente(estado, ctx.nivelAprobacionActual);
  const g = (mensaje: string, siguiente: string, opcion: OpcionMenu | null, cierre = false, accion = ''): GuiaEtapa => ({
    mensaje,
    resumen: cierre
      ? mensaje
      : actores.length && !actores.every((x) => ACTOR_NOMBRE[x] === 'Sistema')
        ? `A la espera de ${accion ? accion + ' ' : ''}${actores.map((a) => ACTOR_NOMBRE[a]).join(' / ')}`
        : 'En proceso por el sistema',
    siguiente, actores, opcion, cierre
  });

  if (ctx.cancelada) return g('La solicitud fue cancelada por el Servicio; no tiene más etapas.', 'Cancelada', null, true);

  switch (estado) {
    case 'BORRADOR':
      return g('Completa los datos de la solicitud y envíala.', 'Envío de la solicitud', { ruta: `${SUM} › Compras › Crear Requisición` });
    case 'ENVIADO':
      return g('El sistema está registrando la solicitud; pasará solo a firmas.', 'Evaluación de existencia', null);
    case 'PENDIENTE_APROBACION': {
      const n = ctx.nivelAprobacionActual;
      const firmante = n === 2 ? 'el Jefe del Servicio' : n === 3 ? 'Gerencia' : n === 4 ? 'el Analista Junior de Calidad' : 'el Especialista';
      return g(`Espera la firma de ${firmante}.`, `Firma (nivel ${n ?? 1} de 4)`, { ruta: `${SUM} › Aprobar solicitud` }, false, 'firma del');
    }
    case 'APROBADO':
      return ctx.tipoCompraId == null
        ? g('Compras debe asignar el tipo de compra y, con la Coord. de Planeación, verificar la solicitud.', 'Tipo de compra', { ruta: `${REQ} › Tipo de Compra` })
        : g('Compras y la Coord. de Planeación e Insumos Médicos deben verificar la solicitud (existencias y homólogo).', 'Verificación', { ruta: `${SUM} › Revisión de solicitudes` });
    case 'VERIFICADO':
      return g('Verificada: Compras puede enviar la solicitud de cotización (RFQ) a los proveedores.', 'Envío de la RFQ', { ruta: `${SUM} › Cotizaciones`, pestana: 'RFQ' });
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
      return g('Existencias confirmadas con el servicio; no requiere compra.', 'Recibido', null, true);
  }
}
