import { ActorId } from '../models/enums';
import { Requerimiento } from '../models/requerimiento.model';

export type AccionId =
  | 'CORREGIR_REENVIAR' | 'APROBAR' | 'REVISAR' | 'ASIGNAR' | 'GESTIONAR_COTIZACION' | 'SOLICITAR_CODIGO'
  | 'GENERAR_OC' | 'REVISAR_CODIGO' | 'RECIBIR' | 'VER_EXPEDIENTE';

export interface AccionRequerimiento {
  id: AccionId;
  texto: string;
  /** `true` si el requerimiento espera una acción de este usuario («Requieren mi acción»). */
  requiere: boolean;
}

const TEXTO: Record<AccionId, string> = {
  CORREGIR_REENVIAR: 'Corregir y reenviar',
  APROBAR: 'Aprobar',
  REVISAR: 'Revisar requerimiento',
  ASIGNAR: 'Asignar auxiliar',
  GESTIONAR_COTIZACION: 'Gestionar cotización',
  SOLICITAR_CODIGO: 'Solicitar código',
  GENERAR_OC: 'Generar OC',
  REVISAR_CODIGO: 'Revisar',
  RECIBIR: 'Recibir mercancía',
  VER_EXPEDIENTE: 'Ver expediente'
};

const accion = (id: AccionId): AccionRequerimiento => ({ id, texto: TEXTO[id], requiere: id !== 'VER_EXPEDIENTE' });

/**
 * Botón único de la fila según el estado del requerimiento y el rol (plan de rediseño, sección 3.3).
 * En cualquier otro caso es «Ver expediente». `tieneCodigoActivo`: el insumo adjudicado ya tiene código
 * activo, así que el Auxiliar salta directo a la OC. `codigoDevuelto`: Tablas Básicas devolvió la solicitud
 * de código (Devuelta): la acción pasa al Auxiliar («Solicitar código») hasta que la reenvíe.
 */
export function accionDeFila(
  r: Requerimiento, actor: ActorId, usuario: string, ubicacionId: number | null, tieneCodigoActivo: boolean,
  codigoDevuelto = false
): AccionRequerimiento {
  const ver = accion('VER_EXPEDIENTE');
  if (r.cancelacion) return ver;
  switch (actor) {
    case 'ACT-01':
      return r.etapa === 'DEVUELTO' && (ubicacionId === null || ubicacionId === r.ubicacionId) ? accion('CORREGIR_REENVIAR') : ver;
    case 'ACT-12':
    case 'ACT-13':
    case 'ACT-04': {
      const nivel = actor === 'ACT-12' ? 1 : actor === 'ACT-13' ? 2 : 3;
      return r.etapa === 'PENDIENTE_APROBACION' && r.nivelAprobacionActual === nivel ? accion('APROBAR') : ver;
    }
    case 'ACT-11':
      return r.etapa === 'APROBADO' ? accion('REVISAR') : ver;
    case 'ACT-15':
      return r.etapa === 'VERIFICADO' && !r.auxiliarId ? accion('ASIGNAR') : ver;
    case 'ACT-05': {
      if (r.auxiliarId !== usuario) return ver;
      if (r.etapa === 'VERIFICADO' || r.etapa === 'EN_COTIZACION' || r.etapa === 'EN_COMPARATIVO') return accion('GESTIONAR_COTIZACION');
      if (r.etapa === 'ADJUDICADO') return accion(tieneCodigoActivo ? 'GENERAR_OC' : 'SOLICITAR_CODIGO');
      if (r.etapa === 'EN_CATALOGACION' && codigoDevuelto) return accion('SOLICITAR_CODIGO');
      if (r.etapa === 'EN_ORDEN_COMPRA') return accion('GENERAR_OC');
      return ver;
    }
    case 'ACT-16':
      return r.etapa === 'EN_CATALOGACION' && !codigoDevuelto ? accion('REVISAR_CODIGO') : ver;
    case 'ACT-02':
      return r.etapa === 'OC_ENVIADA' || r.etapa === 'RECEPCION_PARCIAL' ? accion('RECIBIR') : ver;
    default:
      return ver;
  }
}
