import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { BorradorMedida } from '../domain/registro-medida';
import { MedidaService } from './medida.service';

function borrador(p: Partial<BorradorMedida> = {}): BorradorMedida {
  return {
    cedula: '1000000002', terceroId: 'T-001', solicitudTercero: null, numeroPagare: 'DEMO-NUEVO-1', tipoDescuento: 'EMBARGO_JUDICIAL',
    formula: 'CUOTA_FIJA', valor: 100000, limite: 1000000, sinLimite: false, fechaRecepcion: '2026-12-01',
    bancoBeneficiario: '', cuentaBeneficiario: '', ...p,
  };
}

describe('MedidaService', () => {
  let svc: MedidaService;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    svc = TestBed.inject(MedidaService);
  });

  it('una medida sobre un colaborador que ya tiene otra queda En cola', () => {
    const r = svc.registrar(borrador());
    expect(r.ok && r.medida.estado).toBe('EN_COLA');
  });

  it('el primer registro de un colaborador sin medidas queda Nuevo, con saldo igual al límite y consecutivo', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003' }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.medida.estado).toBe('NUEVO');
      expect(r.medida.saldo).toBe(1000000);
      expect(r.medida.id).toBe('EMB-0004');
    }
  });

  it('con tercero por crear queda Pendiente por tercero y registra la solicitud a Contabilidad', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003', terceroId: null, solicitudTercero: { nombre: 'Juzgado Demo 9', nit: '', tipo: 'JUZGADO', observaciones: '' } }));
    expect(r.ok && r.medida.estado).toBe('PENDIENTE_TERCERO');
    expect(svc.solicitudesTercero().map((s) => s.nombre)).toEqual(['Juzgado Demo 9']);
  });

  it('un reenvío del mismo pagaré no crea medida nueva', () => {
    const antes = svc.medidas().length;
    const r = svc.registrar(borrador({ cedula: '1000000001', terceroId: 'T-002', numeroPagare: 'demo-2026-00101' }));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reenvio).toBe(true);
    expect(svc.medidas().length).toBe(antes);
  });

  it('rechaza un borrador inválido sin guardar nada', () => {
    const antes = svc.medidas().length;
    const r = svc.registrar(borrador({ numeroPagare: '' }));
    expect(!r.ok && r.errores['numeroPagare']).toBeDefined();
    expect(svc.medidas().length).toBe(antes);
  });

  it('levantar la medida activa pasa a Nuevo la siguiente en cola', () => {
    svc.levantar('EMB-0001');
    const m = (id: string) => svc.medidas().find((x) => x.id === id)?.estado;
    expect(m('EMB-0001')).toBe('LEVANTADO');
    expect(m('EMB-0002')).toBe('NUEVO');
  });

  it('levantar una medida que estaba en cola no mueve a las demás', () => {
    svc.levantar('EMB-0002');
    expect(svc.medidas().find((x) => x.id === 'EMB-0001')?.estado).toBe('NUEVO');
    expect(svc.medidas().find((x) => x.id === 'EMB-0002')?.estado).toBe('LEVANTADO');
  });

  it('lo registrado se guarda en localStorage y sobrevive a una recarga', () => {
    svc.registrar(borrador({ cedula: '1000000003' }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const recargado = TestBed.inject(MedidaService);
    expect(recargado.medidas().length).toBe(4);
    expect(recargado.medidas().find((m) => m.id === 'EMB-0004')?.estado).toBe('NUEVO');
  });

  it('restablecer vuelve a los datos demo y borra lo guardado', () => {
    svc.registrar(borrador({ cedula: '1000000003' }));
    svc.restablecer();
    expect(svc.medidas().length).toBe(3);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(MedidaService).medidas().length).toBe(3);
  });
});
