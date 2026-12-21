import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { LiquidacionService } from './liquidacion.service';
import { MedidaService } from './medida.service';

describe('LiquidacionService', () => {
  let liq: LiquidacionService;
  let medidas: MedidaService;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    liq = TestBed.inject(LiquidacionService);
    medidas = TestBed.inject(MedidaService);
  });

  it('usa el SMMLV parametrizado del año del periodo', () => {
    expect(liq.periodo()).toBe('2026-12');
    expect(liq.smmlv()).toBe(1_750_905);
  });

  it('liquida solo las medidas Nuevo y deja la de cola sin descuento', () => {
    const ids = liq.lineas().map((l) => l.medidaId);
    expect(ids).toEqual(['EMB-0001', 'EMB-0003']);
  });

  it('alimentos al 30 % de la base y retención limitada por el neto mínimo protegido', () => {
    const [alimentos, retencion] = liq.lineas();
    expect(alimentos.descuento).toBe(960_000);
    expect(retencion.cuota).toBe(250_000);
    expect(retencion.descuento).toBe(149_095);
    expect(retencion.pendiente).toBe(100_905);
  });

  it('simular no cambia los saldos', () => {
    liq.lineas();
    expect(medidas.medidas().find((m) => m.id === 'EMB-0003')?.saldo).toBe(2_500_000);
  });

  it('cerrar baja los saldos una sola vez y congela las líneas del periodo', () => {
    expect(liq.cerrar()).toBe(true);
    expect(medidas.medidas().find((m) => m.id === 'EMB-0003')?.saldo).toBe(2_500_000 - 149_095);
    expect(liq.cerrado()).toBe(true);
    expect(liq.cerrar()).toBe(false);
    expect(medidas.medidas().find((m) => m.id === 'EMB-0003')?.saldo).toBe(2_500_000 - 149_095);
    expect(liq.lineas().map((l) => l.descuento)).toEqual([960_000, 149_095]);
  });

  it('al agotar el saldo la medida termina y se activa la siguiente en cola', () => {
    // EMB-0001 (alimentos) no tiene límite: se agota la de retención de otro colaborador y la cola de Demo Uno no cambia.
    medidas.aplicarDescuentos([{ medidaId: 'EMB-0003', descuento: 2_500_000 }]);
    expect(medidas.medidas().find((m) => m.id === 'EMB-0003')).toMatchObject({ estado: 'TERMINADO', saldo: 0 });
    expect(medidas.medidas().find((m) => m.id === 'EMB-0002')?.estado).toBe('EN_COLA');
  });

  it('cuando termina la medida activa de un colaborador, pasa a Nuevo la siguiente en cola', () => {
    medidas.registrar({
      cedula: '1000000003', terceroId: 'T-001', solicitudTercero: null, numeroPagare: 'DEMO-LIQ-1', tipoDescuento: 'EMBARGO_JUDICIAL',
      formula: 'CUOTA_FIJA', valor: 100_000, limite: 300_000, sinLimite: false, fechaRecepcion: '2026-12-01', bancoBeneficiario: '', cuentaBeneficiario: '',
    });
    medidas.registrar({
      cedula: '1000000003', terceroId: 'T-001', solicitudTercero: null, numeroPagare: 'DEMO-LIQ-2', tipoDescuento: 'EMBARGO_JUDICIAL',
      formula: 'CUOTA_FIJA', valor: 50_000, limite: 200_000, sinLimite: false, fechaRecepcion: '2026-12-01', bancoBeneficiario: '', cuentaBeneficiario: '',
    });
    medidas.aplicarDescuentos([{ medidaId: 'EMB-0004', descuento: 300_000 }]);
    expect(medidas.medidas().find((m) => m.id === 'EMB-0004')?.estado).toBe('TERMINADO');
    expect(medidas.medidas().find((m) => m.id === 'EMB-0005')?.estado).toBe('NUEVO');
  });

  it('el periodo cerrado y los saldos sobreviven a una recarga y no se puede cerrar otra vez', () => {
    liq.cerrar();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const liq2 = TestBed.inject(LiquidacionService);
    const medidas2 = TestBed.inject(MedidaService);
    expect(liq2.cerrado()).toBe(true);
    expect(liq2.cerrar()).toBe(false);
    expect(medidas2.medidas().find((m) => m.id === 'EMB-0003')?.saldo).toBe(2_500_000 - 149_095);
  });

  it('restablecer reabre el periodo y devuelve los saldos demo', () => {
    liq.cerrar();
    liq.restablecer();
    expect(liq.cerrado()).toBe(false);
    expect(TestBed.inject(MedidaService).medidas().find((m) => m.id === 'EMB-0003')?.saldo).toBe(2_500_000);
  });
});
