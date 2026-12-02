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
import { firmarTodas } from '../testing/firmas';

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

  const CADENA = [['especialista', 1], ['jefe', 2], ['gerencia', 3], ['calidad', 4]] as const;

  it('TEST-006 (D-014): Especialista, Jefe del Servicio, Gerencia y Analista de Calidad aprueban en orden → APROBADO; cada decisión queda registrada y en el expediente', async () => {
    for (const [usr, nivel] of CADENA) {
      u.cambiar(usr);
      const r = await flujo.decidir(id, nivel, 'APROBAR');
      expect(r.etapa).toBe(nivel === 4 ? 'APROBADO' : 'PENDIENTE_APROBACION');
      if (nivel < 4) expect(reqs.obtener(id).nivelAprobacionActual).toBe(nivel + 1);
    }
    expect(flujo.historial(id).map((a) => [a.nivel, a.decision, a.usuario])).toEqual(CADENA.map(([usr, n]) => [n, 'APROBADO', usr]));
    expect(TestBed.inject(ExpedienteService).documentosDe(id).filter((d) => d.tipo === 'APROBACION_NIVEL')).toHaveLength(4);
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
    expect(versiones.map((v) => v.version)).toEqual([1, 2, 3, 4, 5]);
    const texto = (b: ArrayBuffer | null) => new TextDecoder().decode(b!);
    expect(texto(await exp.leerBinario(versiones[0]))).toContain('Pendiente');
    const ultimo = texto(await exp.leerBinario(versiones[4]));
    expect(ultimo).toContain('FIRMAS LEN');
    expect(ultimo).not.toContain('Pendiente');
    expect(ultimo).toContain('FIRMADO por calidad');
  });

  it('las firmas no se saltan el orden: el Jefe no firma antes que el Especialista', async () => {
    u.cambiar('jefe');
    expect(await code(flujo.decidir(id, 2, 'APROBAR'))).toBe('ESTADO_INVALIDO');
    expect(reqs.obtener(id).nivelAprobacionActual).toBe(1);
  });

  it('D-011: la solicitud no se rechaza ni se devuelve por firma', async () => {
    u.cambiar('especialista');
    expect(await code(flujo.decidir(id, 1, 'RECHAZAR' as never, 'No procede'))).toBe('ESTADO_INVALIDO');
    expect(await code(flujo.decidir(id, 1, 'DEVOLVER' as never, 'Falta'))).toBe('ESTADO_INVALIDO');
    expect(reqs.obtener(id).etapa).toBe('PENDIENTE_APROBACION');
    expect(flujo.historial(id)).toHaveLength(0);
  });

  it('la última firma avisa a Compras (correo simulado); las intermedias no', async () => {
    const outbox = TestBed.inject(CorreoOutboxService);
    for (const [usr, nivel] of CADENA.slice(0, 3)) {
      u.cambiar(usr);
      await flujo.decidir(id, nivel, 'APROBAR');
      expect(outbox.porRequerimiento(id)).toHaveLength(0);
    }
    u.cambiar('calidad');
    await flujo.decidir(id, 4, 'APROBAR');
    const correos = outbox.porRequerimiento(id);
    expect(correos).toHaveLength(1);
    expect(correos[0].asunto).toContain('queda Aprobada');
  });

  it('TEST-008: un rol incorrecto no puede firmar (ROL_NO_AUTORIZADO) y nada cambia', async () => {
    for (const usr of ['solicitante', 'compras', 'junior', 'gerencia']) {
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
    expect(await code(flujo.decidir(id, 5, 'APROBAR'))).toBe('ESTADO_INVALIDO');
    expect(flujo.puedeFirmar(5)).toBe(false);
    expect(flujo.puedeFirmar(3)).toBe(true);
  });

  describe('sobrecosto (RULE-012)', () => {
    async function aSobrecosto(): Promise<string> {
      await firmarTodas(id);
      u.cambiar('gerencia');
      reqs.aplicar(id, 'asignarTipoCompra', { tipoCompraId: 1 });
      reqs.aplicar(id, 'verificar', { verificadoCompras: true, verificadoCoordinacion: true, tipoCompraId: 1 });
      reqs.aplicar(id, 'enviarRFQ', { rfqValida: true, tipoCompraId: 1 });
      reqs.aplicar(id, 'cerrarRecepcionOfertas', { cantidadOfertas: 2, esInsumoNuevo: false });
      reqs.aplicar(id, 'solicitarSobrecosto', { seleccionEsMenorValor: false, justificacion: 'Calidad' });
      return id;
    }

    it('TEST-019: Gerencia rechaza → vuelve a EN_COMPARATIVO (motivo obligatorio); aprueba → ADJUDICADO', async () => {
      await aSobrecosto();
      expect(flujo.pendientesSobrecosto()).toHaveLength(1);
      expect(await code(flujo.decidirSobrecosto(id, 'RECHAZAR', ''))).toBe('OBSERVACION_REQUERIDA');
      expect((await flujo.decidirSobrecosto(id, 'RECHAZAR', 'Excede presupuesto')).etapa).toBe('EN_COMPARATIVO');
      reqs.aplicar(id, 'solicitarSobrecosto', { seleccionEsMenorValor: false, justificacion: 'Otra' });
      expect((await flujo.decidirSobrecosto(id, 'APROBAR')).etapa).toBe('ADJUDICADO');
      expect(flujo.historial(id).filter((a) => a.tipo === 'SOBRECOSTO')).toHaveLength(2);
    });

    it('solo Gerencia decide el sobrecosto', async () => {
      await aSobrecosto();
      u.cambiar('compras');
      expect(await code(flujo.decidirSobrecosto(id, 'APROBAR'))).toBe('ROL_NO_AUTORIZADO');
    });

    it('no aplica si el estado no es PENDIENTE_APROB_SOBRECOSTO', async () => {
      u.cambiar('gerencia');
      expect(await code(flujo.decidirSobrecosto(id, 'APROBAR'))).toBe('ESTADO_INVALIDO');
    });
  });
});
