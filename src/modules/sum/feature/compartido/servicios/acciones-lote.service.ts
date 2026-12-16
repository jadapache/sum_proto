import { Injectable, inject } from '@angular/core';
import { USUARIOS } from '../../../data-access/data/seed.mock';
import { AuxiliarOpcion } from '../../../ui/asignacion/asignar-modal.component';
import { AprobacionFlujoService } from '../../../data-access/services/aprobacion-flujo.service';
import { RequerimientoService } from '../../../data-access/services/requerimiento.service';

/** Resultado de aplicar una acción a varios requerimientos: «X de N …» y el motivo de cada fallo. */
export interface ResultadoLote {
  texto: string;
  fallos: string[];
}

/** Acciones sobre un lote de requerimientos seleccionados: cada uno se procesa por separado y una falla no detiene las demás. */
@Injectable({ providedIn: 'root' })
export class AccionesLoteService {
  private readonly reqs = inject(RequerimientoService);
  private readonly flujo = inject(AprobacionFlujoService);

  /** Auxiliares de Compras con los requerimientos que ya gestionan (asignados y no cerrados). */
  auxiliaresConCarga(): AuxiliarOpcion[] {
    const lista = this.reqs.lista();
    return USUARIOS.filter((u) => u.actor === 'ACT-05').map((u) => ({
      usuario: u.usuario,
      nombre: u.nombre,
      enGestion: lista.filter((r) => r.auxiliarId === u.usuario && r.etapa !== 'CERRADO' && !r.cancelacion).length
    }));
  }

  /** Asigna cada requerimiento al auxiliar e informa «X de N asignados». */
  asignar(ids: readonly string[], auxiliarId: string, fecha: string): ResultadoLote {
    const fallos: string[] = [];
    let ok = 0;
    for (const id of ids) {
      try {
        this.reqs.asignar(id, auxiliarId, fecha);
        ok++;
      } catch (e) {
        fallos.push(`${this.reqs.obtener(id).numero}: ${mensajeDe(e, 'No se pudo asignar.')}`);
      }
    }
    return { texto: `${ok} de ${ids.length} asignados.`, fallos };
  }

  /** Aprueba o rechaza (firma) cada requerimiento en el nivel que le corresponde. */
  async decidir(ids: readonly string[], rechazo: boolean, observacion: string, nivelDelUsuario: number | null): Promise<ResultadoLote> {
    const fallos: string[] = [];
    let ok = 0;
    for (const id of ids) {
      const r = this.reqs.obtener(id);
      try {
        await this.flujo.decidir(id, r.nivelAprobacionActual ?? nivelDelUsuario ?? 0, rechazo ? 'RECHAZAR' : 'APROBAR', observacion);
        ok++;
      } catch (e) {
        fallos.push(`${r.numero}: ${mensajeDe(e, 'No se pudo firmar.')}`);
      }
    }
    return { texto: `${ok} de ${ids.length} ${rechazo ? 'rechazadas' : 'aprobadas'}.`, fallos };
  }
}

function mensajeDe(e: unknown, porDefecto: string): string {
  return e instanceof Error ? e.message : porDefecto;
}
