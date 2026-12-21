import { describe, expect, it } from 'vitest';
import { COLABORADORES_DEMO, MEDIDAS_DEMO, TERCEROS_DEMO } from '../data-access/data/embargos.seed';
import { LineaLiquidacion } from './liquidacion';
import { medidasNoAplicadas, oficioRespuesta, relacionesPorTercero } from './reporte-entidades';

const linea = (medidaId: string, cedula: string, descuento: number, extra: Partial<LineaLiquidacion> = {}): LineaLiquidacion =>
  ({ medidaId, cedula, cuota: descuento, descuento, pendiente: 0, saldoProyectado: 1_000, motivo: null, alertas: [], traza: {} as never, ...extra });

describe('reportes a entidades', () => {
  it('agrupa las retenciones descontadas por entidad con su relación y total', () => {
    const otra = { ...MEDIDAS_DEMO[2], id: 'EMB-0009', cedula: '1000000001', nombreColaborador: 'Colaborador Demo Uno', numeroPagare: 'OTRO-1' };
    const r = relacionesPorTercero([linea('EMB-0003', '1000000002', 149_095), linea('EMB-0009', '1000000001', 50_000)], [...MEDIDAS_DEMO, otra], TERCEROS_DEMO);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ nit: '800000003-3', total: 199_095, correo: 'cartera@cooperativa.ejemplo.test' });
    expect(r[0].detalle.map((d) => d.pagare)).toEqual(['DEMO-2026-00333', 'OTRO-1']);
    expect(r[0].detalle[0]).toMatchObject({ cuota: 149_095, saldoPendiente: 1_000 });
  });

  it('no incluye alimentos ni embargos judiciales ni lo que no se descontó', () => {
    const r = relacionesPorTercero([linea('EMB-0001', '1000000001', 960_000), linea('EMB-0003', '1000000002', 0)], MEDIDAS_DEMO, TERCEROS_DEMO);
    expect(r).toEqual([]);
  });

  it('lista las no aplicadas con motivo y oficio, y no expone el control interno de revisión', () => {
    const r = medidasNoAplicadas(
      [linea('EMB-0001', '1000000001', 0, { motivo: 'SIN_SALDO' }), linea('EMB-0003', '1000000002', 0, { motivo: 'SIN_REVISION' }), linea('EMB-0002', '1000000001', 5)],
      MEDIDAS_DEMO, TERCEROS_DEMO, COLABORADORES_DEMO, '2026-12',
    );
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ medidaId: 'EMB-0001', entidad: 'Juzgado Demo 2 de Familia', correo: 'juzgado.dos@ejemplo.test', referencia: '11001400300120260001200' });
    expect(r[0].oficio).toContain('Colaborador Demo Uno');
    expect(r[0].oficio).toContain('la medida no tiene saldo');
  });

  it('el oficio trae entidad, colaborador, radicado, periodo y motivo', () => {
    const t = oficioRespuesta('Juzgado X', 'Persona Y', 'R-1', 'Inactividad de 30 días', '2026-12');
    for (const p of ['Juzgado X', 'Persona Y', 'R-1', '2026-12', 'inactividad de 30 días']) expect(t).toContain(p);
  });
});
