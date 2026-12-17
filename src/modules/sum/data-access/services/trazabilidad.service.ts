import { Injectable, computed, signal } from '@angular/core';
import { borrarClave, escribirJson, generarUuid, leerJson } from '@sahi/common';
import { Etapa } from '../../domain/models/enums';
import { EventoTrazabilidad } from '../../domain/models/requerimiento.model';

const CLAVE = 'sum.trazabilidad.v1';

/** Bitácora de eventos del requerimiento (RULE-023). Persistencia local (D-002). */
@Injectable({ providedIn: 'root' })
export class TrazabilidadService {
  private readonly _eventos = signal<EventoTrazabilidad[]>(leerJson<EventoTrazabilidad[]>(CLAVE, []));
  readonly eventos = this._eventos.asReadonly();
  readonly total = computed(() => this._eventos().length);

  registrar(e: {
    requerimientoId: string;
    estadoAnterior: Etapa | null;
    estadoNuevo: Etapa;
    evento: string;
    transicionId?: string | null;
    usuario: string;
    detalle?: Record<string, unknown> | null;
  }): EventoTrazabilidad {
    const nuevo: EventoTrazabilidad = {
      id: generarUuid(),
      requerimientoId: e.requerimientoId,
      estadoAnterior: e.estadoAnterior,
      estadoNuevo: e.estadoNuevo,
      evento: e.evento,
      transicionId: e.transicionId ?? null,
      usuario: e.usuario,
      fecha: new Date().toISOString(),
      detalle: e.detalle ?? null
    };
    this._eventos.update((l) => [...l, nuevo]);
    escribirJson(CLAVE, this._eventos());
    return nuevo;
  }

  /** Eventos de un requerimiento en orden cronológico. */
  porRequerimiento(requerimientoId: string): EventoTrazabilidad[] {
    return this._eventos().filter((x) => x.requerimientoId === requerimientoId);
  }

  recargar(): void {
    this._eventos.set(leerJson<EventoTrazabilidad[]>(CLAVE, []));
  }

  /** Carga la bitácora de los casos de demo (WI-042). */
  cargarDemo(eventos: EventoTrazabilidad[]): void {
    this._eventos.set(eventos);
    escribirJson(CLAVE, eventos);
  }

  restablecer(): void {
    this._eventos.set([]);
    borrarClave(CLAVE);
  }
}
