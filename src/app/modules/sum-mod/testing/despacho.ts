import { RequerimientoService } from '../services/requerimiento.service';

/**
 * Solo pruebas: lleva un requerimiento a EN_DESPACHO por la vía histórica (existencia suficiente).
 * Desde D-011 `enviar` ya no desvía a Despacho; la ruta sigue en la máquina hasta que WI-020 retire el modelo anterior.
 */
export function enviarADespacho(reqs: RequerimientoService, id: string): void {
  reqs.aplicar(id, 'enviar', { datosCompletos: true });
  reqs.aplicar(id, 'stockEvaluado', { existencia: Number.MAX_SAFE_INTEGER, cantidadSolicitada: reqs.obtener(id).item.cantidad }, 'sistema');
}
