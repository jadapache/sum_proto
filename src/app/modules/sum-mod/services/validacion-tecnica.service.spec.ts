import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { DatosDocumentacion, ValidacionTecnicaService } from './validacion-tecnica.service';
import { verificar } from '../testing/verificacion';

const pdf = { nombre: 'ficha.pdf', mime: 'application/pdf', bytes: new TextEncoder().encode('%PDF-1.4 demo') };
const futuro = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
const pasado = new Date(Date.now() - 864e5 * 2).toISOString().slice(0, 10);
const docs = (o: Partial<DatosDocumentacion> = {}): DatosDocumentacion => ({
  nivelRiesgo: 'IIB', invimaNumero: 'INVIMA-2026-001', invimaVigencia: futuro, invimaVerificado: true, udi: 'UDI-123', fichaTecnica: pdf, ...o
});
const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: null, descripcionNuevo: 'Insumo nuevo', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }
};
async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('ValidacionTecnicaService (TEST-013, TEST-014, TEST-015)', () => {
  let reqs: RequerimientoService, vt: ValidacionTecnicaService, u: UsuarioService, id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); vt = TestBed.inject(ValidacionTecnicaService); u = TestBed.inject(UsuarioService);
    const cot = TestBed.inject(CotizacionService), flujo = TestBed.inject(AprobacionFlujoService);
    id = reqs.crear(datos).id; reqs.enviar(id);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [1]);
    await cot.registrarOferta(id, { proveedorId: 1, valorUnitario: 10, ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 });
    cot.cerrarOfertas(id);
  });

  it('insumo nuevo queda EN_VALIDACION_TECNICA (TEST-011)', () => {
    expect(reqs.obtener(id).etapa).toBe('EN_VALIDACION_TECNICA');
    expect(vt.pendientes().map((r) => r.id)).toEqual([id]);
  });

  it('INVIMA vencido → INVIMA_VENCIDO (TEST-014)', async () => {
    u.cambiar('compras');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ invimaVigencia: pasado })))).toBe('INVIMA_VENCIDO');
  });

  it('UDI obligatorio en IIB/III; IIA no lo exige (RULE-008, Q-017)', async () => {
    u.cambiar('compras');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ udi: null })))).toBe('UDI_REQUERIDO');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ nivelRiesgo: 'III', udi: ' ' })))).toBe('UDI_REQUERIDO');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ nivelRiesgo: 'IIA', udi: null })))).toBe('NO_ERROR');
  });

  it('solo el Auxiliar de Compras carga; PDF inválido se rechaza', async () => {
    u.cambiar('solicitante');
    expect(await code(() => vt.cargarDocumentacion(id, docs()))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ fichaTecnica: { ...pdf, nombre: 'x.txt' } })))).toBe('ARCHIVO_NO_PERMITIDO');
  });

  it('aval con documentación incompleta → DOCUMENTACION_INCOMPLETA (TEST-013)', async () => {
    u.cambiar('solicitante');
    expect(await code(() => vt.decidirAval(id, 'OTORGAR', 'ok'))).toBe('DOCUMENTACION_INCOMPLETA');
    expect(reqs.obtener(id).etapa).toBe('EN_VALIDACION_TECNICA');
  });

  it('aval exige observación y rol; negar mantiene el estado', async () => {
    u.cambiar('compras'); await vt.cargarDocumentacion(id, docs());
    u.cambiar('compras');
    expect(await code(() => vt.decidirAval(id, 'OTORGAR', 'ok'))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('solicitante');
    expect(await code(() => vt.decidirAval(id, 'OTORGAR', ' '))).toBe('OBSERVACION_REQUERIDA');
    await vt.decidirAval(id, 'NEGAR', 'No cumple');
    expect(reqs.obtener(id).etapa).toBe('EN_VALIDACION_TECNICA');
    expect(vt.avalesDe(id)[0].decision).toBe('NEGADO');
  });

  it('con docs completos el aval pasa a EN_COMPARATIVO y deja expediente y bitácora (TEST-015)', async () => {
    u.cambiar('compras'); await vt.cargarDocumentacion(id, docs());
    expect(vt.estaCompleta(id)).toBe(true);
    u.cambiar('solicitante');
    const r = await vt.decidirAval(id, 'OTORGAR', 'Conforme');
    expect(r.etapa).toBe('EN_COMPARATIVO');
    const tipos = TestBed.inject(ExpedienteService).documentosDe(id).map((d) => d.tipo);
    expect(tipos).toEqual(expect.arrayContaining(['FICHA_TECNICA', 'REGISTRO_INVIMA', 'AVAL_TECNICO']));
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((e) => e.evento === 'otorgarAval')).toBe(true);
  });

  it('recargar documentación crea nueva versión de la ficha (RULE-026)', async () => {
    u.cambiar('compras'); await vt.cargarDocumentacion(id, docs()); await vt.cargarDocumentacion(id, docs({ invimaNumero: 'INVIMA-2' }));
    const exp = TestBed.inject(ExpedienteService);
    const ficha = exp.documentosDe(id).filter((d) => d.tipo === 'FICHA_TECNICA');
    expect(ficha).toHaveLength(1);
    expect(exp.versionesDe(ficha[0].id)).toHaveLength(2);
  });
});
