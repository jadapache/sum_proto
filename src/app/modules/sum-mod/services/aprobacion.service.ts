import { Injectable, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { NIVELES_APROBACION } from '../data/seed.mock';
import { NivelAprobacionConfig } from '../models/requerimiento.model';

const CLAVE = 'sum.nivelesAprobacion.v1';

/**
 * Niveles de firma (RULE-004): solo el 1 (Profesional Junior de Compras) y el 2 (Gerencia). D-012 retiró los niveles
 * adicionales 3–6; la configuración guardada con ellos se descarta al leerla.
 */
@Injectable({ providedIn: 'root' })
export class AprobacionService {
  private readonly _niveles = signal<NivelAprobacionConfig[]>(
    leerJson<NivelAprobacionConfig[]>(CLAVE, NIVELES_APROBACION).filter((n) => n.nivel <= 2)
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
