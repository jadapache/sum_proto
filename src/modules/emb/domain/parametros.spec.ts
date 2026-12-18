import { describe, expect, it } from 'vitest';
import { DIA_CORTE_NOMINA, fueraDeCorte } from './parametros';

describe('corte de nómina', () => {
  it('después del día de corte ya no alcanza el ajuste del mes', () => {
    expect(DIA_CORTE_NOMINA).toBe(20);
    expect(fueraDeCorte('2026-12-20')).toBe(false);
    expect(fueraDeCorte('2026-12-21')).toBe(true);
    expect(fueraDeCorte('2026-12-05')).toBe(false);
    expect(fueraDeCorte('2026-12-10', 9)).toBe(true);
  });
});
