import { estadoDeEtapa, etiquetaEstado } from '../../../domain/migracion-estados';
import { EventoTrazabilidad } from '../../../domain/models/requerimiento.model';

/** Firmante de cada nivel de aprobación (tablero Detalle, bloque «Firmas»). */
export const FIRMANTE_NIVEL: Record<number, string> = { 1: 'Especialista', 2: 'Jefe del Servicio', 3: 'Gerencia' };

/** Entrada de la bitácora del expediente, en lenguaje natural (tablero Detalle). */
export interface EntradaBitacora {
  id: string;
  fecha: string;
  frase: string;
  usuario: string;
}

const num = (v: unknown): number | null => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !isNaN(+v) ? +v : null);
const txt = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** «registrarOferta» → «registrar oferta». */
const humanizar = (s: string): string => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

/**
 * Traduce un evento técnico de la trazabilidad («BORRADOR → PENDIENTE_APROBACION», «aprobar») a la frase de la
 * bitácora del tablero Detalle («Gerencia firmó el nivel 3 — pasa a Aprobado»). Función pura.
 */
export function fraseBitacora(e: EventoTrazabilidad): string {
  const d = e.detalle ?? {};
  const nivel = num(d['nivel']) ?? num(d['nivelActual']);
  const firmante = nivel ? FIRMANTE_NIVEL[nivel] ?? `Nivel ${nivel}` : 'El firmante';
  const motivo = txt(d['motivo']) || txt(d['observacion']);
  const cambia = e.estadoAnterior !== null && estadoDeEtapa(e.estadoAnterior) !== estadoDeEtapa(e.estadoNuevo);
  const pasa = cambia ? ` — pasa a ${etiquetaEstado(estadoDeEtapa(e.estadoNuevo))}` : '';
  const conMotivo = (s: string) => (motivo ? `${s}: ${motivo}` : s);

  switch (e.evento) {
    case 'crear': return 'Se creó la solicitud';
    case 'editar': return motivo || 'Se modificó la solicitud';
    case 'enviar': return 'Se envió la solicitud a firmas';
    case 'stockEvaluado': return 'Se evaluó la existencia del insumo';
    case 'aprobar': return `${firmante} firmó el nivel ${nivel ?? ''}`.trim() + pasa;
    case 'rechazar':
    case 'devolver': {
      const accion = e.estadoNuevo === 'RECHAZADO' || nivel === 3 ? 'rechazó' : 'devolvió';
      return conMotivo(`${firmante} ${accion} la solicitud${pasa}`);
    }
    case 'corregirReenviar': return `Se corrigió y reenvió la solicitud${pasa}`;
    case 'cancelar': return conMotivo('Se canceló la solicitud');
    case 'atenderSinCompra': return `Planeación confirmó que la existencia o un homólogo cubre la necesidad${pasa}`;
    case 'verificar': return `Planeación decidió cotizar${pasa}`;
    case 'asignar': return txt(d['auxiliarId']) ? `Se asignó al auxiliar ${txt(d['auxiliarId'])}` : 'Se asignó un responsable de compras';
    case 'enviarRFQ': return `Se envió la solicitud de cotización a los proveedores${pasa}`;
    case 'registrarOferta': return 'Se registró una oferta de proveedor';
    case 'cerrarRecepcionOfertas': return `Se cerró la recepción de ofertas${pasa}`;
    case 'adjudicar': return `Se adjudicó el proveedor${pasa}`;
    case 'continuar': return `Se continuó con la compra${pasa}`;
    case 'completarCatalogacion': return `Tablas Básicas creó el código del insumo${pasa}`;
    case 'devolverSolicitudCodigo': return conMotivo('Tablas Básicas devolvió la solicitud de código');
    case 'reconocerOcExistente': return `Compras entendió la alerta de la OC ${txt(d['ocPrevia'])} abierta (saldo ${num(d['saldo']) ?? 0}) y emitió la OC ${txt(d['ocNueva'])} de todos modos`;
    case 'emitirOC': return `Se emitió la orden de compra${pasa}`;
    case 'envioExitoso':
    case 'enviarOC': return `Se envió la orden de compra al proveedor${pasa}`;
    case 'envioFallido':
    case 'envioIntentoFallido': return conMotivo('Falló el envío de la orden de compra');
    case 'reenviar': return `Se reenvió la orden de compra${pasa}`;
    case 'recibir': return `Bodega registró la recepción${pasa}`;
    case 'avisoSolicitante': return 'Se avisó al solicitante';
    case 'cargarDocumentacionSanitaria': return 'Se cargó la documentación sanitaria';
    default: return `Se registró: ${humanizar(e.evento)}${pasa}`;
  }
}

/** Bitácora del expediente: más reciente primero. */
export function bitacora(eventos: readonly EventoTrazabilidad[]): EntradaBitacora[] {
  // A igual fecha, el registrado después va primero.
  return eventos
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.fecha.localeCompare(a.e.fecha) || b.i - a.i)
    .map(({ e }) => ({ id: e.id, fecha: e.fecha, frase: fraseBitacora(e), usuario: e.usuario }));
}
