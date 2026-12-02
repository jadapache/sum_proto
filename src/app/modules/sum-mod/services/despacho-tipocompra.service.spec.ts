import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { DemoService } from './demo.service';
import { DespachoService } from './despacho.service';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { enviarADespacho } from '../testing/despacho';
import { UsuarioService } from './usuario.service';

const datos = (productoId: number, cantidad: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId, presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL' }
});
async function code(p: Promise<unknown> | (() => unknown)): Promise<string> {
  try { await (typeof p === 'function' ? p() : p); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('DespachoService (TEST-003)', () => {
  let reqs: RequerimientoService, desp: DespachoService, inv: InventarioService, u: UsuarioService;
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); desp = TestBed.inject(DespachoService);
    inv = TestBed.inject(InventarioService); u = TestBed.inject(UsuarioService);
  });

  it('EN_DESPACHO → ATENDIDO, descuenta existencia (simulada), registra documento y evento; sin RFQ', async () => {
    const r = reqs.crear(datos(1001, 10));
    enviarADespacho(reqs, r.id);
    expect(desp.pendientes().map((x) => x.id)).toEqual([r.id]);
    u.cambiar('bodega');
    const ant = inv.existenciaTotal(1001, 'HIC');
    const n = await desp.despachar(r.id, 'CSH-ALM', 10);
    expect(n.estado).toBe('ATENDIDO');
    expect(inv.existenciaTotal(1001, 'HIC')).toBe(ant - 10);
    expect(desp.despachos()).toHaveLength(1);
    expect(TestBed.inject(ExpedienteService).documentosDe(r.id).some((d) => d.tipo === 'DESPACHO')).toBe(true);
    expect(desp.pendientes()).toHaveLength(0);
  });

  it('solo Bodega despacha y solo en EN_DESPACHO', async () => {
    const r = reqs.crear(datos(1001, 10)); enviarADespacho(reqs, r.id);
    expect(await code(desp.despachar(r.id, 'CSH-ALM', 10))).toBe('ROL_NO_AUTORIZADO');
    const p = reqs.crear(datos(1003, 1)); reqs.enviar(p.id); u.cambiar('bodega');
    expect(await code(desp.despachar(p.id, 'CSH-ALM', 1))).toBe('ESTADO_INVALIDO');
  });

  it('valida bodega, cantidad solicitada completa y existencia', async () => {
    const r = reqs.crear(datos(1001, 10)); enviarADespacho(reqs, r.id);
    u.cambiar('bodega');
    expect(await code(desp.despachar(r.id, 'NO-EXISTE', 10))).toBe('VALIDACION');
    expect(await code(desp.despachar(r.id, 'CSH-ALM', 0))).toBe('VALIDACION');
    expect(await code(desp.despachar(r.id, 'CSH-ALM', 4))).toBe('VALIDACION');
    expect(reqs.obtener(r.id).estado).toBe('EN_DESPACHO');
  });

  it('no despacha si la bodega no tiene existencia suficiente (consumida por otro despacho)', async () => {
    const a = reqs.crear(datos(1001, 450)); enviarADespacho(reqs, a.id);
    const b = reqs.crear(datos(1001, 100)); enviarADespacho(reqs, b.id);
    u.cambiar('bodega');
    await desp.despachar(a.id, 'CSH-ALM', 450); // quedan 50
    expect(await code(desp.despachar(b.id, 'CSH-ALM', 100))).toBe('VALIDACION');
  });
});

describe('Tipo de compra (TEST-040, RULE-030)', () => {
  let reqs: RequerimientoService, u: UsuarioService, id: string;
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    id = reqs.crear(datos(1003, 2)).id; reqs.enviar(id);
    const flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
  });

  it('RFQ sin tipo de compra → TIPO_COMPRA_REQUERIDO; con tipo asignado por Compras → EN_COTIZACION', async () => {
    u.cambiar('compras');
    expect(reqs.obtener(id).estado).toBe('APROBADO');
    expect(await code(() => reqs.aplicar(id, 'enviarRFQ', { rfqValida: true, tipoCompraId: reqs.obtener(id).tipoCompraId }))).toBe('TIPO_COMPRA_REQUERIDO');
    const a = reqs.asignarTipoCompra(id, 2);
    expect(a.tipoCompraId).toBe(2);
    expect(a.estado).toBe('APROBADO');
    expect(reqs.aplicar(id, 'enviarRFQ', { rfqValida: true, tipoCompraId: a.tipoCompraId }).estado).toBe('EN_COTIZACION');
  });

  it('solo Compras asigna y el tipo debe existir en el catálogo', async () => {
    u.cambiar('solicitante');
    expect(await code(() => reqs.asignarTipoCompra(id, 1))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(await code(() => reqs.asignarTipoCompra(id, 99))).toBe('VALIDACION');
  });

});
