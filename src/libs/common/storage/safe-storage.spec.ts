import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { borrarClave, escribirJson, leerJson } from './safe-storage';

describe('safe-storage (localStorage con respaldo en memoria)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('devuelve el valor por defecto si la clave no existe', () => {
    expect(leerJson('no-existe', { a: 1 })).toEqual({ a: 1 });
  });

  it('escribe y lee objetos, arreglos y primitivos (ida y vuelta)', () => {
    escribirJson('k.obj', { n: 1, t: 'x', l: [1, 2] });
    escribirJson('k.num', 42);
    escribirJson('k.nulo', null);
    expect(leerJson('k.obj', null)).toEqual({ n: 1, t: 'x', l: [1, 2] });
    expect(leerJson('k.num', 0)).toBe(42);
    expect(leerJson<null | number>('k.nulo', 7)).toBeNull();
  });

  it('un JSON corrupto cae al valor por defecto, sin lanzar', () => {
    localStorage.setItem('k.malo', '{no es json');
    expect(leerJson('k.malo', 'por-defecto')).toBe('por-defecto');
  });

  it('borrarClave elimina el valor', () => {
    escribirJson('k.borrar', 1);
    borrarClave('k.borrar');
    expect(leerJson('k.borrar', 'vacio')).toBe('vacio');
    expect(localStorage.getItem('k.borrar')).toBeNull();
  });

  it('si localStorage falla al escribir (cuota/privado) usa la memoria del proceso', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    escribirJson('k.memoria', { ok: true });
    expect(localStorage.getItem('k.memoria')).toBeNull();
    expect(leerJson('k.memoria', null)).toEqual({ ok: true });
    borrarClave('k.memoria');
    expect(leerJson('k.memoria', 'vacio')).toBe('vacio');
  });

  it('si localStorage falla al leer devuelve el valor por defecto', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    expect(leerJson('k.x', 'defecto')).toBe('defecto');
  });

  it('borrarClave no lanza si localStorage falla', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('SecurityError'); });
    expect(() => borrarClave('k.y')).not.toThrow();
  });
});
