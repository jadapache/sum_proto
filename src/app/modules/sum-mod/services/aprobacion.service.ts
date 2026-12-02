import { Injectable, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { NIVELES_APROBACION } from '../data/seed.mock';
import { NivelAprobacionConfig } from '../models/requerimiento.model';

const CLAVE = 'sum.nivelesAprobacion.v2';

/**
 * Niveles de firma (RULE-004, D-014): 1 Especialista, 2 Jefe del Servicio, 3 Gerencia y 4 Analista Junior de Calidad.
 * La configuración guardada con la cadena anterior (clave v1) se descarta.
 */
@Injectable({ providedIn: 'root' })
export class AprobacionService {
  private readonly _niveles = signal<NivelAprobacionConfig[]>(
    leerJson<NivelAprobacionConfig[]>(CLAVE, NIVELES_APROBACION).filter((n) => n.nivel <= 4)
  );
  readonly niveles = this._niveles.asReadonly();

  /** Números de nivel activos en orden. */
  nivelesActivos(): number[] {
    return this._niveles().filter((n) => n.activo).map((n) => n.nivel).sort((a, b) => a - b);
  }

  restablecer(): void {
    this._niveles.set(NIVELES_APROBACION);
    borrarClave(CLAVE);
  }

  configDe(nivel: number): NivelAprobacionConfig | undefined {
    return this._niveles().find((n) => n.nivel === nivel);
  }
}
