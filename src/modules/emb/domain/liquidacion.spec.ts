import { describe, expect, it } from 'vitest';
import { EntradaNomina, cuotaCalculada, liquidarColaborador, netoMinimo } from './liquidacion';
import { Medida } from './models/medida.model';
import { smmlvDelAnio } from './parametros';

const SMMLV = 1_800_000;

function medida(p: Partial<Medida>): Medida {
  return {
    id: 'EMB-0001', codigoTrazabilidad: '2026-12-01T08:00:00', cedula: '1', nombreColaborador: 'Colaborador Demo',
    tipoContrato: 'INDEFINIDO', terceroId: 'T1', numeroPagare: 'P-1', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'QUINTA_PARTE',
    valor: null, limite: null, saldo: null, afectaPrestaciones: false, estado: 'NUEVO', fechaRecepcion: '2026-12-01',
    fechaRadicacion: '2026-12-01T08:00:00', observaciones: '', ...p,
  };
}

function nomina(p: Partial<EntradaNomina> = {}): EntradaNomina {
  return { cedula: '1', baseEmbargable: 3_000_000, devengado: 3_000_000, neto: 3_000_000, diasLaborados: 30, diasInactividad: 0, ...p };
}

describe('SMMLV parametrizado (RULE-EMB-088)', () => {
  it('devuelve el valor del año y null cuando el año no está parametrizado', () => {
    expect(smmlvDelAnio(2026)).toBe(1_750_905);
    expect(smmlvDelAnio(2027)).toBeNull();
    expect(smmlvDelAnio(2027, { 2027: 2_000_000 })).toBe(2_000_000);
  });
});

describe('50 % de cooperativas sobre el neto del salario (RULE-EMB-152)', () => {
  it('la retención de cooperativa se mide sobre el neto de ley y no sobre la base embargable', () => {
    const m = medida({ tipoDescuento: 'RETENCION', formula: 'CUOTA_FIJA', valor: 1_600_000 });
    const l = liquidarColaborador([m], nomina({ baseEmbargable: 3_000_000, devengado: 3_000_000, neto: 3_000_000, netoLey: 2_400_000 }), SMMLV);
    expect(l[0].descuento).toBe(1_200_000);
  });
});

describe('cuota por fórmula', () => {
  it('cuota fija es el valor de la orden', () => {
    expect(cuotaCalculada(medida({ formula: 'CUOTA_FIJA', valor: 250_000 }), 3_000_000, 30, SMMLV)).toBe(250_000);
  });
  it('porcentaje se aplica sobre la base embargable', () => {
    expect(cuotaCalculada(medida({ formula: 'PORCENTAJE', valor: 30 }), 3_000_000, 30, SMMLV)).toBe(900_000);
  });
  it('quinta parte: (base − SMMLV/30 × días) / 5', () => {
    expect(cuotaCalculada(medida({}), 3_000_000, 30, SMMLV)).toBe(240_000);
    expect(cuotaCalculada(medida({}), 3_000_000, 15, SMMLV)).toBe(420_000);
  });
  it('la quinta parte no baja de cero y no usa más de 30 días', () => {
    expect(cuotaCalculada(medida({}), 1_000_000, 30, SMMLV)).toBe(0);
    expect(cuotaCalculada(medida({}), 3_000_000, 45, SMMLV)).toBe(240_000);
  });
  it('el descuento va en número entero y el redondeo es hacia arriba (RULE-EMB-136)', () => {
    expect(cuotaCalculada(medida({ formula: 'PORCENTAJE', valor: 33.33335 }), 1_000_000, 30, SMMLV)).toBe(333_334);
    expect(cuotaCalculada(medida({ formula: 'PORCENTAJE', valor: 10 }), 1_000_000, 30, SMMLV)).toBe(100_000);
    expect(cuotaCalculada(medida({}), 3_000_001, 30, SMMLV)).toBe(240_001);
  });
});

describe('neto mínimo protegido (RULE-EMB-030 y 031)', () => {
  it('embargo judicial y alimentos: 50 % del devengado', () => {
    expect(netoMinimo('EMBARGO_JUDICIAL', 3_000_000, SMMLV)).toBe(1_500_000);
    expect(netoMinimo('ALIMENTOS', 3_000_000, SMMLV)).toBe(1_500_000);
  });
  it('retención: 1 SMMLV, o el 50 % del devengado si es mayor', () => {
    expect(netoMinimo('RETENCION', 3_000_000, SMMLV)).toBe(1_800_000);
    expect(netoMinimo('RETENCION', 4_000_000, SMMLV)).toBe(2_000_000);
  });
});

