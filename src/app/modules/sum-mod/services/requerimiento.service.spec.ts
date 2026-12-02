import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionService } from './aprobacion.service';
import { CatalogoService } from './catalogo.service';
import { DatosItem, DatosRequerimiento, RequerimientoService, migrarRequerimientos } from './requerimiento.service';
import { cantidadTotal } from '../domain/items-requerimiento';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { DemoService } from './demo.service';

function datos(over: Partial<DatosItem> = {}, extra: Partial<DatosRequerimiento> = {}): DatosRequerimiento {
  return {
    sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'Necesidad del servicio',
    impactoClinico: 'ALTO',
    items: [{ productoId: 1001, presentacionId: 3, cantidad: 10, cantidadMensual: 10, modalidadConsumo: 'CONSTANTE', formaFacturacion: 'CONSUMO', ...over }],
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
    expect(a.etapa).toBe('BORRADOR');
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
    expect(r.items[0].esNuevo).toBe(true);
  });

  it('se edita en BORRADOR y deja de editarse con la primera firma', () => {
    const r = svc.crear(datos());
    expect(svc.editar(r.id, datos({ cantidad: 3 })).items[0].cantidad).toBe(3);
    svc.enviar(r.id);
    svc.aplicar(r.id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
    expect(code(() => svc.editar(r.id, datos()))).toBe('ESTADO_INVALIDO');
  });

  it('cancelar desde BORRADOR → CANCELADO; luego no se puede enviar', () => {
    const r = svc.crear(datos());
    expect(svc.cancelar(r.id).cancelacion).toMatchObject({ actor: 'ACT-01' });
    expect(code(() => svc.enviar(r.id))).toBe('ESTADO_INVALIDO');
  });

  describe('Pendiente (D-011, WI-016)', () => {
    const sinStock = () => svc.crear(datos({ productoId: 1002, cantidad: 100 }));

    it('se edita en Pendiente mientras no se haya firmado el primer nivel', () => {
      const r = sinStock();
      svc.enviar(r.id);
      expect(svc.obtener(r.id).etapa).toBe('PENDIENTE_APROBACION');
      expect(svc.editable(svc.obtener(r.id))).toBe(true);
      expect(svc.editar(r.id, datos({ productoId: 1002, cantidad: 80 })).items[0].cantidad).toBe(80);
      expect(svc.obtener(r.id).etapa).toBe('PENDIENTE_APROBACION');
    });

    it('tras la primera firma ya no se edita', () => {
      const r = sinStock();
      svc.enviar(r.id);
      svc.aplicar(r.id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
      expect(svc.editable(svc.obtener(r.id))).toBe(false);
      expect(code(() => svc.editar(r.id, datos({ productoId: 1002, cantidad: 80 })))).toBe('ESTADO_INVALIDO');
    });

    it('el Servicio cancela en Pendiente con motivo y queda en la trazabilidad', () => {
      const r = sinStock();
      svc.enviar(r.id);
      expect(code(() => svc.cancelar(r.id, ' '))).toBe('OBSERVACION_REQUERIDA');
      expect(svc.cancelar(r.id, 'Ya no se requiere').cancelacion?.motivo).toBe('Ya no se requiere');
    });

    it('otro rol no puede cancelar', () => {
      const r = sinStock();
      svc.enviar(r.id);
      TestBed.inject(UsuarioService).cambiar('compras');
      expect(code(() => svc.cancelar(r.id, 'x'))).toBe('ROL_NO_AUTORIZADO');
    });
  });

  it('D-011: con stock suficiente la solicitud también queda Pendiente de firmas (TR-01, TR-04)', () => {
    const r = svc.crear(datos({ productoId: 1001, cantidad: 10 }));
    const res = svc.enviar(r.id);
    expect(res.existencia).toBeGreaterThanOrEqual(10);
    expect(res.ruta).toBe('APROBACION');
    expect(res.requerimiento.etapa).toBe('PENDIENTE_APROBACION');
    expect(traza.porRequerimiento(r.id).map((e) => e.transicionId)).toEqual([null, 'TR-01', 'TR-04']);
  });

  it('RULE-003: sin stock → PENDIENTE_APROBACION en nivel 1 (TR-04)', () => {
    const r = svc.crear(datos({ productoId: 1003, cantidad: 2 }));
    const res = svc.enviar(r.id);
    expect(res.ruta).toBe('APROBACION');
    expect(res.requerimiento.etapa).toBe('PENDIENTE_APROBACION');
    expect(res.requerimiento.nivelAprobacionActual).toBe(1);
  });

  it('existencia parcial se trata como insuficiente (Q-021 PROPUESTO)', () => {
    const r = svc.crear(datos({ productoId: 1002, cantidad: 100 }));
    expect(svc.enviar(r.id).requerimiento.etapa).toBe('PENDIENTE_APROBACION');
  });

  it('insumo nuevo va a aprobación', () => {
    const r = svc.crear(datos({ productoId: null, descripcionNuevo: 'Nuevo' }));
    expect(svc.enviar(r.id).ruta).toBe('APROBACION');
  });

  it('la aprobación tiene la cadena de cuatro niveles (D-014)', () => {
    expect(TestBed.inject(AprobacionService).nivelesActivos()).toEqual([1, 2, 3, 4]);
  });

  it('catálogo de insumos excluye medicamentos', () => {
    const c = TestBed.inject(CatalogoService);
    expect(c.insumos().every((p) => p.tipoProducto === 3)).toBe(true);
    expect(c.insumos('paracetamol')).toHaveLength(0);
  });

  describe('solicitud con varios insumos (R-DCS 101-01, WI-022)', () => {
    const dos = (): DatosRequerimiento => datos({}, { items: [
      { productoId: 1001, presentacionId: 3, cantidad: 10, cantidadMensual: 10, modalidadConsumo: 'CONSTANTE', formaFacturacion: 'CONSUMO' },
      { productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }
    ] });

    it('guarda todas las líneas, las evalúa por separado al enviar y suma la cantidad', () => {
      const svc = TestBed.inject(RequerimientoService);
      TestBed.inject(UsuarioService).cambiar('solicitante');
      const r = svc.crear(dos());
      expect(r.items).toHaveLength(2);
      const env = svc.enviar(r.id);
      expect(env.existencias).toHaveLength(2);
      expect(cantidadTotal(env.requerimiento)).toBe(12);
    });

    it('rechaza un insumo repetido, una línea inválida y una lista vacía', () => {
      const svc = TestBed.inject(RequerimientoService);
      TestBed.inject(UsuarioService).cambiar('solicitante');
      const repetido = datos({}, { items: [dos().items[0], { ...dos().items[0], cantidad: 3 }] });
      expect(() => svc.crear(repetido)).toThrow(/no puede repetirse/);
      expect(() => svc.crear(datos({}, { items: [dos().items[0], { ...dos().items[1], cantidad: 0 }] }))).toThrow();
      expect(() => svc.crear(datos({}, { items: [] }))).toThrow();
    });

    it('una solicitud guardada con un solo insumo (item) pasa a la lista de insumos', () => {
      const [r] = migrarRequerimientos([{ id: 'x', etapa: 'BORRADOR', estado: 'SOLICITADO', item: { productoId: 1001, cantidad: 4 } }]);
      expect(r.items).toEqual([{ productoId: 1001, cantidad: 4 }]);
      expect(r).not.toHaveProperty('item');
    });
  });
});
