import { describe, expect, it } from 'vitest';
import { ESTADOS_REQUERIMIENTO } from '../models/enums';
import { carrilDe, progresoCarriles } from './carril';

describe('carriles del expediente', () => {
  it('todo estado tiene carril', () => {
    for (const e of ESTADOS_REQUERIMIENTO) expect(carrilDe(e)).toBeTruthy();
  });
  it('marca hecho/actual/pendiente', () => {
    expect(progresoCarriles('EN_CATALOGACION').map((c) => c.estado)).toEqual(['hecho', 'hecho', 'actual', 'pendiente', 'pendiente']);
    expect(progresoCarriles('BORRADOR')[0].estado).toBe('actual');
  });
  it('CERRADO completa todos', () => {
    expect(progresoCarriles('CERRADO').every((c) => c.estado === 'hecho')).toBe(true);
  });
});
