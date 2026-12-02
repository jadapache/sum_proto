import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { validarPdf } from '../domain/pdf';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { EnvioOcService } from './envio-oc.service';
import { ExpedienteService } from './expediente.service';
import { OrdenCompraService } from './orden-compra.service';
import { RecepcionService } from './recepcion.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { ValidacionTecnicaService } from './validacion-tecnica.service';
import { resolveFormBySlugs } from '../../../core/shell/services/slug-router';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';

const pdf = { nombre: 'ficha.pdf', mime: 'application/pdf', bytes: new TextEncoder().encode('%PDF-1.4 demo') };
const futuro = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
const nuevo: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'Insumo nuevo para cirugía', impactoClinico: 'ALTO',
  item: { productoId: null, descripcionNuevo: 'Cateter de prueba', presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL' }
};
const ofertaDe = (proveedorId: number, valorUnitario: number) => ({
  proveedorId, valorUnitario, ivaPct: 19, descuentoPct: 0, formaPago: 'Contado', tiempoEntregaDias: 5, garantia: '12 meses', validezDias: 30
});
async function codigo(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

/**
 * Flujo extremo a extremo (criterio de salida de WI-011): un insumo nuevo recorre las 12 etapas hasta CERRADO,
 * pasando por sobrecosto. Cubre TEST-009..012, 019, 032 y 038, y el deep link TEST-046.
 */
describe('Flujo completo del requerimiento (TEST-032, TEST-038)', () => {
  let reqs: RequerimientoService, u: UsuarioService;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    TestBed.inject(EnvioOcService).retardoMs = 0;
  });

  it('insumo nuevo: de BORRADOR a CERRADO con trazabilidad y expediente completos', async () => {
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService);
    const vt = TestBed.inject(ValidacionTecnicaService), cat = TestBed.inject(CatalogacionService);
    const oc = TestBed.inject(OrdenCompraService), envio = TestBed.inject(EnvioOcService), rcp = TestBed.inject(RecepcionService);
    const flujo = TestBed.inject(AprobacionFlujoService), exp = TestBed.inject(ExpedienteService);

    // Solicitud y aprobaciones (existencia 0 → aprobación)
    u.cambiar('solicitante');
    const id = reqs.crear(nuevo).id;
    const envio0 = reqs.enviar(id);
    expect(envio0.ruta).toBe('APROBACION');
    // Como la pantalla Crear solicitud: el formulario enviado queda en el expediente (RULE-027)
    await reqs.registrarFormulario(envio0.requerimiento, envio0.existencia);
    // TEST-009: sin aprobación no hay RFQ
    u.cambiar('compras');
    expect(await codigo(() => cot.enviarRfq(id, [1]))).toBe('ESTADO_INVALIDO');
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    expect(reqs.obtener(id).etapa).toBe('APROBADO');

    // TEST-040 / TEST-010: tipo de compra y RFQ a 3 proveedores
    u.cambiar('compras');
    expect(await codigo(() => cot.enviarRfq(id, [1, 2, 3]))).toBe('TIPO_COMPRA_REQUERIDO');
    reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [1, 2, 3]);
    expect(reqs.obtener(id).etapa).toBe('EN_COTIZACION');
    expect(TestBed.inject(CorreoOutboxService).porRequerimiento(id).filter((c) => c.asunto.startsWith('Solicitud de cotización'))).toHaveLength(3);

    // Ofertas; insumo nuevo → validación técnica (TEST-011)
    const ofertas = [];
    for (const o of [ofertaDe(1, 120), ofertaDe(2, 100), ofertaDe(3, 110)]) ofertas.push(await cot.registrarOferta(id, o));
    expect(cot.cerrarOfertas(id).etapa).toBe('EN_VALIDACION_TECNICA');
    u.cambiar('compras');
    await vt.cargarDocumentacion(id, { nivelRiesgo: 'IIB', invimaNumero: 'INV-77', invimaVigencia: futuro, invimaVerificado: true, udi: 'UDI-1', fichaTecnica: pdf });
    u.cambiar('solicitante');
    expect((await vt.decidirAval(id, 'OTORGAR', 'Conforme')).etapa).toBe('EN_COMPARATIVO');

    // TEST-017/019: sobrecosto; no se puede crear OC mientras está pendiente; Gerencia aprueba
    u.cambiar('compras');
    revisarOferta(id, ofertas[0].id);
    expect((await comp.seleccionar(id, ofertas[0].id, 'Mejor garantía')).etapa).toBe('PENDIENTE_APROB_SOBRECOSTO');
    expect(await codigo(() => oc.generarBorrador(id))).toBe('ESTADO_INVALIDO');
    u.cambiar('gerencia');
    expect((await flujo.decidirSobrecosto(id, 'APROBAR', 'Autorizado')).etapa).toBe('ADJUDICADO');

    // Catalogación, OC, envío y recepción
    u.cambiar('compras');
    expect(cat.continuar(id).etapa).toBe('EN_CATALOGACION');
    u.cambiar('compras');
    await cat.crearCodigo(id, { codigo: 'INS-9900', codigoBarras: '7700000009900', nombre: 'Cateter de prueba', presentacionId: 1 });
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
    u.cambiar('compras');
    oc.generarBorrador(id);
    await oc.emitir(id, { sedeEntregaId: 'HIC', direccionEntrega: 'Calle 155A # 23-58', modalidadPago: 'Contado' });
    expect((await envio.enviar(id)).estado).toBe('ENVIADO');
    u.cambiar('bodega');
    expect((await rcp.recibir(id, { cantidad: 4, lote: 'L-1', vencimiento: futuro })).requerimiento.etapa).toBe('RECEPCION_PARCIAL');
    expect((await rcp.recibir(id, { cantidad: 6, lote: 'L-2', vencimiento: futuro })).requerimiento.etapa).toBe('CERRADO');

    // TEST-032: la línea de tiempo contiene todas las transiciones, en orden
    const eventos = TestBed.inject(TrazabilidadService).porRequerimiento(id);
    const estados = eventos.filter((e) => e.estadoNuevo !== e.estadoAnterior).map((e) => e.estadoNuevo);
    expect(estados).toEqual([
      'BORRADOR', 'ENVIADO', 'PENDIENTE_APROBACION', 'APROBADO', 'VERIFICADO', 'EN_COTIZACION', 'EN_VALIDACION_TECNICA',
      'EN_COMPARATIVO', 'PENDIENTE_APROB_SOBRECOSTO', 'ADJUDICADO', 'EN_CATALOGACION', 'EN_ORDEN_COMPRA', 'OC_EMITIDA',
      'OC_ENVIADA', 'RECEPCION_PARCIAL', 'CERRADO'
    ]);
    expect(eventos.every((e) => e.usuario && e.fecha)).toBe(true);
    expect(eventos.filter((e) => e.transicionId).map((e) => e.transicionId)).toContain('TR-26');
    expect(eventos.at(-1)?.estadoNuevo).toBe('CERRADO');

    // TEST-038: el expediente reúne los documentos automáticos y todos son PDF válidos
    const docs = exp.documentosDe(id);
    const tipos = new Set(docs.map((d) => d.tipo));
    for (const t of [
      'FORMULARIO_REQUERIMIENTO', 'APROBACION_NIVEL', 'RFQ', 'COTIZACION', 'FICHA_TECNICA', 'REGISTRO_INVIMA', 'AVAL_TECNICO', 'COMPARATIVO',
      'JUSTIFICACION_SOBRECOSTO', 'APROBACION_SOBRECOSTO', 'CODIGO_PRODUCTO', 'ORDEN_COMPRA', 'RECEPCION'
    ]) expect(tipos.has(t), t).toBe(true);
    for (const d of docs) {
      const v = exp.vigente(d.id)!;
      const bytes = new Uint8Array((await exp.leerBinario(v))!);
      expect(() => validarPdf({ nombre: v.nombreArchivo, mime: v.mime, bytes }), d.tipo).not.toThrow();
      expect(v.hashSha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('insumo existente: al cerrar ofertas va directo a comparativo (TEST-012)', async () => {
    const cot = TestBed.inject(CotizacionService), flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('solicitante');
    const id = reqs.crear({ ...nuevo, item: { productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' } }).id;
    reqs.enviar(id);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [2]);
    await cot.registrarOferta(id, ofertaDe(2, 50));
    expect(cot.cerrarOfertas(id).etapa).toBe('EN_COMPARATIVO');
  });

  it('deep link: el slug de Crear solicitud abre el formulario (TEST-046)', () => {
    const r = resolveFormBySlugs('suministros', 'crear-solicitud');
    expect(r?.formDef.id).toBe('mnu_sum_proc_soli_soli');
  });
});