describe('liquidación de un colaborador', () => {
  it('descuenta la cuota completa cuando hay capacidad', () => {
    const [l] = liquidarColaborador([medida({})], nomina(), SMMLV);
    expect(l).toMatchObject({ cuota: 240_000, descuento: 240_000, pendiente: 0, motivo: null, saldoProyectado: null });
  });

  it('el tope limita el descuento y deja la diferencia pendiente', () => {
    const [l] = liquidarColaborador([medida({ formula: 'CUOTA_FIJA', valor: 600_000 })], nomina({ neto: 2_000_000 }), SMMLV);
    expect(l.descuento).toBe(500_000);
    expect(l.pendiente).toBe(100_000);
    expect(l.alertas.join(' ')).toMatch(/tope/i);
  });

  it('si la cuota supera el saldo, descuenta solo el saldo y avisa que es el último (RULE-EMB-037)', () => {
    const [l] = liquidarColaborador([medida({ limite: 8_000_000, saldo: 100_000 })], nomina(), SMMLV);
    expect(l.descuento).toBe(100_000);
    expect(l.saldoProyectado).toBe(0);
    expect(l.alertas.join(' ')).toMatch(/Último descuento/);
  });

  it('una medida sin saldo no descuenta', () => {
    const [l] = liquidarColaborador([medida({ limite: 100, saldo: 0 })], nomina(), SMMLV);
    expect(l).toMatchObject({ descuento: 0, motivo: 'SIN_SALDO' });
  });

  it('solo liquida las medidas Nuevo: las que están en cola esperan', () => {
    const lineas = liquidarColaborador([medida({ id: 'A' }), medida({ id: 'B', estado: 'EN_COLA' })], nomina(), SMMLV);
    expect(lineas.map((l) => l.medidaId)).toEqual(['A']);
  });

  it('con 30 días de incapacidad o licencia no descuenta y lo informa (RULE-EMB-025)', () => {
    const [l] = liquidarColaborador([medida({})], nomina({ diasInactividad: 30 }), SMMLV);
    expect(l).toMatchObject({ descuento: 0, motivo: 'INACTIVIDAD_30_DIAS' });
  });

  it('practicantes y aprendices no tienen descuento (RULE-EMB-099)', () => {
    const [l] = liquidarColaborador([medida({ tipoContrato: 'PRACTICANTE' })], nomina(), SMMLV);
    expect(l).toMatchObject({ descuento: 0, motivo: 'SIN_DESCUENTO_CONTRATO' });
  });

  it('concurrencia: alimentos va primero y agota el tope; el embargo judicial queda sin descuento por mayor jerarquía', () => {
    const lineas = liquidarColaborador([
      medida({ id: 'J', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'QUINTA_PARTE' }),
      medida({ id: 'A', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE', valor: 60, codigoTrazabilidad: '2026-12-02T08:00:00' }),
    ], nomina(), SMMLV);
    expect(lineas.map((l) => [l.medidaId, l.descuento, l.motivo])).toEqual([['A', 1_500_000, null], ['J', 0, 'MAYOR_JERARQUIA']]);
  });

  it('concurrencia parcial: ambas descuentan mientras el tope alcance (RULE-EMB-033)', () => {
    const lineas = liquidarColaborador([
      medida({ id: 'A', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE', valor: 30 }),
      medida({ id: 'J', tipoDescuento: 'EMBARGO_JUDICIAL' }),
    ], nomina(), SMMLV);
    expect(lineas.map((l) => [l.medidaId, l.descuento])).toEqual([['A', 900_000], ['J', 240_000]]);
  });

  it('con el neto ya en el mínimo no descuenta y lo explica', () => {
    const [l] = liquidarColaborador([medida({})], nomina({ neto: 1_500_000 }), SMMLV);
    expect(l).toMatchObject({ descuento: 0, motivo: 'MINIMO_VITAL' });
  });

  it('cada línea trae el paso a paso del cálculo para la revisión', () => {
    const [l] = liquidarColaborador([medida({ formula: 'CUOTA_FIJA', valor: 600_000, limite: 8_000_000, saldo: 5_000_000 })], nomina({ neto: 2_000_000 }), SMMLV);
    expect(l.traza).toEqual({
      baseEmbargable: 3_000_000, devengado: 3_000_000, diasLaborados: 30, smmlv: SMMLV, netoAntes: 2_000_000,
      netoMinimo: 1_500_000, capacidad: 500_000, saldoAntes: 5_000_000, prelacion: 3, turno: 1,
    });
  });

  it('en concurrencia el neto de la segunda ya descuenta a la primera y lleva su turno', () => {
    const lineas = liquidarColaborador([
      medida({ id: 'A', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE', valor: 30 }),
      medida({ id: 'J', tipoDescuento: 'EMBARGO_JUDICIAL' }),
    ], nomina(), SMMLV);
    expect(lineas[1].traza).toMatchObject({ turno: 2, prelacion: 3, netoAntes: 2_100_000, capacidad: 600_000 });
  });

  it('al exigir la revisión, la medida sin revisar no descuenta ni consume el tope de las demás', () => {
    const revision = { fecha: 'f', usuario: 'u', observaciones: '' };
    const lineas = liquidarColaborador([
      medida({ id: 'A', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE', valor: 30 }),
      medida({ id: 'J', tipoDescuento: 'EMBARGO_JUDICIAL', revision }),
    ], nomina(), SMMLV, true);
    const a = lineas.find((l) => l.medidaId === 'A')!;
    const j = lineas.find((l) => l.medidaId === 'J')!;
    expect(a).toMatchObject({ descuento: 0, motivo: 'SIN_REVISION' });
    expect(j.descuento).toBeGreaterThan(0);
    expect(j.traza.turno).toBe(1);
  });

  it('no liquida medidas de otro colaborador', () => {
    expect(liquidarColaborador([medida({ cedula: '2' })], nomina(), SMMLV)).toEqual([]);
  });
});
