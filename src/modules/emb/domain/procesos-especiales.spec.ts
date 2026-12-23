import { describe, expect, it } from 'vitest';
import { EntradaNomina } from './liquidacion';
import { Medida } from './models/medida.model';
import { afectaProceso, cascadaVoluntarios, liquidarProceso, recalcularPorRetencion } from './procesos-especiales';

const SMMLV = 1_800_000;

function medida(p: Partial<Medida>): Medida {
  return {
    id: 'EMB-0001', codigoTrazabilidad: '2026-12-01T08:00:00', cedula: '1', nombreColaborador: 'Colaborador Demo',
    tipoContrato: 'INDEFINIDO', terceroId: 'T1', numeroPagare: 'P-1', tipoDescuento: 'RETENCION', formula: 'CUOTA_FIJA',
    valor: 300_000, limite: null, saldo: null, afectaPrestaciones: false, estado: 'NUEVO', fechaRecepcion: '2026-12-01',
    fechaRadicacion: '2026-12-01T08:00:00', observaciones: '', ...p,
  };
}
const nomina = (p: Partial<EntradaNomina> = {}): EntradaNomina => ({ cedula: '1', baseEmbargable: 3_000_000, devengado: 3_000_000, neto: 3_000_000, diasLaborados: 30, diasInactividad: 0, ...p });

describe('prestaciones y liquidación de contrato (RULE-EMB-140 y 141)', () => {
  it('una prestación solo se descuenta si la solicitud la nombra', () => {
    const m = medida({ prestaciones: ['PRIMA'] });
    expect(afectaProceso(m, 'PRIMA')).toBe(true);
    expect(afectaProceso(m, 'CESANTIAS')).toBe(false);
    const [l] = liquidarProceso([m], { cedula: '1', proceso: 'CESANTIAS', valorDisponible: 2_000_000 });
    expect(l.motivo).toBe('NO_NOMBRA_PRESTACION');
    expect(l.descuento).toBe(0);
  });

  it('descuenta la cuota fija de la prestación nombrada', () => {
    const [l] = liquidarProceso([medida({ prestaciones: ['PRIMA'] })], { cedula: '1', proceso: 'PRIMA', valorDisponible: 2_000_000 });
    expect(l.descuento).toBe(300_000);
  });

  it('en prestaciones el descuento no pasa del 50 % del valor (supuesto provisional)', () => {
    const [l] = liquidarProceso([medida({ valor: 1_500_000, prestaciones: ['PRIMA'] })], { cedula: '1', proceso: 'PRIMA', valorDisponible: 2_000_000 });
    expect(l.descuento).toBe(1_000_000);
  });

  it('en liquidación de contrato no hay topes: se descuenta lo pedido hasta el valor disponible', () => {
    const [l] = liquidarProceso([medida({ valor: 1_800_000 })], { cedula: '1', proceso: 'LIQUIDACION_CONTRATO', valorDisponible: 2_000_000 });
    expect(l.descuento).toBe(1_800_000);
    const [t] = liquidarProceso([medida({ valor: 5_000_000 })], { cedula: '1', proceso: 'LIQUIDACION_CONTRATO', valorDisponible: 2_000_000 });
    expect(t.descuento).toBe(2_000_000);
    expect(t.alertas.length).toBeGreaterThan(0);
  });

  it('no descuenta a practicantes y aprendices', () => {
    const [l] = liquidarProceso([medida({ tipoContrato: 'APRENDIZ' })], { cedula: '1', proceso: 'LIQUIDACION_CONTRATO', valorDisponible: 2_000_000 });
    expect(l.motivo).toBe('SIN_DESCUENTO_CONTRATO');
  });

  it('el saldo reservado por otros procesos del periodo evita pasar el límite', () => {
    const m = medida({ valor: 300_000, saldo: 400_000, prestaciones: ['PRIMA'] });
    const [l] = liquidarProceso([m], { cedula: '1', proceso: 'PRIMA', valorDisponible: 2_000_000, reservado: { [m.id]: 250_000 } });
    expect(l.descuento).toBe(150_000);
    const [fin] = liquidarProceso([m], { cedula: '1', proceso: 'PRIMA', valorDisponible: 2_000_000, reservado: { [m.id]: 400_000 } });
    expect(fin.motivo).toBe('SIN_SALDO');
  });
});

describe('prestaciones inembargables salvo alimentos y cooperativas (CST 344)', () => {
  it('un embargo judicial ordinario no afecta prestaciones ni liquidación de contrato', () => {
    const m = medida({ tipoDescuento: 'EMBARGO_JUDICIAL', prestaciones: ['PRIMA'] });
    expect(afectaProceso(m, 'PRIMA')).toBe(false);
    const [l] = liquidarProceso([m], { cedula: '1', proceso: 'LIQUIDACION_CONTRATO', valorDisponible: 2_000_000 });
    expect(l.descuento).toBe(0);
    expect(l.motivo).toBe('NO_NOMBRA_PRESTACION');
  });
  it('alimentos y retenciones de cooperativas sí pueden afectarlas', () => {
    expect(afectaProceso(medida({ tipoDescuento: 'ALIMENTOS', prestaciones: ['PRIMA'] }), 'PRIMA')).toBe(true);
    expect(afectaProceso(medida({ tipoDescuento: 'RETENCION', prestaciones: ['PRIMA'] }), 'PRIMA')).toBe(true);
  });
});

describe('recálculo por retención en la fuente (RULE-EMB-142)', () => {
  it('si la retención sube, baja el embargo y no la retención', () => {
    const m = medida({ valor: 1_400_000, tipoDescuento: 'EMBARGO_JUDICIAL' });
    const r = recalcularPorRetencion([m], nomina({ neto: 3_000_000 }), SMMLV, 0, 600_000);
    expect(r.lineas[0].descuento).toBe(900_000);
    expect(r.reduccion).toBe(500_000);
  });
  it('si la retención no cambia, no hay reducción', () => {
    const r = recalcularPorRetencion([medida({})], nomina(), SMMLV, 100_000, 100_000);
    expect(r.reduccion).toBe(0);
  });
});

describe('el 50 % se mide sobre la base embargable (RULE-EMB-138)', () => {
  it('el total descontado no pasa de la mitad de la base aunque el neto sea mayor', async () => {
    const { liquidarColaborador } = await import('./liquidacion');
    const l = liquidarColaborador([medida({ valor: 2_000_000, tipoDescuento: 'EMBARGO_JUDICIAL' })], nomina({ baseEmbargable: 2_000_000, devengado: 3_000_000, neto: 3_000_000 }), SMMLV);
    expect(l[0].descuento).toBe(1_000_000);
  });
});

describe('cascada de descuentos voluntarios (CAP-EMB-13)', () => {
  const v = (id: string, valor: number, orden: number) => ({ id, concepto: id, valor, orden });
  it('aplica por orden mientras el neto no baje del mínimo y pausa el resto', () => {
    const r = cascadaVoluntarios([v('B', 300_000, 2), v('A', 400_000, 1), v('C', 200_000, 3)], 1_000_000, 400_000);
    expect(r.aplicados.map((x) => x.id)).toEqual(['A']);
    expect(r.pausados.map((x) => x.id)).toEqual(['B', 'C']);
    expect(r.netoFinal).toBe(600_000);
  });
});
