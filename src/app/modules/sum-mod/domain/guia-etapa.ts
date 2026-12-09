import { ACTOR_NOMBRE, ActorId, Etapa } from '../models/enums';
import { EstadoFlujo } from './flujo-compras';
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
  nivelAprobacionActual: number | null;
  cancelada?: boolean;
}

const SUM = 'Suministros';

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
    case 'DEVUELTO':
      return g('El requerimiento fue devuelto con observaciones: corrígelo y reenvíalo.', 'Corrección y reenvío', { ruta: `${SUM} › Insumos › Requerimientos` });
    case 'RECHAZADO':
      return g('Gerencia rechazó el requerimiento; se cerró con el motivo registrado.', 'Rechazado', null, true);
    case 'BORRADOR':
      return g('Completa los datos de la solicitud y envíala.', 'Envío de la solicitud', { ruta: `${SUM} › Insumos › Requerimientos › Requerimiento` });
    case 'ENVIADO':
      return g('El sistema está registrando la solicitud; pasará solo a firmas.', 'Evaluación de existencia', null);
    case 'PENDIENTE_APROBACION': {
      const n = ctx.nivelAprobacionActual;
      const firmante = n === 2 ? 'el Jefe del Servicio' : n === 3 ? 'Gerencia' : 'el Especialista';
      return g(`Espera la firma de ${firmante}.`, `Firma (nivel ${n ?? 1} de 3)`, { ruta: `${SUM} › Aprobar solicitud` }, false, 'firma del');
    }
    case 'APROBADO':
      return g('Planeación valida por insumo: si hay homólogo o existencia que cubra, se atiende sin compra; si no, se decide cotizar.', 'Validación de Planeación', { ruta: `${SUM} › Insumos › Requerimientos` });
    case 'VERIFICADO':
      return g('Verificado: el Jefe de Compras asigna un auxiliar y este envía la solicitud de cotización (RFQ) a los proveedores.', 'Envío de la RFQ', { ruta: `${SUM} › Cotizaciones`, pestana: 'RFQ' });
    case 'EN_COTIZACION':
      return g('Registra las ofertas de los proveedores invitados y cierra la recepción.', 'Registro de ofertas', { ruta: `${SUM} › Cotizaciones`, pestana: 'Ofertas' });
    case 'EN_COMPARATIVO':
      return g('Compara las ofertas y selecciona la adjudicada (justificación si no es la de menor valor).', 'Comparativo y adjudicación', { ruta: `${SUM} › Cotizaciones`, pestana: 'Comparativo' });
    case 'ADJUDICADO':
      return g('Adjudicado: continúa para crear el código (insumo nuevo) o asociar el proveedor.', 'Catalogación o asociación de proveedor', { ruta: `${SUM} › Actualiza productos` });
    case 'EN_CATALOGACION':
      return g('Tablas Básicas debe crear y activar el código del insumo.', 'Creación del código', { ruta: `${SUM} › Actualiza productos` });
    case 'EN_ORDEN_COMPRA':
      return g('Compras debe preparar y emitir la orden de compra.', 'Emisión de la OC', { ruta: `${SUM} › Orden de compra` });
    case 'OC_EMITIDA':
      return g('La OC está emitida: envíala al proveedor.', 'Envío de la OC', { ruta: `${SUM} › Orden de compra`, pestana: 'Envío de órdenes de compra' });
    case 'ERROR_ENVIO':
      return g('El envío de la OC falló: reenvíala manualmente.', 'Reenvío de la OC', { ruta: `${SUM} › Orden de compra`, pestana: 'Envío de órdenes de compra' });
    case 'OC_ENVIADA':
      return g('La OC fue enviada: Bodega debe registrar la recepción de la mercancía.', 'Recepción', { ruta: `${SUM} › Insumos › Recepción en bodega` });
    case 'RECEPCION_PARCIAL':
      return g('Recepción parcial: Bodega debe registrar el saldo pendiente.', 'Recepción del saldo', { ruta: `${SUM} › Insumos › Recepción en bodega` });
    case 'CERRADO':
      return g('Ciclo completo: el requerimiento se cerró por recepción total.', 'Cerrado', null, true);
    case 'ATENDIDO':
      return g('Existencias confirmadas con el servicio; no requiere compra.', 'Recibido', null, true);
  }
}

