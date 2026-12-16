import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { EnvioOcService } from './envio-oc.service';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { OrdenCompraService } from './orden-compra.service';
import { RecepcionService } from './recepcion.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';
import { firmarTodas } from '../testing/firmas';
import { estadoDeEtapa } from '../../domain/migracion-estados';

const futuro = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
const pasado = new Date(Date.now() - 864e5 * 2).toISOString().slice(0, 10);
const rec = (cantidad: number, o: Record<string, unknown> = {}) => ({ cantidad, lote: 'L-001', vencimiento: futuro, ...o });
async function codigo(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('RecepcionService (TEST-030, TEST-031)', () => {
  let reqs: RequerimientoService, rcp: RecepcionService, u: UsuarioService, id: string;

  /** Lleva un requerimiento (producto 1003, cantidad 10) hasta OC_ENVIADA y deja al usuario como Bodega. */
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    TestBed.inject(OrdenCompraService).registrarRecibido('demo-req-4', 20); // cierra la OC 12 de demo del mismo producto
    reqs = TestBed.inject(RequerimientoService); rcp = TestBed.inject(RecepcionService); u = TestBed.inject(UsuarioService);
    const envio = TestBed.inject(EnvioOcService);
    envio.retardoMs = 0;
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService), oc = TestBed.inject(OrdenCompraService);
    u.cambiar('solicitante');
    id = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1003, presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    }).id;
    reqs.enviar(id);
    const flujo = TestBed.inject(AprobacionFlujoService);
    await firmarTodas(id);
    u.cambiar('compras');
    verificar(id);
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, { proveedorId: 2, valorUnitario: 100, ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 });
    cot.cerrarOfertas(id);
    revisarOferta(id, o.id);
    await comp.seleccionar(id, o.id);
    TestBed.inject(CatalogacionService).continuar(id);
    oc.generarBorrador(id);
    await oc.emitir(id, { sedeEntregaId: 'HIC', direccionEntrega: 'Calle 1', modalidadPago: 'Contado' });
    await envio.enviar(id);
    u.cambiar('bodega');
  });

  it('recepción parcial deja RECEPCION_PARCIAL y la total posterior cierra (TEST-030/031)', async () => {
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
    expect(rcp.pendientes().map((r) => r.id)).toEqual([id]);
    const a = await rcp.recibir(id, rec(4));
    expect(a.requerimiento.etapa).toBe('RECEPCION_PARCIAL');
    expect(rcp.pendiente(id)).toBe(6);
    expect(rcp.pendientes().map((r) => r.id)).toEqual([id]);
    const b = await rcp.recibir(id, rec(6, { lote: 'L-002' }));
    expect(b.requerimiento.etapa).toBe('CERRADO');
    expect(b.recepcion).toMatchObject({ acumulado: 10, cantidadOC: 10 });
    expect(rcp.pendientes()).toHaveLength(0);
    expect(rcp.recepcionesDe(id).map((r) => r.lote)).toEqual(['L-001', 'L-002']);
  });

  it('recibir más de lo pendiente → CANTIDAD_EXCEDE', async () => {
    expect(await codigo(() => rcp.recibir(id, rec(11)))).toBe('CANTIDAD_EXCEDE');
    await rcp.recibir(id, rec(4));
    expect(await codigo(() => rcp.recibir(id, rec(7)))).toBe('CANTIDAD_EXCEDE');
    expect(reqs.obtener(id).etapa).toBe('RECEPCION_PARCIAL');
    expect(rcp.recibido(id)).toBe(4);
  });

  it('valida cantidad, lote y vencimiento sin registrar nada', async () => {
    expect(await codigo(() => rcp.recibir(id, rec(0)))).toBe('VALIDACION');
    expect(await codigo(() => rcp.recibir(id, rec(1.5)))).toBe('VALIDACION');
    expect(await codigo(() => rcp.recibir(id, rec(2, { lote: ' ' })))).toBe('VALIDACION');
    expect(await codigo(() => rcp.recibir(id, rec(2, { vencimiento: pasado })))).toBe('VALIDACION');
    expect(await codigo(() => rcp.recibir(id, rec(2, { vencimiento: '' })))).toBe('VALIDACION');
    expect(rcp.recepciones()).toHaveLength(0);
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
  });

  it('movimiento de inventario simulado, documento por recepción y bitácora', async () => {
    const inv = TestBed.inject(InventarioService);
    const antes = inv.existenciaTotal(1003, 'HIC');
    await rcp.recibir(id, rec(4));
    await rcp.recibir(id, rec(6));
    expect(inv.existenciaTotal(1003, 'HIC')).toBe(antes + 10);
    expect(inv.movimientos().filter((m) => m.motivo === 'RECEPCION').map((m) => m.delta)).toEqual([4, 6]);
    const docs = TestBed.inject(ExpedienteService).documentosDe(id).filter((d) => d.tipo === 'RECEPCION');
    expect(docs).toHaveLength(2);
    const eventos = TestBed.inject(TrazabilidadService).porRequerimiento(id).filter((e) => e.evento === 'recibir');
    expect(eventos.map((e) => e.estadoNuevo)).toEqual(['RECEPCION_PARCIAL', 'CERRADO']);
  });

  it('la OC con saldo sigue bloqueando duplicados; al completarse se libera (RULE-019)', async () => {
    const oc = TestBed.inject(OrdenCompraService);
    expect(oc.buscarDuplicada(1003)?.saldo).toBe(10);
    await rcp.recibir(id, rec(4));
    expect(oc.ordenDe(id)?.cantidadRecibida).toBe(4);
    expect(oc.buscarDuplicada(1003)?.saldo).toBe(6);
    await rcp.recibir(id, rec(6));
    expect(oc.buscarDuplicada(1003)).toBeNull();
  });

  it('WI-041: la recepción total cierra el requerimiento (Cerrado) y la OC sin saldo ya no bloquea duplicidad', async () => {
    const oc = TestBed.inject(OrdenCompraService);
    const { requerimiento } = await rcp.recibir(id, rec(10));
    expect(requerimiento.etapa).toBe('CERRADO');
    expect(estadoDeEtapa(requerimiento.etapa)).toBe('CERRADO');
    expect(rcp.pendiente(id)).toBe(0);
    expect(oc.buscarDuplicada(1003)).toBeNull();
  });

  it('solo Bodega recibe y solo en OC_ENVIADA/RECEPCION_PARCIAL', async () => {
    u.cambiar('compras');
    expect(await codigo(() => rcp.recibir(id, rec(1)))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('bodega');
    await rcp.recibir(id, rec(10));
    expect(reqs.obtener(id).etapa).toBe('CERRADO');
    expect(await codigo(() => rcp.recibir(id, rec(1)))).toBe('ESTADO_INVALIDO');
  });
});

