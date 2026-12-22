import { describe, expect, it } from 'vitest';
import { coincideBusqueda } from './filtro-busqueda';

describe('coincideBusqueda', () => {
  const campos = ['3', 'Colaborador Demo Uno (1000000001)', 'Juzgado Primero Civil Municipal', 'P-2026-77'];

  it('texto vacío coincide con todo', () => {
    expect(coincideBusqueda('', campos)).toBe(true);
    expect(coincideBusqueda('   ', campos)).toBe(true);
  });

  it('ignora tildes y mayúsculas', () => {
    expect(coincideBusqueda('juzgado PRIMERO', campos)).toBe(true);
    expect(coincideBusqueda('colaboradór', campos)).toBe(true);
  });

  it('cada palabra debe aparecer, en cualquier orden y en cualquier campo', () => {
    expect(coincideBusqueda('demo 3', campos)).toBe(true);
    expect(coincideBusqueda('civil 1000000001', campos)).toBe(true);
    expect(coincideBusqueda('civil penal', campos)).toBe(false);
  });

  it('ignora campos vacíos o nulos', () => {
    expect(coincideBusqueda('p-2026', [null, undefined, 'P-2026-77'])).toBe(true);
  });
});
