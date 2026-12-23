import { Injectable, signal } from '@angular/core';
import { leerJson } from './safe-storage';

/** Clave donde el selector de rol de la demo guarda el usuario simulado (la comparten todos los módulos). */
export const CLAVE_USUARIO_ACTUAL = 'sum.usuarioActual.v1';

/** Roles de la demo de Embargos: quien registra la medida y quien la revisa y aprueba. */
export const ROL_AUXILIAR_NOMINA = 'auxnomina';
export const ROL_PROFESIONAL_NOMINA = 'pronomina';
export const ROL_ADMIN_SISTEMA = 'adminsistema';
export const NOMBRE_ROL_NOMINA: Record<string, string> = {
  [ROL_AUXILIAR_NOMINA]: 'Auxiliar Jr. Nómina',
  [ROL_PROFESIONAL_NOMINA]: 'Prof. Nómina',
  [ROL_ADMIN_SISTEMA]: 'Jefe de Nómina',
};

/**
 * Rol simulado de la demo, visible para cualquier módulo sin acoplarlo al de Suministros: el selector del encabezado
 * lo fija con `fijar` y los demás módulos lo leen. No es autenticación.
 */
@Injectable({ providedIn: 'root' })
export class RolDemoService {
  private readonly _usuario = signal<string>(leerJson<string>(CLAVE_USUARIO_ACTUAL, ''));
  readonly usuario = this._usuario.asReadonly();

  /** Módulo que muestra el shell (`sum`, `adp`…): el selector de rol lista solo los roles de ese módulo. */
  private readonly _modulo = signal('sum');
  readonly modulo = this._modulo.asReadonly();

  fijarModulo(codigo: string): void {
    this._modulo.set(codigo);
  }

  fijar(usuario: string): void {
    this._usuario.set(usuario);
  }
}
