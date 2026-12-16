import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { TrazabilidadService } from './trazabilidad.service';

describe('TrazabilidadService (RULE-023)', () => {
  let svc: TrazabilidadService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    svc = TestBed.inject(TrazabilidadService);
    svc.restablecer();
  });

  it('registra eventos en orden y los filtra por requerimiento', () => {
    svc.registrar({ requerimientoId: 'a', estadoAnterior: null, estadoNuevo: 'BORRADOR', evento: 'crear', usuario: 'u1' });
    svc.registrar({ requerimientoId: 'b', estadoAnterior: null, estadoNuevo: 'BORRADOR', evento: 'crear', usuario: 'u2' });
    svc.registrar({ requerimientoId: 'a', estadoAnterior: 'BORRADOR', estadoNuevo: 'ENVIADO', evento: 'enviar', transicionId: 'TR-01', usuario: 'u1' });

    const a = svc.porRequerimiento('a');
    expect(a.map((e) => e.evento)).toEqual(['crear', 'enviar']);
    expect(a[1].transicionId).toBe('TR-01');
    expect(svc.total()).toBe(3);
  });

  it('restablecer limpia la bitácora', () => {
    svc.registrar({ requerimientoId: 'a', estadoAnterior: null, estadoNuevo: 'BORRADOR', evento: 'crear', usuario: 'u' });
    svc.restablecer();
    expect(svc.total()).toBe(0);
  });
});
