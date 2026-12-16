import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ArchivoEntrada, generarPdfSimple } from '../logica-con-servicios/pdf';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ExpedienteService } from './expediente.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { DemoService } from './demo.service';

const pdf = (nombre = 'ficha.pdf', extra = 0): ArchivoEntrada => {
  const base = generarPdfSimple('Ficha', ['x']);
  const bytes = new Uint8Array(base.length + extra);
  bytes.set(base);
  return { nombre, mime: 'application/pdf', bytes };
};

async function codigo(p: Promise<unknown>): Promise<string> {
  try { await p; } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
};

describe('ExpedienteService', () => {
  let exp: ExpedienteService;
  let reqs: RequerimientoService;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    exp = TestBed.inject(ExpedienteService);
    reqs = TestBed.inject(RequerimientoService);
    await TestBed.inject(DemoService).restablecer();
  });

  it('TEST-037: reemplazar crea v2 vigente; v1 sigue consultable (IndexedDB) y no hay API de borrado', async () => {
    const { documento, version } = await exp.agregarDocumento('r1', { tipo: 'FICHA_TECNICA', titulo: 'Ficha' }, pdf());
    expect(version.version).toBe(1);
    const v2 = await exp.nuevaVersion(documento.id, pdf('ficha2.pdf', 10), 'corrección');
    expect(v2.version).toBe(2);
    expect(exp.vigente(documento.id)?.version).toBe(2);
    expect(exp.versionesDe(documento.id)).toHaveLength(2);
    const b1 = await exp.leerBinario(version);
    expect(b1?.byteLength).toBe(version.tamano);
    expect(version.hashSha256).toMatch(/^[0-9a-f]{64}$/);
    expect('eliminar' in exp).toBe(false);
  });

  it('TEST-044: rechaza JPG y PDF > 10 MB sin guardar; acepta 9,8 MB', async () => {
    const jpg: ArchivoEntrada = { nombre: 'a.jpg', mime: 'image/jpeg', bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]) };
    expect(await codigo(exp.agregarDocumento('r1', { tipo: 'X', titulo: 'x' }, jpg))).toBe('ARCHIVO_NO_PERMITIDO');
    // extensión .pdf pero contenido no PDF
    const falso: ArchivoEntrada = { nombre: 'a.pdf', mime: 'application/pdf', bytes: new TextEncoder().encode('hola mundo') };
    expect(await codigo(exp.agregarDocumento('r1', { tipo: 'X', titulo: 'x' }, falso))).toBe('ARCHIVO_NO_PERMITIDO');
    expect(await codigo(exp.agregarDocumento('r1', { tipo: 'X', titulo: 'x' }, pdf('g.pdf', 10_990_000)))).toBe('ARCHIVO_EXCEDE_TAMANO');
    expect(exp.documentos()).toHaveLength(0);
    expect(await codigo(exp.agregarDocumento('r1', { tipo: 'X', titulo: 'x' }, pdf('ok.pdf', 9_800_000 - 600)))).toBe('NO_ERROR');
    expect(exp.documentos()).toHaveLength(1);
  });

  it('RULE-027: documento del sistema se emite como PDF con origen SISTEMA', async () => {
    const { documento, version } = await exp.registrarDocumentoSistema('r1', { tipo: 'FORMULARIO', titulo: 'Requerimiento REQ-1' }, ['línea']);
    expect(documento.origen).toBe('SISTEMA');
    expect(version.mime).toBe('application/pdf');
  });

  it('TEST-036 / RULE-028: encabezado muestra actor pendiente por nivel y tiempo en etapa', () => {
    const r = reqs.crear(datos);
    reqs.enviar(r.id);
    const e = exp.encabezado(reqs.obtener(r.id), Date.now() + 3_600_000);
    expect(e.etapaActual).toBe('PENDIENTE_APROBACION');
    expect(e.actorPendienteNombre).toBe('Especialista');
    expect(e.tiempoEnEtapaMs).toBeGreaterThanOrEqual(3_600_000 - 5);
    reqs.aplicar(r.id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
    expect(exp.encabezado(reqs.obtener(r.id)).actorPendienteNombre).toBe('Jefe del Servicio');
  });

  it('TEST-035 / RULE-025: todos los actores internos ven; el solicitante solo su ubicación', () => {
    const r = reqs.crear(datos); // ubicación 1
    const u = TestBed.inject(UsuarioService);
    for (const usr of u.usuarios) {
      u.cambiar(usr.usuario);
      expect(exp.puedeVer(r)).toBe(true);
    }
    u.cambiar('solicitante');
    expect(exp.puedeVer({ ...r, ubicacionId: 3 })).toBe(false);
  });
});
