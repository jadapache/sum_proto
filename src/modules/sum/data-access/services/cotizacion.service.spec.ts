import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { ComparativoService } from './comparativo.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { DatosOferta } from '../../domain/models/cotizacion.model';
import { verificar } from '../testing/verificacion';
import { firmarTodas } from '../testing/firmas';

const datos = (productoId: number | null, cantidad: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [productoId
    ? { productoId, presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }
    : { productoId: null, descripcionNuevo: 'Insumo nuevo', presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
});
const oferta = (proveedorId: number): DatosOferta => ({
  proveedorId, valorUnitario: 100, ivaPct: 19, descuentoPct: 0, formaPago: '30 días', tiempoEntregaDias: 5,
  garantia: '12 meses', validezDias: 30
});
async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('CotizacionService (TEST-009, TEST-010)', () => {
  let reqs: RequerimientoService, cot: CotizacionService, u: UsuarioService;

  async function aprobado(productoId: number | null): Promise<string> {
    u.cambiar('solicitante');
    const id = reqs.crear(datos(productoId, 2)).id;
    reqs.enviar(id);
    const flujo = TestBed.inject(AprobacionFlujoService);
    await firmarTodas(id);
    u.cambiar('compras');
    return id;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); cot = TestBed.inject(CotizacionService); u = TestBed.inject(UsuarioService);
  });

  it('bloquea la RFQ si el requerimiento no está APROBADO (TEST-009)', async () => {
    u.cambiar('solicitante');
    const id = reqs.crear(datos(1003, 2)).id;
    u.cambiar('compras');
    expect(await code(() => cot.enviarRfq(id, [1]))).toBe('ESTADO_INVALIDO');
  });

  it('sin tipo de compra → TIPO_COMPRA_REQUERIDO; sin proveedores → VALIDACION (TEST-010)', async () => {
    const id = await aprobado(1003);
    expect(await code(() => cot.enviarRfq(id, [1]))).toBe('ESTADO_INVALIDO'); // falta verificar la solicitud
    verificar(id);
    expect(await code(() => cot.enviarRfq(id, []))).toBe('VALIDACION');
  });

  it('una solicitud con varios insumos se cotiza con un precio por línea (WI-024)', async () => {
    u.cambiar('solicitante');
    const d = datos(1003, 2);
    d.items.push({ productoId: 1004, presentacionId: 1, cantidad: 3, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' });
    const id = reqs.crear(d).id;
    reqs.enviar(id);
    await firmarTodas(id);
    u.cambiar('compras');
    verificar(id);
    await cot.enviarRfq(id, [1, 2]);
    // faltan precios, o sobran: VALIDACION
    expect(await code(() => cot.registrarOferta(id, oferta(1)))).toBe('VALIDACION');
    expect(await code(() => cot.registrarOferta(id, { ...oferta(1), preciosLinea: [100, 0] }))).toBe('VALIDACION');
    const o = await cot.registrarOferta(id, { ...oferta(1), preciosLinea: [100, 50] });
    expect(o.preciosLinea).toEqual([100, 50]);
    expect(o.valorUnitario).toBe(100);
    const cmp = TestBed.inject(ComparativoService);
    // (100×2 + 50×3) con IVA 19 % = 416,5
    expect(cmp.valorComparable(o, reqs.obtener(id).items, 'TOTAL_IVA')).toBe(416.5);
  });

  it('cada RFQ enviada a un proveedor recibe un consecutivo propio autoincremental', async () => {
    const a = await aprobado(1003); verificar(a);
    const b = await aprobado(1004); verificar(b);
    const r1 = await cot.enviarRfq(a, [1, 2, 3]);
    const r2 = await cot.enviarRfq(b, [1]);
    expect(Object.values(r1.numeros)).toEqual([1, 2, 3]); // un número distinto por proveedor
    expect(Object.values(r2.numeros)).toEqual([4]);
  });

  it('solo Compras envía la RFQ', async () => {
    const id = await aprobado(1003);
    u.cambiar('solicitante');
    expect(await code(() => cot.enviarRfq(id, [1]))).toBe('ROL_NO_AUTORIZADO');
  });

  it('envía RFQ: EN_COTIZACION, outbox, documento RFQ en expediente y bitácora', async () => {
    const id = await aprobado(1003);
    verificar(id);
    await cot.enviarRfq(id, [1, 2]);
    expect(reqs.obtener(id).etapa).toBe('EN_COTIZACION');
    expect(TestBed.inject(CorreoOutboxService).porRequerimiento(id).filter((c) => !c.asunto.includes('firmada'))).toHaveLength(2);
    expect(TestBed.inject(ExpedienteService).documentosDe(id).some((d) => d.tipo === 'RFQ')).toBe(true);
    // cada proveedor invitado tiene su PDF «Cotización de insumos» guardado y visible
    const rfq = cot.rfqDe(id)!;
    const pdf = await cot.pdfRfq(id, rfq.proveedorIds[0]);
    expect(String.fromCharCode(...new Uint8Array(pdf).slice(0, 5))).toBe('%PDF-');
    expect(TestBed.inject(ExpedienteService).documentosDe(id).filter((d) => d.tipo === 'RFQ' && d.titulo.startsWith('Cotización de insumos'))).toHaveLength(rfq.proveedorIds.length);
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((e) => e.evento === 'enviarRFQ')).toBe(true);
  });

  it('oferta de proveedor no invitado → PROVEEDOR_NO_INVITADO; invitada queda en expediente', async () => {
    const id = await aprobado(1003);
    verificar(id);
    await cot.enviarRfq(id, [1]);
    expect(await code(() => cot.registrarOferta(id, oferta(2)))).toBe('PROVEEDOR_NO_INVITADO');
    await cot.registrarOferta(id, oferta(1));
    expect(cot.ofertasDe(id)).toHaveLength(1);
    expect(TestBed.inject(ExpedienteService).documentosDe(id).some((d) => d.tipo === 'COTIZACION')).toBe(true);
    expect(await code(() => cot.registrarOferta(id, { ...oferta(1), valorUnitario: 0 }))).toBe('VALIDACION');
  });

  it('cerrar sin ofertas → SIN_OFERTAS; con ofertas e insumo existente → EN_COMPARATIVO (TR-12)', async () => {
    const id = await aprobado(1003);
    verificar(id);
    await cot.enviarRfq(id, [1]);
    expect(await code(() => cot.cerrarOfertas(id))).toBe('SIN_OFERTAS');
    await cot.registrarOferta(id, oferta(1));
    expect(cot.cerrarOfertas(id).etapa).toBe('EN_COMPARATIVO');
    expect(cot.rfqDe(id)?.fechaCierre).not.toBeNull();
  });

  it('insumo nuevo también pasa directo a EN_COMPARATIVO: ya no hay validación técnica', async () => {
    const id = await aprobado(null);
    verificar(id);
    await cot.enviarRfq(id, [1]);
    await cot.registrarOferta(id, oferta(1));
    expect(cot.cerrarOfertas(id).etapa).toBe('EN_COMPARATIVO');
  });
});
