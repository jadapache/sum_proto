import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { AprobacionService } from './aprobacion.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
};

async function code(p: Promise<unknown>): Promise<string> {
  try { await p; } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('AprobacionFlujoService', () => {
  let flujo: AprobacionFlujoService;
  let reqs: RequerimientoService;
  let u: UsuarioService;
  let id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    flujo = TestBed.inject(AprobacionFlujoService);
    reqs = TestBed.inject(RequerimientoService);
    u = TestBed.inject(UsuarioService);
    id = reqs.crear(datos).id;
    reqs.enviar(id); // PENDIENTE_APROBACION nivel 1
  });

  const CADENA = [['especialista', 1], ['jefe', 2], ['gerencia', 3]] as const;

  it('TEST-006 (WI-030): Especialista, Jefe del Servicio y Gerencia aprueban en orden → APROBADO; cada decisión queda registrada y en el expediente', async () => {
    for (const [usr, nivel] of CADENA) {
      u.cambiar(usr);
      const r = await flujo.decidir(id, nivel, 'APROBAR');
      expect(r.etapa).toBe(nivel === 3 ? 'APROBADO' : 'PENDIENTE_APROBACION');
      if (nivel < 3) expect(reqs.obtener(id).nivelAprobacionActual).toBe(nivel + 1);
    }
    expect(flujo.historial(id).map((a) => [a.nivel, a.decision, a.usuario])).toEqual(CADENA.map(([usr, n]) => [n, 'APROBADO', usr]));
    expect(TestBed.inject(ExpedienteService).documentosDe(id).filter((d) => d.tipo === 'APROBACION_NIVEL')).toHaveLength(3);
  });

  it('R-DCS 101-01: un solo documento en el expediente con una versión por envío y por firma, y el bloque Firmas LEN', async () => {
    const exp = TestBed.inject(ExpedienteService);
    await reqs.registrarFormulario(reqs.obtener(id));
    for (const [usr, nivel] of CADENA) {
      u.cambiar(usr);
      await flujo.decidir(id, nivel, 'APROBAR');
    }
    const docs = exp.documentosDe(id).filter((d) => d.tipo === 'FORMULARIO_REQUERIMIENTO');
    expect(docs).toHaveLength(1);
    expect(docs[0].titulo).toContain('R-DCS 101-01');
    const versiones = exp.versionesDe(docs[0].id);
    expect(versiones.map((v) => v.version)).toEqual([1, 2, 3, 4]);
    const texto = (b: ArrayBuffer | null) => new TextDecoder('latin1').decode(b!);
    expect(texto(await exp.leerBinario(versiones[0]))).toContain('Gerencia: pendiente');
    const ultimo = texto(await exp.leerBinario(versiones[3]));
    expect(ultimo).toContain('(Firmas LEN)');
    expect(ultimo).not.toContain('pendiente');
    expect(ultimo).toContain('Gerencia: firmado por gerencia');
  });

  it('las firmas no se saltan el orden: el Jefe no firma antes que el Especialista', async () => {
    u.cambiar('jefe');
    expect(await code(flujo.decidir(id, 2, 'APROBAR'))).toBe('ESTADO_INVALIDO');
    expect(reqs.obtener(id).nivelAprobacionActual).toBe(1);
  });

  describe('rechazo con observación (WI-030)', () => {
    it('el Especialista devuelve al Servicio: Devuelto, observación obligatoria y decisión registrada', async () => {
      u.cambiar('especialista');
      expect(await code(flujo.decidir(id, 1, 'RECHAZAR', '  '))).toBe('OBSERVACION_REQUERIDA');
      expect(reqs.obtener(id).etapa).toBe('PENDIENTE_APROBACION');
      const r = await flujo.decidir(id, 1, 'RECHAZAR', 'Falta la especificación');
      expect(r.etapa).toBe('DEVUELTO');
      expect(r.estado).toBe('DEVUELTO');
      expect(flujo.historial(id).map((a) => [a.nivel, a.decision, a.observacion])).toEqual([[1, 'DEVUELTO', 'Falta la especificación']]);
    });

    it('el Jefe del Servicio también devuelve; el Servicio corrige y reenvía y la cadena reinicia en el nivel 1', async () => {
      u.cambiar('especialista');
      await flujo.decidir(id, 1, 'APROBAR');
      u.cambiar('jefe');
      expect((await flujo.decidir(id, 2, 'RECHAZAR', 'Cantidad excesiva')).etapa).toBe('DEVUELTO');
      u.cambiar('solicitante');
      const r = reqs.corregirReenviar(id);
      expect(r.etapa).toBe('PENDIENTE_APROBACION');
      expect(r.nivelAprobacionActual).toBe(1);
    });

    it('Gerencia rechaza: Rechazado cierra el requerimiento con el motivo y ya no admite firmas', async () => {
      u.cambiar('especialista');
      await flujo.decidir(id, 1, 'APROBAR');
      u.cambiar('jefe');
      await flujo.decidir(id, 2, 'APROBAR');
      u.cambiar('gerencia');
      const r = await flujo.decidir(id, 3, 'RECHAZAR', 'No presupuestado');
      expect(r.etapa).toBe('RECHAZADO');
      expect(r.estado).toBe('RECHAZADO');
      expect(flujo.historial(id).at(-1)?.decision).toBe('RECHAZADO');
      expect(await code(flujo.decidir(id, 3, 'APROBAR'))).toBe('ESTADO_INVALIDO');
    });
  });

  it('la última firma avisa a Planeación (correo simulado); las intermedias no', async () => {
    const outbox = TestBed.inject(CorreoOutboxService);
    for (const [usr, nivel] of CADENA.slice(0, 2)) {
      u.cambiar(usr);
      await flujo.decidir(id, nivel, 'APROBAR');
      expect(outbox.porRequerimiento(id)).toHaveLength(0);
    }
    u.cambiar('gerencia');
    await flujo.decidir(id, 3, 'APROBAR');
    const correos = outbox.porRequerimiento(id);
    expect(correos).toHaveLength(1);
    expect(correos[0].asunto).toContain('queda Aprobada');
  });

  it('TEST-008: un rol incorrecto no puede firmar (ROL_NO_AUTORIZADO) y nada cambia', async () => {
    for (const usr of ['solicitante', 'compras', 'coordinacion', 'gerencia']) {
      u.cambiar(usr);
      expect(await code(flujo.decidir(id, 1, 'APROBAR'))).toBe('ROL_NO_AUTORIZADO');
    }
    expect(reqs.obtener(id).nivelAprobacionActual).toBe(1);
    expect(flujo.historial(id)).toHaveLength(0);
  });

  it('TEST-043: dos bandejas comparten datos; decidir en una retira la solicitud de la otra', async () => {
    expect(flujo.pendientes(1).map((r) => r.id)).toEqual([id]);
    expect(flujo.pendientes(null).map((r) => r.id)).toEqual([id]);
    u.cambiar('especialista');
    await flujo.decidir(id, 1, 'APROBAR');
    expect(flujo.pendientes(1)).toHaveLength(0);
    expect(await code(flujo.decidir(id, 1, 'APROBAR'))).toBe('ESTADO_INVALIDO'); // segunda bandeja, mismo nivel
  });

  it('un nivel que no existe no admite firma', async () => {
    u.cambiar('gerencia');
    expect(await code(flujo.decidir(id, 4, 'APROBAR'))).toBe('ESTADO_INVALIDO');
    expect(flujo.puedeFirmar(4)).toBe(false);
    expect(flujo.puedeFirmar(3)).toBe(true);
  });
});
