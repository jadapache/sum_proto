import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { MEDIDAS_DEMO } from './data/embargos.seed';
import { LiquidacionService } from './liquidacion.service';
import { MedidaService } from './medida.service';
import { ReportesService } from './reportes.service';

function iniciar(medidasGuardadas?: unknown) {
  localStorage.clear();
  if (medidasGuardadas) localStorage.setItem('emb.medidas.v1', JSON.stringify(medidasGuardadas));
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({});
  return { rep: TestBed.inject(ReportesService), liq: TestBed.inject(LiquidacionService), medidas: TestBed.inject(MedidaService) };
}
const cerrar = (liq: LiquidacionService) => { for (const c of liq.cedulas()) { liq.aprobar(c); liq.cerrar(c); } };

describe('ReportesService', () => {
  let rep: ReportesService;
  let liq: LiquidacionService;
  let medidas: MedidaService;
  beforeEach(() => ({ rep, liq, medidas } = iniciar()));

  it('antes de cerrar la liquidación no se envía ni se adjunta nada', () => {
    expect(rep.relaciones()).toHaveLength(1);
    expect(rep.enviarRelacion('T-003')).toBe(false);
    expect(rep.registrarComprobante('T-003', ['EMB-0003'], 'TR-1')).toBe(false);
  });

  it('al cerrar, envía la relación una sola vez y deja constancia en el expediente de cada medida', () => {
    cerrar(liq);
    expect(rep.enviarRelacion('T-003')).toBe(true);
    expect(rep.envio('T-003')?.referencia).toBe('cartera@cooperativa.ejemplo.test');
    expect(rep.enviarRelacion('T-003')).toBe(false);
    expect(medidas.bitacoraDe('EMB-0003')[0].detalle).toContain('Relación de retenciones');
  });

  it('adjunta el comprobante al expediente y exige una referencia', () => {
    cerrar(liq);
    expect(rep.registrarComprobante('T-003', ['EMB-0003'], '   ')).toBe(false);
    expect(rep.registrarComprobante('T-003', ['EMB-0003'], 'TR-9981')).toBe(true);
    expect(rep.comprobante('T-003')?.referencia).toBe('TR-9981');
    expect(medidas.bitacoraDe('EMB-0003')[0].detalle).toContain('TR-9981');
  });

  it('lo enviado y adjuntado sobrevive a una recarga y se borra al restablecer', () => {
    cerrar(liq);
    rep.enviarRelacion('T-003');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const rep2 = TestBed.inject(ReportesService);
    expect(rep2.envio('T-003')).not.toBeNull();
    rep2.restablecer();
    expect(rep2.envio('T-003')).toBeNull();
  });

  it('el oficio de una medida no aplicada exige visto bueno de Jurídico antes de enviarse', () => {
    const sinSaldo = MEDIDAS_DEMO.map((m) => (m.id === 'EMB-0001' ? { ...m, limite: 100, saldo: 0 } : m));
    ({ rep, liq } = iniciar(sinSaldo));
    expect(rep.noAplicadas().map((n) => n.medidaId)).toEqual(['EMB-0001']);
    cerrar(liq);
    expect(rep.enviarOficio('EMB-0001')).toBe(false); // sin visto bueno
    expect(rep.darVistoBueno('EMB-0001')).toBe(true);
    expect(rep.darVistoBueno('EMB-0001')).toBe(false);
    expect(rep.enviarOficio('EMB-0001')).toBe(true);
    expect(rep.enviarOficio('EMB-0001')).toBe(false);
    expect(rep.oficioEnviado('EMB-0001')?.referencia).toBe('juzgado.dos@ejemplo.test');
  });

  it('un visto bueno solo se da a una medida que aparece como no aplicada', () => {
    cerrar(liq);
    expect(rep.darVistoBueno('EMB-0003')).toBe(false);
  });
});
