import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { OrdenCompraService } from './orden-compra.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { DetalleOcDuplicada, ParametrosOC } from '../models/orden-compra.model';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';

const req = (productoId: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId, presentacionId: 1, cantidad: 4, modalidadConsumo: 'PUNTUAL' }
});
const oferta = { proveedorId: 2, valorUnitario: 100, ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 };
const params = (o: Partial<ParametrosOC> = {}): ParametrosOC => ({ sedeEntregaId: 'HIC', direccionEntrega: 'Calle 1', modalidadPago: 'Contado', ...o });

async function codigo(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('OrdenCompraService (TEST-024..027)', () => {
  let reqs: RequerimientoService, oc: OrdenCompraService, u: UsuarioService;

  /** Lleva un requerimiento de producto existente hasta EN_ORDEN_COMPRA (proveedor 2 adjudicado y asociado). */
  async function enOrdenCompra(productoId: number): Promise<string> {
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService);
    u.cambiar('solicitante');
    const id = reqs.crear(req(productoId)).id; const r = reqs.enviar(id);
    if (r.ruta === 'DESPACHO') throw new Error('El producto tiene stock; no sirve para este flujo.');
    const flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, oferta);
    cot.cerrarOfertas(id);
    revisarOferta(id, o.id);
    await comp.seleccionar(id, o.id);
    TestBed.inject(CatalogacionService).continuar(id);
    return id;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); oc = TestBed.inject(OrdenCompraService); u = TestBed.inject(UsuarioService);
  });

  it('el borrador hereda REQ-ID, insumo, cantidad, proveedor y valor (TEST-025)', async () => {
    const id = await enOrdenCompra(1003);
    expect(oc.pendientes().map((r) => r.id)).toEqual([id]);
    const b = oc.generarBorrador(id);
    expect(b).toMatchObject({
      requerimientoId: id, requerimientoNumero: reqs.obtener(id).numero, productoId: 1003, cantidad: 4,
      proveedorId: 2, valorUnitario: 100, estado: 'BORRADOR', sedeEntregaId: 'HIC'
    });
    expect(b.valorTotal).toBe(476); // 100 × 4 × 1,19
    expect(b.insumo).toBe('Catéter venoso central 7 Fr');
  });

  it('código inactivo en la sede de entrega → CODIGO_INACTIVO (TEST-024)', async () => {
    const id = await enOrdenCompra(1003);
    const cat = TestBed.inject(CatalogacionService);
    // El producto es del catálogo vigente (activo); un producto creado sin ProductoSede en la sede se bloquea.
    vi.spyOn(cat, 'productos').mockReturnValue([{ id: 1003 } as never]);
    vi.spyOn(cat, 'sedesDe').mockReturnValue([{ productoId: 1003, sedeId: 'ICV', activo: true }]);
    expect(await codigo(() => oc.generarBorrador(id, 'HIC'))).toBe('CODIGO_INACTIVO');
    expect(() => oc.generarBorrador(id, 'ICV')).not.toThrow();
  });

  it('proveedor no asociado al producto → PROVEEDOR_NO_ASOCIADO (TEST-024)', async () => {
    const id = await enOrdenCompra(1003);
    vi.spyOn(TestBed.inject(CatalogacionService), 'proveedoresDe').mockReturnValue([]);
    expect(await codigo(() => oc.generarBorrador(id))).toBe('PROVEEDOR_NO_ASOCIADO');
  });

  it('sin sede/dirección o modalidad de pago no se emite (TEST-027)', async () => {
    const id = await enOrdenCompra(1003);
    oc.generarBorrador(id);
    expect(await codigo(() => oc.emitir(id, params({ modalidadPago: ' ' })))).toBe('VALIDACION');
    expect(await codigo(() => oc.emitir(id, params({ direccionEntrega: '' })))).toBe('VALIDACION');
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
  });

  it('emite: OC_EMITIDA, número OC-AAAA-NNNNN y evento en bitácora', async () => {
    const id = await enOrdenCompra(1003);
    oc.generarBorrador(id);
    const e = await oc.emitir(id, params());
    expect(e.estado).toBe('EMITIDA');
    expect(e.numero).toMatch(/^OC-\d{4}-00001$/);
    expect(reqs.obtener(id).etapa).toBe('OC_EMITIDA');
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((x) => x.evento === 'emitirOC')).toBe(true);
    expect(await codigo(() => oc.emitir(id, params()))).toBe('ESTADO_INVALIDO');
  });

  it('OC abierta del mismo insumo en la sede → OC_DUPLICADA con OC previa, proveedor y pendiente (TEST-026)', async () => {
    const id = await enOrdenCompra(1004); // semilla: OC-DEMO-0150 abierta, 60 pendientes en HIC
    oc.generarBorrador(id);
    try {
      await oc.emitir(id, params());
      expect.unreachable();
    } catch (e) {
      const err = e as ServicioError;
      expect(err.code).toBe('OC_DUPLICADA');
      expect(err.detalle as DetalleOcDuplicada).toMatchObject({ ocNumero: 'OC-DEMO-0150', proveedor: 'Proveedor Demo C', cantidadPendiente: 60 });
    }
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
    // En otra sede no hay OC abierta
    oc.generarBorrador(id, 'ICV');
    expect((await oc.emitir(id, params({ sedeEntregaId: 'ICV' }))).estado).toBe('EMITIDA');
  });

  it('una OC emitida bloquea otra del mismo insumo y sede', async () => {
    const a = await enOrdenCompra(1003); oc.generarBorrador(a); await oc.emitir(a, params());
    const b = await enOrdenCompra(1003); oc.generarBorrador(b);
    expect(await codigo(() => oc.emitir(b, params()))).toBe('OC_DUPLICADA');
    expect(oc.buscarDuplicada(1003, 'HIC', b)?.cantidadPendiente).toBe(4);
  });

  it('solo Compras prepara y emite', async () => {
    const id = await enOrdenCompra(1003);
    u.cambiar('bodega');
    expect(await codigo(() => oc.generarBorrador(id))).toBe('ROL_NO_AUTORIZADO');
  });
});
