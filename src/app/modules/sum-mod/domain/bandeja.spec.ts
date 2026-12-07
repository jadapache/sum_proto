import { describe, expect, it } from 'vitest';
import { aplicarFiltros, esMia, FILTROS_VACIOS, pendienteDeMiAccion } from './bandeja';

describe('domain/bandeja', () => {
  it('pendienteDeMiAccion: ACT-01 solo en su ubicación', () => {
    const r = { estado: 'PENDIENTE', etapa: 'BORRADOR', cancelacion: null, ubicacionId: 1, nivelAprobacionActual: null } as never;
    expect(pendienteDeMiAccion(r, 'ACT-01', 1)).toBe(true);
    expect(pendienteDeMiAccion(r, 'ACT-01', 3)).toBe(false);
    expect(pendienteDeMiAccion(r, 'ACT-05', null)).toBe(false);
  });
  it('esMia reconoce firmantes', () => {
    const r = { id: 'x', solicitanteUsuario: 'a' } as never;
    expect(esMia(r, 'b', [{ requerimientoId: 'x', usuario: 'b', evento: 'devolver' } as never])).toBe(true);
    expect(esMia(r, 'b', [{ requerimientoId: 'x', usuario: 'b', evento: 'enviar' } as never])).toBe(false);
  });
  it('aplicarFiltros combina criterios', () => {
    const l = [{ numero: 'REQ-1', estado: 'PENDIENTE', etapa: 'BORRADOR', cancelacion: null, fechaRegistro: '2026-01-05T00:00:00Z' }] as never[];
    expect(aplicarFiltros(l, { ...FILTROS_VACIOS, desde: '2026-01-06' }, () => true, () => '')).toHaveLength(0);
    expect(aplicarFiltros(l, { ...FILTROS_VACIOS, q: 'req-1', estado: 'PENDIENTE' }, () => true, () => '')).toHaveLength(1);
  });
});
