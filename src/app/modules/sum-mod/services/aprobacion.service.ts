import { Injectable, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { NIVELES_APROBACION } from '../data/seed.mock';
import { NivelAprobacionConfig } from '../models/requerimiento.model';

const CLAVE = 'sum.nivelesAprobacion.v1';

/** Configuración de niveles de firma (RULE-004, RULE-029). Niveles 1–2 siempre activos. */
@Injectable({ providedIn: 'root' })
export class AprobacionService {
  private readonly _niveles = signal<NivelAprobacionConfig[]>(
    leerJson<NivelAprobacionConfig[]>(CLAVE, NIVELES_APROBACION)
  );
  readonly niveles = this._niveles.asReadonly();

  /** Números de nivel activos en orden. */
  nivelesActivos(): number[] {
    return this._niveles().filter((n) => n.activo).map((n) => n.nivel).sort((a, b) => a - b);
  }

  /** Activa/desactiva un nivel adicional (>2). Los niveles 1–2 no se pueden desactivar. */
  setActivo(nivel: number, activo: boolean): void {
    if (nivel <= 2) return;
    this._niveles.update((l) => l.map((n) => (n.nivel === nivel ? { ...n, activo } : n)));
    escribirJson(CLAVE, this._niveles());
  }

  restablecer(): void {
    this._niveles.set(NIVELES_APROBACION);
    borrarClave(CLAVE);
  }

  configDe(nivel: number): NivelAprobacionConfig | undefined {
    return this._niveles().find((n) => n.nivel === nivel);
  }
}
