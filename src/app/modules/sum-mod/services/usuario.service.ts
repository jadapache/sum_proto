import { Injectable, computed, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { USUARIOS, UsuarioMock } from '../data/seed.mock';
import { ActorId } from '../models/enums';

const CLAVE = 'sum.usuarioActual.v1';

/** Usuario/rol simulado para la demo multi-actor (sin autenticación real). */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  /** Usuario de sesión del encabezado (sin autenticación real); el rol simulado lo elige el selector. */
  readonly sesion = 'usuario2039';
  /** Usuarios del selector de rol: un solo Auxiliar de Compras; los otros dos solo existen para el modal de asignación. */
  readonly usuarios: readonly UsuarioMock[] = USUARIOS.filter((u) => !u.soloAsignacion);
  private readonly _actual = signal<UsuarioMock>(
    USUARIOS.find((u) => u.usuario === leerJson<string>(CLAVE, '')) ?? USUARIOS[0]
  );
  readonly actual = this._actual.asReadonly();
  readonly actor = computed<ActorId>(() => this._actual().actor);

  restablecer(): void {
    this._actual.set(USUARIOS[0]);
    borrarClave(CLAVE);
  }

  cambiar(usuario: string): void {
    const u = USUARIOS.find((x) => x.usuario === usuario);
    if (!u) return;
    this._actual.set(u);
    escribirJson(CLAVE, usuario);
  }
}
