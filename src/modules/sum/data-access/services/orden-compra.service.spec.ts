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
import { fraseBitacora } from '../../feature/compartido/expediente/bitacora';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { EnvioOcService } from './envio-oc.service';
import { estadoDeEtapa } from '../../domain/migracion-estados';
import { DetalleOcDuplicada, ParametrosOC } from '../../domain/models/orden-compra.model';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';
import { firmarTodas } from '../testing/firmas';

const req = (productoId: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId, presentacionId: 1, cantidad: 4, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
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
    await firmarTodas(id);
    u.cambiar('compras');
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

  it('una OC con varias líneas hereda un precio, cantidad y producto por insumo (WI-024)', async () => {
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService);
    u.cambiar('solicitante');
    const d = req(1005);
    d.items.push({ productoId: 1004, presentacionId: 1, cantidad: 3, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' });
    const id = reqs.crear(d).id; reqs.enviar(id);
    await firmarTodas(id);
    u.cambiar('compras');
    verificar(id);
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, { ...oferta, valorUnitario: undefined, preciosLinea: [100, 50] });
    cot.cerrarOfertas(id);
    revisarOferta(id, o.id);
    await comp.seleccionar(id, o.id);
    TestBed.inject(CatalogacionService).continuar(id);

    const b = oc.generarBorrador(id);
    expect(b.cantidad).toBe(7);
    expect(b.lineas?.map((l) => [l.productoId, l.cantidad, l.valorUnitario])).toEqual([[1005, 4, 100], [1004, 3, 50]]);
    expect(b.valorTotal).toBe(Math.round((100 * 4 + 50 * 3) * 1.19 * 100) / 100); // 654,5
    expect(b.insumo).toContain('+1 más');
    const e = await oc.emitir(id, params());
    expect(e.estado).toBe('EMITIDA');
    expect(reqs.obtener(id).etapa).toBe('OC_EMITIDA');
    // una línea del mismo producto en otra OC abierta bloquea (duplicidad por línea)
    expect(oc.buscarDuplicada(1004)?.ocNumero).toBe(e.numero);
  });

  it('una OC sin solicitud admite varios insumos y rechaza filas incompletas o repetidas (WI-024)', () => {
    u.cambiar('compras');
    const l = (productoId: number | null, cantidad: number | null, valorUnitario: number | null) => ({ productoId, cantidad, valorUnitario });
    const emitir = (lineas: ReturnType<typeof l>[]) => oc.emitirIndependiente({ proveedorId: 1, ivaPct: 19, lineas }, params());
    // la fila en blanco del final no cuenta, pero una fila a medias sí
    expect(() => emitir([l(1001, 5, 1000), l(1005, null, null)])).toThrowError(/Completa los datos/);
    try { emitir([l(1001, 5, 1000), l(1005, null, 200)]); } catch (e) { expect((e as ServicioError).campos).toEqual(['lineas.1.cantidad']); }
    try { emitir([l(1001, 5, 1000), l(1001, 1, 10)]); } catch (e) { expect((e as ServicioError).campos).toEqual(['lineas.1.productoId']); }
    const o = emitir([l(1001, 5, 1000), l(1005, 2, 500), l(null, null, null)]);
    expect(o.lineas?.map((x) => [x.productoId, x.cantidad, x.valorUnitario])).toEqual([[1001, 5, 1000], [1005, 2, 500]]);
    expect(o).toMatchObject({ cantidad: 7, requerimientoId: null, origen: 'INDEPENDIENTE', valorTotal: 7140, estado: 'EMITIDA' }); // (5.000 + 1.000) × 1,19
    expect(o.insumo).toContain('+1 más');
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

  it('emite: OC_EMITIDA, número entero autoincremental tras la OC 12 de demo y evento en bitácora', async () => {
    const id = await enOrdenCompra(1004);
    oc.generarBorrador(id);
    const e = await oc.emitir(id, params());
    expect(e.estado).toBe('EMITIDA');
    expect(e.numero).toBe('13');
    expect(reqs.obtener(id).etapa).toBe('OC_EMITIDA');
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((x) => x.evento === 'emitirOC')).toBe(true);
    expect(await codigo(() => oc.emitir(id, params()))).toBe('ESTADO_INVALIDO');
  });

  it('emitir sin borrador lo arma con la sede elegida', async () => {
    const id = await enOrdenCompra(1004);
    const e = await oc.emitir(id, params({ sedeEntregaId: 'ICV' }));
    expect(e).toMatchObject({ estado: 'EMITIDA', sedeEntregaId: 'ICV', productoId: 1004 });
  });

  it('emitir sin duplicidad y enviar: OC enviada y estado Orden de Compra', async () => {
    const id = await enOrdenCompra(1004);
    await oc.emitir(id, params());
    const envio = TestBed.inject(EnvioOcService); envio.retardoMs = 0;
    expect((await envio.enviar(id)).estado).toBe('ENVIADO');
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
    expect(estadoDeEtapa(reqs.obtener(id).etapa)).toBe('ORDEN_COMPRA');
  });

  it('OC abierta del mismo producto → OC_DUPLICADA bloqueante y no se crea la OC (TEST-026)', async () => {
    const id = await enOrdenCompra(1003); // semilla: OC 12 abierta de MedEquip, pedida 20, saldo 10
    oc.generarBorrador(id);
    for (const sede of ['HIC', 'ICV'] as const) {
      try {
        await oc.emitir(id, params({ sedeEntregaId: sede }));
        expect.unreachable();
      } catch (e) {
        const err = e as ServicioError;
        expect(err.code).toBe('OC_DUPLICADA');
        expect(err.detalle as DetalleOcDuplicada).toEqual({
          ocId: 'oc-demo-12', ocNumero: '12', proveedor: 'MedEquip del Pacífico S.A.', fecha: '2026-11-28', pedida: 20, saldo: 10
        });
      }
    }
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
    expect(oc.ordenes().filter((o) => o.estado === 'EMITIDA').map((o) => o.numero)).toEqual(['12']);
    expect(oc.ordenDe(id)?.estado).toBe('BORRADOR');
    // Sin reconocer la alerta no se emite ni se registra nada en la bitácora.
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((x) => /emitirOC|advertencia|omit/i.test(x.evento))).toBe(false);
  });

  it('«Entiendo la alerta, continuar»: emite con la OC previa abierta y lo registra en la bitácora', async () => {
    const id = await enOrdenCompra(1003); // OC 12 abierta del mismo producto
    oc.generarBorrador(id);
    const emitida = await oc.emitir(id, { ...params(), reconocerDuplicidad: true });
    expect(emitida.estado).toBe('EMITIDA');
    const ev = TestBed.inject(TrazabilidadService).porRequerimiento(id).find((x) => x.evento === 'reconocerOcExistente')!;
    expect(ev.detalle).toMatchObject({ ocPrevia: '12', ocNueva: emitida.numero, saldo: 10 });
    expect(fraseBitacora(ev)).toContain('OC 12');
  });

  it('una OC emitida bloquea otra del mismo producto', async () => {
    const a = await enOrdenCompra(1004); oc.generarBorrador(a); await oc.emitir(a, params());
    const b = await enOrdenCompra(1004); oc.generarBorrador(b);
    expect(await codigo(() => oc.emitir(b, params({ sedeEntregaId: 'ICV' })))).toBe('OC_DUPLICADA');
    expect(oc.buscarDuplicada(1004, b)?.saldo).toBe(4);
  });

  it('solo el Auxiliar de Compras prepara y emite', async () => {
    const id = await enOrdenCompra(1004);
    u.cambiar('bodega');
    expect(await codigo(() => oc.generarBorrador(id))).toBe('ROL_NO_AUTORIZADO');
    expect(await codigo(() => oc.emitir(id, params()))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(oc.ordenDe(id)).toBeUndefined();
  });
  describe('ajuste del borrador y ubicación de entrega (WI-048)', () => {
    it('edita la cantidad, agrega y quita insumos y recalcula el total', async () => {
      const id = await enOrdenCompra(1003);
      const b = oc.generarBorrador(id);
      const total0 = b.valorTotal, unit = b.valorUnitario;
      const ed = oc.ajustarLineas(id, [{ productoId: b.productoId, cantidad: b.cantidad * 2 }]);
      expect(ed.cantidad).toBe(b.cantidad * 2);
      expect(ed.valorTotal).toBe(total0 * 2);
      const otro = oc.productosActivos().find((p) => p.id !== b.productoId)!;
      expect(await codigo(() => oc.ajustarLineas(id, [...ed.lineas!, { productoId: otro.id, cantidad: 1 }]))).toBe('VALIDACION');
      const con = oc.ajustarLineas(id, [{ productoId: b.productoId, cantidad: b.cantidad }, { productoId: otro.id, cantidad: 3, valorUnitario: unit }]);
      expect(con.lineas).toHaveLength(2);
      expect(oc.ajustarLineas(id, [{ productoId: otro.id, cantidad: 3 }]).lineas).toHaveLength(1);
      expect(await codigo(() => oc.ajustarLineas(id, []))).toBe('VALIDACION');
      expect(await codigo(() => oc.ajustarLineas(id, [{ productoId: otro.id, cantidad: 0 }]))).toBe('VALIDACION');
    });

    it('al emitir conserva las líneas editadas y guarda la ubicación elegida', async () => {
      const id = await enOrdenCompra(1003);
      const b = oc.generarBorrador(id);
      oc.ajustarLineas(id, [{ productoId: b.productoId, cantidad: 7 }]);
      const e = await oc.emitir(id, params({ sedeEntregaId: 'ICV', ubicacionEntrega: 'Urgencias', reconocerDuplicidad: true }));
      expect(e.cantidad).toBe(7);
      expect(e.ubicacionEntrega).toBe('Urgencias');
    });
  });
});
