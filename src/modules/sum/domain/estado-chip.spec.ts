import { describe, expect, it } from 'vitest';
import { ESTADO_CHIP } from './estado-chip';
import { ESTADOS_FLUJO } from './flujo-compras';

describe('chip de estado', () => {
  it('tiene color para cada uno de los nueve estados', () => {
    for (const e of ESTADOS_FLUJO) expect(ESTADO_CHIP[e], e).toBeTruthy();
    expect(Object.keys(ESTADO_CHIP)).toHaveLength(9);
  });
});
