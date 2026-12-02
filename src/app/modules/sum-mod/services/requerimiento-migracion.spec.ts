import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RequerimientoService, migrarRequerimientos } from './requerimiento.service';

const anterior = (estado: string, extra: Record<string, unknown> = {}) => ({
  id: estado, numero: `REQ-${estado}`, estado, devuelto: false, motivoDevolucion: null, nivelDevolucion: null,
  fechaModifica: '2026-01-01T00:00:00Z', solicitanteUsuario: 'solicitante', ...extra
});

describe('migración de solicitudes guardadas con el modelo anterior (D-011)', () => {
  it('lleva el estado de 20 valores a estado oficial + etapa y descarta las marcas de devolución', () => {
    const [r] = migrarRequerimientos([anterior('EN_COMPARATIVO')]);
    expect(r).toMatchObject({ estado: 'COTIZACION', etapa: 'EN_COMPARATIVO', cancelacion: null });
    expect(r).not.toHaveProperty('devuelto');
    expect(r).not.toHaveProperty('motivoDevolucion');
    expect(r).not.toHaveProperty('nivelDevolucion');
  });

  it('agrupa cada estado anterior en uno de los cinco', () => {
    const esperado: Record<string, string> = {
      BORRADOR: 'PENDIENTE', PENDIENTE_APROBACION: 'PENDIENTE', APROBADO: 'EN_REVISION', EN_DESPACHO: 'EN_REVISION',
      EN_COTIZACION: 'COTIZACION', EN_ORDEN_COMPRA: 'COTIZACION', OC_EMITIDA: 'ENVIADO', RECEPCION_PARCIAL: 'ENVIADO',
      ATENDIDO: 'RECIBIDO', CERRADO: 'RECIBIDO'
    };
    for (const [e, nuevo] of Object.entries(esperado)) expect(migrarRequerimientos([anterior(e)])[0].estado).toBe(nuevo);
  });

  it('rechazada o cancelada pasa a marca de cancelación', () => {
    for (const e of ['RECHAZADO', 'CANCELADO']) {
      const [r] = migrarRequerimientos([anterior(e)]);
      expect(r.cancelacion).toMatchObject({ actor: 'ACT-01', usuario: 'solicitante' });
      expect(r.estado).toBe('PENDIENTE');
    }
  });

  it('los datos ya vigentes pasan sin cambios', () => {
    const vigente = { id: 'x', estado: 'ENVIADO', etapa: 'OC_ENVIADA', cancelacion: null };
    expect(migrarRequerimientos([vigente])).toEqual([vigente]);
  });
});

describe('RequerimientoService lee datos del modelo anterior', () => {
  beforeEach(() => {
    localStorage.setItem('sum.requerimientos.v1', JSON.stringify([anterior('OC_ENVIADA')]));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
  });

  it('al iniciar migra lo guardado', () => {
    const r = TestBed.inject(RequerimientoService).lista()[0];
    expect(r).toMatchObject({ estado: 'ENVIADO', etapa: 'OC_ENVIADA' });
  });
});
