import { describe, expect, it } from 'vitest';
import { fechaConHora, fechaIso, pesos } from './formato';

describe('formato', () => {
  it('pesos separa miles con punto y redondea', () => {
    expect(pesos(238000)).toBe('$ 238.000');
    expect(pesos(1234567.6)).toBe('$ 1.234.568');
    expect(pesos(0)).toBe('$ 0');
  });

  it('fechaIso rellena mes y día', () => {
    expect(fechaIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('fechaConHora usa la hora local', () => {
    expect(fechaConHora(new Date(2026, 10, 27, 9, 12).toISOString())).toBe('2026-11-27 09:12');
  });
});
