import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { EnvioOcService } from './envio-oc.service';
import { ExpedienteService } from './expediente.service';
import { OrdenCompraService } from './orden-compra.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { validarPdf } from '../logica-con-servicios/pdf';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';
import { firmarTodas } from '../testing/firmas';

async function codigo(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('EnvioOcService (TEST-028, TEST-029)', () => {
  let reqs: RequerimientoService, envio: EnvioOcService, u: UsuarioService, id: string;

  /** Lleva un requerimiento (producto 1004) hasta OC_EMITIDA. */
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); envio = TestBed.inject(EnvioOcService); u = TestBed.inject(UsuarioService);
    envio.retardoMs = 0;
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService), oc = TestBed.inject(OrdenCompraService);
    u.cambiar('solicitante');
    id = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1004, presentacionId: 1, cantidad: 4, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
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
  });

  it('envío exitoso: PDF válido en el expediente, correo en outbox y OC_ENVIADA (TEST-028)', async () => {
    expect(reqs.obtener(id).etapa).toBe('OC_EMITIDA');
    const e = await envio.enviar(id);
    expect(e).toMatchObject({ estado: 'ENVIADO', intentos: 1 });
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
    const correos = TestBed.inject(CorreoOutboxService).porRequerimiento(id).filter((c) => c.asunto.startsWith('Orden de compra'));
    expect(correos).toHaveLength(1);
    expect(correos[0].destinatario).toBe('cotiza@clinicasvalle.example');
    const exp = TestBed.inject(ExpedienteService);
    const doc = exp.documentosDe(id).find((d) => d.tipo === 'ORDEN_COMPRA')!;
    const v = exp.vigente(doc.id)!;
    expect(v.nombreArchivo).toMatch(/^\d+\.pdf$/);
    const bytes = new Uint8Array((await exp.leerBinario(v))!);
    expect(() => validarPdf({ nombre: v.nombreArchivo, mime: 'application/pdf', bytes })).not.toThrow();
    const texto = new TextDecoder().decode(bytes);
    expect(texto).toContain('ORDEN COMPRA DISPOSITIVOS MEDICOS');
    expect(texto).toContain('Despachar a:');
    const oc = TestBed.inject(OrdenCompraService).ordenDe(id)!;
    expect(new Uint8Array((await envio.pdfDe(oc.id)) as ArrayBuffer)).toEqual(bytes);
  });

  it('fallo persistente: 3 intentos y ERROR_ENVIO sin correo (TEST-028)', async () => {
    envio.inyectarFallos(Infinity);
    const e = await envio.enviar(id);
    expect(e).toMatchObject({ estado: 'ERROR', intentos: 3 });
    expect(reqs.obtener(id).etapa).toBe('ERROR_ENVIO');
    expect(TestBed.inject(CorreoOutboxService).porRequerimiento(id).some((c) => c.asunto.startsWith('Orden de compra'))).toBe(false);
    const traza = TestBed.inject(TrazabilidadService).porRequerimiento(id);
    expect(traza.filter((t) => t.evento === 'envioIntentoFallido')).toHaveLength(3);
    expect(traza.at(-1)?.evento).toBe('envioFallido');
  });

  it('reenviar desde ERROR_ENVIO con el servicio recuperado → OC_ENVIADA (TEST-029)', async () => {
    envio.inyectarFallos(Infinity);
    await envio.enviar(id);
    envio.inyectarFallos(0);
    const e = await envio.reenviar(id);
    expect(e).toMatchObject({ estado: 'ENVIADO', intentos: 1 });
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
    // El PDF se reutiliza: sigue habiendo un solo documento de OC con una sola versión
    const exp = TestBed.inject(ExpedienteService);
    const docs = exp.documentosDe(id).filter((d) => d.tipo === 'ORDEN_COMPRA');
    expect(docs).toHaveLength(1);
    expect(exp.versionesDe(docs[0].id)).toHaveLength(1);
  });

  it('un fallo transitorio se recupera dentro de los reintentos', async () => {
    envio.inyectarFallos(2);
    const e = await envio.enviar(id);
    expect(e).toMatchObject({ estado: 'ENVIADO', intentos: 3 });
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
    expect(envio.fallosInyectados()).toBe(0);
  });

  it('reenviar solo desde ERROR_ENVIO; enviar solo desde OC_EMITIDA; solo Compras', async () => {
    expect(await codigo(() => envio.reenviar(id))).toBe('ESTADO_INVALIDO');
    u.cambiar('bodega');
    expect(await codigo(() => envio.enviar(id))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    await envio.enviar(id);
    expect(await codigo(() => envio.enviar(id))).toBe('ESTADO_INVALIDO');
  });
});
