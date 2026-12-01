import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { CorreoOutbox } from '../models/correo.model';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.correo.outbox.v1';

/** Outbox de correo MOCK: registra lo que se enviaría, sin salida real (D-002). */
@Injectable({ providedIn: 'root' })
export class CorreoOutboxService {
  private readonly usuarios = inject(UsuarioService);
  private readonly _correos = signal<CorreoOutbox[]>(leerJson<CorreoOutbox[]>(CLAVE, []));
  readonly correos = this._correos.asReadonly();

  encolar(c: { requerimientoId: string | null; destinatario: string; asunto: string; cuerpo: string }): CorreoOutbox {
    const nuevo: CorreoOutbox = {
      id: crypto.randomUUID(), ...c, fecha: new Date().toISOString(),
      usuario: this.usuarios.actual().usuario, estado: 'SIMULADO'
    };
    this._correos.update((l) => [...l, nuevo]);
    escribirJson(CLAVE, this._correos());
    return nuevo;
  }

  porRequerimiento(requerimientoId: string): CorreoOutbox[] {
    return this._correos().filter((c) => c.requerimientoId === requerimientoId);
  }

  restablecer(): void {
    this._correos.set([]);
    borrarClave(CLAVE);
  }
}
