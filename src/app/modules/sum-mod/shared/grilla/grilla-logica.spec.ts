import { describe, expect, it } from 'vitest';
import { ESTADOS_FLUJO } from '../../domain/flujo-compras';
import { ESTADO_CHIP } from './estado-chip';
import { flechaOrden, ordenarFilas, siguienteOrden } from './orden-grilla';
import { tiempoEnEtapa } from './tiempo-en-etapa';

const AHORA = Date.parse('2026-12-07T12:00:00Z');
const hace = (h: number) => new Date(AHORA - h * 3_600_000).toISOString();

describe('tiempoEnEtapa (WI-031)', () => {
  it('menos de 24 h: solo horas', () => {
    expect(tiempoEnEtapa(hace(0), AHORA)).toBe('0 horas');
    expect(tiempoEnEtapa(hace(1), AHORA)).toBe('1 hora');
    expect(tiempoEnEtapa(hace(23), AHORA)).toBe('23 horas');
  });
  it('desde 24 h: días y horas', () => {
    expect(tiempoEnEtapa(hace(32), AHORA)).toBe('1 día y 8 horas');
    expect(tiempoEnEtapa(hace(25), AHORA)).toBe('1 día y 1 hora');
    expect(tiempoEnEtapa(hace(72), AHORA)).toBe('3 días');
    expect(tiempoEnEtapa(hace(50), AHORA)).toBe('2 días y 2 horas');
  });
  it('una fecha futura no da valores negativos', () => {
    expect(tiempoEnEtapa(hace(-5), AHORA)).toBe('0 horas');
  });
});

describe('orden de la grilla (WI-031)', () => {
  it('asc → desc → orden por defecto; otra columna reinicia en asc', () => {
    let o = siguienteOrden(null, 'a');
    expect(o).toEqual({ clave: 'a', dir: 'asc' });
    o = siguienteOrden(o, 'a');
    expect(o).toEqual({ clave: 'a', dir: 'desc' });
    expect(siguienteOrden(o, 'a')).toBeNull();
    expect(siguienteOrden({ clave: 'a', dir: 'desc' }, 'b')).toEqual({ clave: 'b', dir: 'asc' });
  });
  it('la flecha refleja el estado de cada columna', () => {
    expect(flechaOrden(null, 'a')).toBe('↕');
    expect(flechaOrden({ clave: 'a', dir: 'asc' }, 'a')).toBe('↑');
    expect(flechaOrden({ clave: 'a', dir: 'desc' }, 'a')).toBe('↓');
    expect(flechaOrden({ clave: 'a', dir: 'desc' }, 'b')).toBe('↕');
    expect(flechaOrden(null, 'prioridad', 'prioridad')).toBe('↑'); // D-02: columna del orden por defecto
    expect(flechaOrden({ clave: 'a', dir: 'asc' }, 'prioridad', 'prioridad')).toBe('↕');
  });
  it('ordena números y textos; el empate usa el orden por defecto', () => {
    const f = [{ id: 'x', n: 10 }, { id: 'y', n: 2 }, { id: 'z', n: 10 }];
    const porDef = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
    expect(ordenarFilas(f, { clave: 'n', dir: 'asc' }, (r) => r.n, porDef).map((r) => r.id)).toEqual(['y', 'x', 'z']);
    expect(ordenarFilas(f, { clave: 'n', dir: 'desc' }, (r) => r.n, porDef).map((r) => r.id)).toEqual(['x', 'z', 'y']);
    expect(ordenarFilas(f, null, (r) => r.n, (a, b) => b.id.localeCompare(a.id)).map((r) => r.id)).toEqual(['z', 'y', 'x']);
  });
});

describe('chip de estado', () => {
  it('tiene color para cada uno de los nueve estados', () => {
    for (const e of ESTADOS_FLUJO) expect(ESTADO_CHIP[e], e).toBeTruthy();
    expect(Object.keys(ESTADO_CHIP)).toHaveLength(9);
  });
});
