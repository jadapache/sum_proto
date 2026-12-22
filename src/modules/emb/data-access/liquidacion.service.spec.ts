import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ROL_AUXILIAR_NOMINA, ROL_PROFESIONAL_NOMINA, RolDemoService } from '@sahi/common';
import { criteriosRevision } from '../domain/notificacion';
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
    expect(ids).toEqual(['1', '3']);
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
    expect(medidas.medidas().find((m) => m.id === '3')?.saldo).toBe(2_500_000);
  });

  it('aprobar y cerrar son por colaborador: cerrar a uno no toca al otro', () => {
    const [a, b] = liq.cedulas();
    expect(liq.cerrar(b)).toBe(false); // sin aprobar no se cierra
    expect(liq.aprobar(b)).toBe(true);
    expect(liq.aprobadaDe(a)).toBe(false);
    expect(liq.cerrar(b)).toBe(true);
    expect(medidas.medidas().find((m) => m.id === '3')?.saldo).toBe(2_500_000 - 149_095);
    expect(liq.cerradaDe(b)).toBe(true);
    expect(liq.cerradaDe(a)).toBe(false);
    expect(liq.cerrado()).toBe(false); // falta el otro colaborador
    expect(liq.cerrar(b)).toBe(false); // una sola vez
    expect(medidas.medidas().find((m) => m.id === '3')?.saldo).toBe(2_500_000 - 149_095);
  });

  it('el periodo queda cerrado cuando se cierra el último colaborador y congela las líneas', () => {
    for (const c of liq.cedulas()) { liq.aprobar(c); liq.cerrar(c); }
    expect(liq.cerrado()).toBe(true);
    expect(liq.totalCerradas()).toBe(liq.cedulas().length);
    expect(liq.lineas().map((l) => l.descuento)).toEqual([960_000, 149_095]);
  });

  it('al agotar el saldo la medida termina y se activa la siguiente en cola', () => {
    // 1 (alimentos) no tiene límite: se agota la de retención de otro colaborador y la cola de Demo Uno no cambia.
    medidas.aplicarDescuentos([{ medidaId: '3', descuento: 2_500_000 }]);
    expect(medidas.medidas().find((m) => m.id === '3')).toMatchObject({ estado: 'TERMINADO', saldo: 0 });
    expect(medidas.medidas().find((m) => m.id === '2')?.estado).toBe('EN_COLA');
  });

  it('cuando termina la medida activa de un colaborador, pasa a Nuevo la siguiente en cola', () => {
    const base = {
      cedula: '1000000003', terceroId: 'T-001', solicitudTercero: null, tipoDescuento: 'EMBARGO_JUDICIAL' as const, formula: 'CUOTA_FIJA' as const, sinLimite: false,
      fechaRecepcion: '2026-12-01', bancoBeneficiario: '', cuentaBeneficiario: '', documento: { nombre: 'oficio.pdf', tamano: 1 },
      datosBanco: { radicado: '11001400300120260009900', demandanteTipoId: 'CC' as const, demandanteId: '55', demandanteApellidos: 'Uno', demandanteNombres: 'Dos' },
    };
    const rol = TestBed.inject(RolDemoService);
    rol.fijar(ROL_AUXILIAR_NOMINA);
    medidas.registrar({ ...base, numeroPagare: 'DEMO-LIQ-1', valor: 100_000, limite: 300_000 });
    medidas.registrar({ ...base, numeroPagare: 'DEMO-LIQ-2', valor: 50_000, limite: 200_000 });
    rol.fijar(ROL_PROFESIONAL_NOMINA);
    for (const id of ['6', '7']) medidas.aprobarRevision(id, criteriosRevision(medidas.medidas().find((m) => m.id === id)!));
    medidas.aplicarDescuentos([{ medidaId: '6', descuento: 300_000 }]);
    expect(medidas.medidas().find((m) => m.id === '6')?.estado).toBe('TERMINADO');
    expect(medidas.medidas().find((m) => m.id === '7')?.estado).toBe('NUEVO');
  });

  it('el cierre de un colaborador y los saldos sobreviven a una recarga y no se puede cerrar otra vez', () => {
    const [, b] = liq.cedulas();
    liq.aprobar(b);
    liq.cerrar(b);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const liq2 = TestBed.inject(LiquidacionService);
    const medidas2 = TestBed.inject(MedidaService);
    expect(liq2.cerradaDe(b)).toBe(true);
    expect(liq2.cerrar(b)).toBe(false);
    expect(medidas2.medidas().find((m) => m.id === '3')?.saldo).toBe(2_500_000 - 149_095);
  });

  it('restablecer reabre el periodo y devuelve los saldos demo', () => {
    for (const c of liq.cedulas()) { liq.aprobar(c); liq.cerrar(c); }
    liq.restablecer();
    expect(liq.cerrado()).toBe(false);
    expect(liq.totalCerradas()).toBe(0);
    expect(TestBed.inject(MedidaService).medidas().find((m) => m.id === '3')?.saldo).toBe(2_500_000);
  });

  it('la bandeja consolida por colaborador y marca lo que hay que revisar', () => {
    const filas = liq.prenomina();
    expect(filas.length).toBeGreaterThan(0);
    expect(filas.reduce((t, f) => t + f.descuento, 0)).toBe(liq.totalDescuento());
    expect(filas.some((f) => f.estado === 'REVISAR')).toBe(true); // hay una medida limitada por tope
    expect(new Set(filas.map((f) => f.cedula)).size).toBe(filas.length);
  });

  it('aprobar guarda quién y cuánto, vale solo para el cálculo del colaborador y se pierde si cambia', () => {
    const [a, b] = liq.cedulas();
    expect(liq.aprobadaDe(b)).toBe(false);
    expect(liq.aprobar(b, new Date('2026-12-18T10:00:00Z'))).toBe(true);
    expect(liq.aprobadaDe(b)).toBe(true);
    expect(liq.aprobadaDe(a)).toBe(false);
    expect(liq.aprobacionDe(b)).toMatchObject({ usuario: 'Profesional de nómina', total: liq.totalDescuentoDe(b) });
    expect(liq.aprobar(b)).toBe(false); // ya aprobado
    medidas.suspender('3'); // cambia el cálculo de ese colaborador
    expect(liq.aprobadaDe(b)).toBe(false);
    expect(liq.desactualizadaDe(b)).toBe(true);
    expect(liq.cerrar(b)).toBe(false);
  });

  it('una medida sin revisión de calidad bloquea la aprobación', () => {
    const sinRevision = medidas.medidas().map((m) => (m.id === '3' ? { ...m, revision: undefined } : m));
    localStorage.setItem('emb.medidas.v1', JSON.stringify(sinRevision));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const liq2 = TestBed.inject(LiquidacionService);
    expect(liq2.bloqueadas()).toBe(1);
    expect(liq2.prenomina().find((f) => f.estado === 'BLOQUEADA')?.observaciones.join(' ')).toContain('sin revisar');
    const bloqueado = liq2.cedulas().find((c) => liq2.bloqueadaDe(c))!;
    expect(liq2.puedeAprobarA(bloqueado)).toBe(false);
    expect(liq2.aprobar(bloqueado)).toBe(false);
    const libre = liq2.cedulas().find((c) => !liq2.bloqueadaDe(c))!;
    expect(liq2.aprobar(libre)).toBe(true); // el bloqueo de uno no frena al otro
  });

  it('la aprobación sobrevive a una recarga', () => {
    const [, b] = liq.cedulas();
    liq.aprobar(b);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(LiquidacionService).aprobadaDe(b)).toBe(true);
  });
});