/** Las cinco etapas de la línea del expediente (plan de rediseño 3.1, tablero Detalle). */
export const ETAPAS_EXPEDIENTE = ['Solicitado', 'En Revisión', 'Gestión de Compra', 'OC Enviada', 'Recibido'] as const;
export type EtapaExpediente = (typeof ETAPAS_EXPEDIENTE)[number];

const ETAPA_DE_ESTADO: Record<EstadoFlujo, EtapaExpediente> = {
  PENDIENTE: 'Solicitado',
  DEVUELTO: 'Solicitado',
  RECHAZADO: 'Solicitado',
  APROBADO: 'En Revisión',
  ATENDIDO_SIN_COMPRA: 'En Revisión',
  VERIFICADO: 'Gestión de Compra',
  COTIZADO: 'Gestión de Compra',
  ORDEN_COMPRA: 'OC Enviada',
  CERRADO: 'Recibido'
};

/** Etapa del expediente en la que está un estado (mapeo de la sección 3.1). */
export function etapaExpediente(estado: EstadoFlujo): EtapaExpediente {
  return ETAPA_DE_ESTADO[estado];
}

/** Texto guía bajo la línea de etapas: «<b>Para pasar a X:</b> requisitos». */
export interface GuiaExpediente {
  titulo: string;
  texto: string;
}

/**
 * Texto guía de la etapa en el expediente (plan de rediseño, punto 15). El de Aprobado (En Revisión) es el del
 * tablero Detalle; los demás son supuestos con la nomenclatura nueva, por confirmar con el usuario.
 */
export function guiaExpediente(estado: EstadoFlujo, cancelada = false): GuiaExpediente {
  if (cancelada) return { titulo: 'Solicitud cancelada:', texto: 'el Servicio canceló la solicitud; no tiene más etapas.' };
  switch (estado) {
    case 'PENDIENTE':
      return { titulo: 'Para pasar a En Revisión:', texto: 'firmas del Especialista (nivel 1), el Jefe del Servicio (nivel 2) y Gerencia (nivel 3).' };
    case 'DEVUELTO':
      return { titulo: 'Para volver a firmas:', texto: 'el Servicio corrige la solicitud según la observación registrada y la reenvía.' };
    case 'RECHAZADO':
      return { titulo: 'Solicitud rechazada:', texto: 'Gerencia la rechazó; queda cerrada con el motivo registrado.' };
    case 'APROBADO':
      return { titulo: 'Para pasar a Gestión de Compra:', texto: 'homólogo y existencias verificados; decisión de cotizar documentada y requerimiento asignado con responsable y fecha.' };
    case 'ATENDIDO_SIN_COMPRA':
      return { titulo: 'Atendido sin compra:', texto: 'la existencia o un homólogo cubre la necesidad; se despacha o traslada sin comprar.' };
    case 'VERIFICADO':
      return { titulo: 'Para pasar a Cotizado:', texto: 'solicitud de cotización enviada a los proveedores y proveedor adjudicado (con justificación si no es el de menor valor).' };
    case 'COTIZADO':
      return { titulo: 'Para pasar a OC Enviada:', texto: 'código del insumo creado y orden de compra emitida y enviada al proveedor.' };
    case 'ORDEN_COMPRA':
      return { titulo: 'Para pasar a Recibido:', texto: 'Bodega registra el ingreso de la mercancía.' };
    case 'CERRADO':
      return { titulo: 'Recibido:', texto: 'Bodega registró el ingreso; la solicitud está cerrada.' };
  }
}
