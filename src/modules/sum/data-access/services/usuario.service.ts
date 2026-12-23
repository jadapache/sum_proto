import { Injectable, computed, inject, signal } from '@angular/core';
import { RolDemoService, borrarClave, escribirJson, leerJson } from '@sahi/common';
import { USUARIOS, UsuarioMock } from '../data/seed.mock';
import { ActorId } from '../../domain/models/enums';

const CLAVE = 'sum.usuarioActual.v1';

/** Usuario/rol simulado para la demo multi-actor (sin autenticación real). */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly rolDemo = inject(RolDemoService);
  /** Usuario de sesión del encabezado (sin autenticación real); el rol simulado lo elige el selector. */
  readonly sesion = 'usuario2039';
  /** Usuarios del selector de rol: un solo Auxiliar de Compras; los otros dos solo existen para el modal de asignación. */
  readonly usuarios: readonly UsuarioMock[] = USUARIOS.filter((u) => !u.soloAsignacion);
  private readonly _actual = signal<UsuarioMock>(
    USUARIOS.find((u) => u.usuario === leerJson<string>(CLAVE, '')) ?? USUARIOS[0]
  );
  readonly actual = this._actual.asReadonly();
  /** Roles del módulo que muestra el shell: en Administración de Personal solo los de Nómina. */
  readonly delModulo = computed(() => this.usuarios.filter((u) => (u.modulo ?? 'sum') === this.rolDemo.modulo()));
  readonly actor = computed<ActorId>(() => this._actual().actor);

  restablecer(): void {
    this._actual.set(USUARIOS[0]);
    this.rolDemo.fijar('');
    borrarClave(CLAVE);
  }

  cambiar(usuario: string): void {
    const u = USUARIOS.find((x) => x.usuario === usuario);
    if (!u) return;
    this._actual.set(u);
    escribirJson(CLAVE, usuario);
    this.rolDemo.fijar(usuario);
  }
}
