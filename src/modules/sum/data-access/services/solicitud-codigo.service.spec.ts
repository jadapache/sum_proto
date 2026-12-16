import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { accionDeFila } from '../../domain/accion-fila';
import { firmarTodas } from '../testing/firmas';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { SolicitudCodigoService } from './solicitud-codigo.service';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const completos = { FICHA_TECNICA: 'ficha.pdf', REGISTRO_INVIMA: 'INVIMA 1', CODIGO_UDI: 'udi.pdf', AVAL_TECNICO: 'aval.pdf' };
const oferta = { proveedorId: 2, valorUnitario: 10, ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 };
async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('SolicitudCodigoService (WI-039)', () => {
  let reqs: RequerimientoService, cat: CatalogacionService, sol: SolicitudCodigoService, u: UsuarioService;

  /** Requerimiento con insumo nuevo, adjudicado y con la solicitud de código enviada (falta el UDI). */
  async function solicitado(): Promise<{ id: string; sid: string }> {
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService);
    u.cambiar('solicitante');
    const id = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: null, descripcionNuevo: 'Cánula nueva', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    }).id;
    reqs.enviar(id);
    await firmarTodas(id);
    verificar(id);
    u.cambiar('jefecompras'); reqs.asignar(id, 'compras');
    u.cambiar('compras');
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, oferta);
    cot.cerrarOfertas(id);
    if (reqs.obtener(id).etapa === 'EN_COMPARATIVO') { revisarOferta(id, o.id); await comp.seleccionar(id, o.id); }
    const sid = cat.solicitarCodigo(id, { ...completos, CODIGO_UDI: null }).id;
    return { id, sid };
  }
  /** Acción de la fila de Requerimientos para un rol (como la calcula la pantalla). */
  const accion = (id: string, usuario: string, actor: 'ACT-05' | 'ACT-16') =>
    accionDeFila(reqs.obtener(id), actor, usuario, null, false, sol.devueltaAlAuxiliar(id));

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); cat = TestBed.inject(CatalogacionService);
    sol = TestBed.inject(SolicitudCodigoService); u = TestBed.inject(UsuarioService);
  });

  it('siembra las 3 solicitudes demo pendientes (21: 3 de 4, sin UDI)', () => {
    expect(sol.pendientes().map((s) => s.numero)).toEqual(['21', '20', '18']);
    expect(sol.pendientes()[0].soportes.CODIGO_UDI).toBeNull();
  });

  it('Pendiente: Tablas Básicas tiene «Revisar» pendiente; el auxiliar no', async () => {
    const { id } = await solicitado();
    expect(accion(id, 'tablas', 'ACT-16')).toMatchObject({ id: 'REVISAR_CODIGO', requiere: true });
    expect(accion(id, 'compras', 'ACT-05').requiere).toBe(false);
  });

  it('Devolver exige observación y no cambia el estado', async () => {
    const { sid } = await solicitado();
    u.cambiar('tablas');
    expect(await code(() => sol.devolver(sid, '  '))).toBe('OBSERVACION_REQUERIDA');
    expect(sol.obtener(sid).estado).toBe('PENDIENTE');
    u.cambiar('compras');
    expect(await code(() => sol.devolver(sid, 'x'))).toBe('ROL_NO_AUTORIZADO');
  });

  it('Devolver → Devuelta con la observación en la bitácora; sale de la bandeja de Tablas Básicas y entra en la del auxiliar', async () => {
    const { id, sid } = await solicitado();
    u.cambiar('tablas');
    sol.devolver(sid, 'Falta el código UDI');
    expect(sol.obtener(sid).estado).toBe('DEVUELTA');
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((e) => e.evento === 'devolverSolicitudCodigo' && e.detalle?.['motivo'] === 'Falta el código UDI')).toBe(true);
    expect(accion(id, 'tablas', 'ACT-16').requiere).toBe(false);
    expect(accion(id, 'compras', 'ACT-05')).toMatchObject({ id: 'SOLICITAR_CODIGO', requiere: true });
    expect(reqs.obtener(id).estado).toBe('COTIZADO');
  });

  it('Devuelta no se puede crear; al reenviar con soportes vuelve a Pendiente y se puede crear', async () => {
    const { id, sid } = await solicitado();
    u.cambiar('tablas');
    sol.devolver(sid, 'Falta el código UDI');
    expect(await code(() => cat.crearCodigo(sid, { nivelRiesgo: 'IIB', presentacionId: 1, unidadMedida: 'Unidad', sedes: ['HIC'] }))).toBe('ESTADO_INVALIDO');
    u.cambiar('compras');
    cat.solicitarCodigo(id, completos);
    expect(sol.obtener(sid).estado).toBe('PENDIENTE');
    expect(sol.obtener(sid).devolucion).toBeNull();
    expect(accion(id, 'tablas', 'ACT-16')).toMatchObject({ id: 'REVISAR_CODIGO', requiere: true });
    u.cambiar('tablas');
    await cat.crearCodigo(sid, { nivelRiesgo: 'IIB', presentacionId: 1, unidadMedida: 'Unidad', sedes: ['HIC'] });
    expect(sol.obtener(sid).estado).toBe('CREADA');
  });

  it('solicitud demo sin requerimiento: Tablas Básicas crea y activa solo con los 4 soportes', async () => {
    u.cambiar('tablas');
    const [s21, s20] = sol.pendientes();
    const datos = { nivelRiesgo: 'III' as const, presentacionId: 1, unidadMedida: 'Unidad', sedes: ['HIC', 'COM'] as ('HIC' | 'COM')[] };
    expect(await code(() => cat.crearCodigo(s21.id, datos))).toBe('PRECONDICION_NO_CUMPLIDA');
    const p = await cat.crearCodigo(s20.id, datos);
    expect(cat.sedesDe(p.id).map((x) => x.sedeId)).toEqual(['HIC', 'COM']);
    expect(sol.obtener(s20.id).estado).toBe('CREADA');
  });
});
