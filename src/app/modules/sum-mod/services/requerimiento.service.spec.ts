import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionService } from './aprobacion.service';
import { CatalogoService } from './catalogo.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { DemoService } from './demo.service';

function datos(over: Partial<DatosRequerimiento['item']> = {}, extra: Partial<DatosRequerimiento> = {}): DatosRequerimiento {
  return {
    sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'Necesidad del servicio',
    impactoClinico: 'ALTO',
    item: { productoId: 1001, presentacionId: 3, cantidad: 10, modalidadConsumo: 'CONSTANTE', ...over },
    ...extra
  };
}

function code(fn: () => unknown): string {
  try { fn(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('RequerimientoService', () => {
  let svc: RequerimientoService;
  let traza: TrazabilidadService;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    svc = TestBed.inject(RequerimientoService);
    traza = TestBed.inject(TrazabilidadService);
  });

  it('crea en BORRADOR con REQ-ID único y evento de trazabilidad (RULE-023)', () => {
    const a = svc.crear(datos());
    const b = svc.crear(datos());
    expect(a.estado).toBe('BORRADOR');
    expect(a.numero).toMatch(/^REQ-\d{4}-00001$/);
    expect(b.numero).toMatch(/-00002$/);
    expect(traza.porRequerimiento(a.id)).toHaveLength(1);
  });

  it('RULE-001: exige datos obligatorios', () => {
    expect(code(() => svc.crear(datos({ cantidad: 0 })))).toBe('VALIDACION');
    expect(code(() => svc.crear(datos({}, { justificacion: ' ' })))).toBe('VALIDACION');
    expect(code(() => svc.crear(datos({ productoId: null, descripcionNuevo: '' })))).toBe('VALIDACION');
  });

  it('RULE-024: rechaza productos que no son insumos', () => {
    expect(code(() => svc.crear(datos({ productoId: 2001 })))).toBe('PRODUCTO_FUERA_ALCANCE');
  });

  it('insumo nuevo se marca esNuevo (RULE-007)', () => {
    const r = svc.crear(datos({ productoId: null, descripcionNuevo: 'Insumo nuevo X' }));
    expect(r.item.esNuevo).toBe(true);
  });

  it('solo se edita en BORRADOR', () => {
    const r = svc.crear(datos());
    expect(svc.editar(r.id, datos({ cantidad: 3 })).item.cantidad).toBe(3);
    svc.enviar(r.id);
    expect(code(() => svc.editar(r.id, datos()))).toBe('ESTADO_INVALIDO');
  });

  it('cancelar desde BORRADOR → CANCELADO; luego no se puede enviar', () => {
    const r = svc.crear(datos());
    expect(svc.cancelar(r.id).estado).toBe('CANCELADO');
    expect(code(() => svc.enviar(r.id))).toBe('ESTADO_INVALIDO');
  });

  it('RULE-003: stock suficiente → EN_DESPACHO (TR-01, TR-03)', () => {
    const r = svc.crear(datos({ productoId: 1001, cantidad: 10 }));
    const res = svc.enviar(r.id);
    expect(res.ruta).toBe('DESPACHO');
    expect(res.requerimiento.estado).toBe('EN_DESPACHO');
    expect(traza.porRequerimiento(r.id).map((e) => e.transicionId)).toEqual([null, 'TR-01', 'TR-03']);
  });

  it('RULE-003: sin stock → PENDIENTE_APROBACION en nivel 1 (TR-04)', () => {
    const r = svc.crear(datos({ productoId: 1003, cantidad: 2 }));
    const res = svc.enviar(r.id);
    expect(res.ruta).toBe('APROBACION');
    expect(res.requerimiento.estado).toBe('PENDIENTE_APROBACION');
    expect(res.requerimiento.nivelAprobacionActual).toBe(1);
  });

  it('existencia parcial se trata como insuficiente (Q-021 PROPUESTO)', () => {
    const r = svc.crear(datos({ productoId: 1002, cantidad: 100 }));
    expect(svc.enviar(r.id).requerimiento.estado).toBe('PENDIENTE_APROBACION');
  });

  it('insumo nuevo va a aprobación', () => {
    const r = svc.crear(datos({ productoId: null, descripcionNuevo: 'Nuevo' }));
    expect(svc.enviar(r.id).ruta).toBe('APROBACION');
  });

  it('el nivel inicial respeta niveles adicionales configurados', () => {
    const ap = TestBed.inject(AprobacionService);
    expect(ap.nivelesActivos()).toEqual([1, 2]);
    ap.setActivo(3, true);
    ap.setActivo(1, false); // niveles 1–2 no se pueden desactivar
    expect(ap.nivelesActivos()).toEqual([1, 2, 3]);
    ap.setActivo(3, false);
  });

  it('devolver deja BORRADOR marcado devuelto con motivo (TR-09)', () => {
    const r = svc.crear(datos({ productoId: 1003 }));
    svc.enviar(r.id);
    expect(code(() => svc.aplicar(r.id, 'devolver', { motivo: '' }))).toBe('OBSERVACION_REQUERIDA');
    const d = svc.aplicar(r.id, 'devolver', { motivo: 'Falta soporte' });
    expect(d.estado).toBe('BORRADOR');
    expect(d.devuelto).toBe(true);
    expect(d.motivoDevolucion).toBe('Falta soporte');
    expect(d.nivelDevolucion).toBe(1);
  });

  it('catálogo de insumos excluye medicamentos', () => {
    const c = TestBed.inject(CatalogoService);
    expect(c.insumos().every((p) => p.tipoProducto === 3)).toBe(true);
    expect(c.insumos('paracetamol')).toHaveLength(0);
  });
});