describe('RecepcionService con varias líneas (WI-024)', () => {
  let reqs: RequerimientoService, rcp: RecepcionService, u: UsuarioService, id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); rcp = TestBed.inject(RecepcionService); u = TestBed.inject(UsuarioService);
    const envio = TestBed.inject(EnvioOcService);
    envio.retardoMs = 0;
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService), oc = TestBed.inject(OrdenCompraService);
    u.cambiar('solicitante');
    const linea = (productoId: number, cantidad: number) => ({ productoId, presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL' as const, formaFacturacion: 'CONSUMO' as const });
    id = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [linea(1005, 4), linea(1004, 3)]
    }).id;
    reqs.enviar(id);
    await firmarTodas(id);
    u.cambiar('compras');
    verificar(id);
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, { proveedorId: 2, preciosLinea: [100, 50], ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 });
    cot.cerrarOfertas(id);
    revisarOferta(id, o.id);
    await comp.seleccionar(id, o.id);
    TestBed.inject(CatalogacionService).continuar(id);
    oc.generarBorrador(id);
    await oc.emitir(id, { sedeEntregaId: 'HIC', direccionEntrega: 'Calle 1', modalidadPago: 'Contado' });
    await envio.enviar(id);
    u.cambiar('bodega');
  });

  it('el saldo y el cierre se calculan por línea', async () => {
    expect(rcp.lineasDe(id).map((l) => [l.productoId, l.ordenado, l.pendiente])).toEqual([[1005, 4, 4], [1004, 3, 3]]);
    // con varias líneas hay que indicar cuál se recibe
    expect(await codigo(() => rcp.recibir(id, rec(1)))).toBe('VALIDACION');
    // no se puede recibir de una línea más de lo que le queda, aunque el total de la OC alcance
    expect(await codigo(() => rcp.recibir(id, rec(5, { lineaIndex: 1 })))).toBe('CANTIDAD_EXCEDE');
    const a = await rcp.recibir(id, rec(4, { lineaIndex: 0 }));
    expect(a.requerimiento.etapa).toBe('RECEPCION_PARCIAL');
    expect(a.recepcion.productoId).toBe(1005);
    expect(rcp.pendiente(id, 0)).toBe(0);
    expect(rcp.pendiente(id, 1)).toBe(3);
    expect(await codigo(() => rcp.recibir(id, rec(1, { lineaIndex: 0 })))).toBe('CANTIDAD_EXCEDE');
    const b = await rcp.recibir(id, rec(3, { lineaIndex: 1 }));
    expect(b.recepcion.productoId).toBe(1004);
    expect(b.requerimiento.etapa).toBe('CERRADO');
    expect(TestBed.inject(OrdenCompraService).ordenDe(id)?.lineas?.map((l) => l.cantidadRecibida)).toEqual([4, 3]);
  });
});
