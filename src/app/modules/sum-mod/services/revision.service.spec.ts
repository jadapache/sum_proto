import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { DemoService } from './demo.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { RevisionService } from './revision.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }
};

function code(fn: () => unknown): string {
  try { fn(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('RevisionService (En Revisión, D-011)', () => {
  let rev: RevisionService;
  let reqs: RequerimientoService;
  let u: UsuarioService;
  let id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    rev = TestBed.inject(RevisionService);
    reqs = TestBed.inject(RequerimientoService);
    u = TestBed.inject(UsuarioService);
    id = reqs.crear(datos).id;
    reqs.enviar(id);
    const flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('junior');
    await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia');
    await flujo.decidir(id, 2, 'APROBAR'); // última firma → En Revisión
    u.cambiar('compras');
  });

  it('la última firma deja la solicitud En Revisión', () => {
    expect(rev.enRevision().map((r) => r.id)).toEqual([id]);
  });

  it('existencias: exige validación de Compras y de la Coordinación, y confirmación del servicio', () => {
    expect(code(() => rev.cerrar(id, 'EXISTENCIA'))).toBe('VALIDACION');
    rev.validar(id, 'EXISTENCIA', true);
    u.cambiar('coordinacion');
    rev.validar(id, 'EXISTENCIA', true);
    expect(rev.estado(id, 'EXISTENCIA').aprobada).toBe(true);
    u.cambiar('compras');
    expect(code(() => rev.cerrar(id, 'EXISTENCIA'))).toBe('VALIDACION'); // falta el servicio
    expect(code(() => rev.confirmarServicio(id, 'WHATSAPP', ' '))).toBe('OBSERVACION_REQUERIDA');
    rev.confirmarServicio(id, 'WHATSAPP', 'Servicio confirma por WhatsApp');
    expect(rev.cerrar(id, 'EXISTENCIA').etapa).toBe('ATENDIDO'); // Recibido
  });

  it('una validación «No hay» de la Coordinación impide cerrar por existencias', () => {
    rev.validar(id, 'EXISTENCIA', true);
    u.cambiar('coordinacion');
    rev.validar(id, 'EXISTENCIA', false);
    u.cambiar('compras');
    rev.confirmarServicio(id, 'CORREO', 'ok');
    expect(rev.estado(id, 'EXISTENCIA').aprobada).toBe(false);
    expect(code(() => rev.cerrar(id, 'EXISTENCIA'))).toBe('VALIDACION');
  });

  it('homólogo confirmado → orden de compra (Enviado)', () => {
    rev.validar(id, 'HOMOLOGO', true);
    u.cambiar('coordinacion');
    rev.validar(id, 'HOMOLOGO', true);
    u.cambiar('junior');
    rev.confirmarServicio(id, 'TELEFONO', 'Servicio acepta el homólogo');
    expect(rev.cerrar(id, 'HOMOLOGO').etapa).toBe('EN_ORDEN_COMPRA');
  });

  it('cotización exige tipo de compra y la validación de Compras y de la Coordinación; entonces queda Verificada', () => {
    expect(code(() => rev.cerrar(id, 'COTIZACION'))).toBe('VALIDACION'); // sin validaciones ni tipo de compra
    rev.validar(id, 'EXISTENCIA', false);
    reqs.asignarTipoCompra(id, 2);
    expect(code(() => rev.cerrar(id, 'COTIZACION'))).toBe('VALIDACION'); // falta la Coordinación
    u.cambiar('coordinacion');
    rev.validar(id, 'EXISTENCIA', false);
    u.cambiar('compras');
    const r = rev.cerrar(id, 'COTIZACION');
    expect(r).toMatchObject({ etapa: 'VERIFICADO', estado: 'VERIFICADO' });
  });

  it('solo Compras y la Coordinación validan; solo Compras cierra y confirma', () => {
    u.cambiar('solicitante');
    expect(code(() => rev.validar(id, 'EXISTENCIA', true))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('coordinacion');
    expect(code(() => rev.cerrar(id, 'EXISTENCIA'))).toBe('ROL_NO_AUTORIZADO');
    expect(code(() => rev.confirmarServicio(id, 'WHATSAPP', 'x'))).toBe('ROL_NO_AUTORIZADO');
  });

  it('no opera fuera de En Revisión', () => {
    u.cambiar('solicitante');
    const otra = reqs.crear(datos).id;
    u.cambiar('compras');
    expect(code(() => rev.validar(otra, 'EXISTENCIA', true))).toBe('ESTADO_INVALIDO');
  });
});
