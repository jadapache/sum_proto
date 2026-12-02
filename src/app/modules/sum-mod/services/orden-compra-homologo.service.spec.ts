import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { DemoService } from './demo.service';
import { OrdenCompraService } from './orden-compra.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { RevisionService } from './revision.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL' }
};
const code = async (f: () => unknown): Promise<string> => {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
};

describe('OrdenCompraService: ruta por homólogo (D-011)', () => {
  let oc: OrdenCompraService, reqs: RequerimientoService, u: UsuarioService, id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    oc = TestBed.inject(OrdenCompraService); reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    const flujo = TestBed.inject(AprobacionFlujoService), rev = TestBed.inject(RevisionService);
    id = reqs.crear(datos).id; reqs.enviar(id);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras'); rev.validar(id, 'HOMOLOGO', true);
    u.cambiar('coordinacion'); rev.validar(id, 'HOMOLOGO', true);
    u.cambiar('compras'); rev.confirmarServicio(id, 'WHATSAPP', 'Servicio acepta el homólogo');
    rev.cerrar(id, 'HOMOLOGO');
  });

  it('la solicitud queda en orden de compra sin adjudicación y se reconoce como homólogo', () => {
    expect(reqs.obtener(id).estado).toBe('EN_ORDEN_COMPRA');
    expect(oc.esHomologo(id)).toBe(true);
    expect(oc.pendientes().map((r) => r.id)).toContain(id);
  });

  it('el borrador exige proveedor, valor e IVA del homólogo', async () => {
    expect(await code(() => oc.generarBorrador(id))).toBe('VALIDACION');
    expect(await code(() => oc.generarBorrador(id, undefined, { proveedorId: 1, valorUnitario: 0, ivaPct: 19 }))).toBe('VALIDACION');
  });

  it('con los datos del homólogo se prepara y se emite la OC (el Profesional Junior también puede)', async () => {
    u.cambiar('junior');
    const b = oc.generarBorrador(id, undefined, { proveedorId: 1, valorUnitario: 100, ivaPct: 19 });
    expect(b.origen).toBe('HOMOLOGO');
    expect(b.valorTotal).toBe(1190);
    const e = await oc.emitir(id, { sedeEntregaId: 'HIC', direccionEntrega: 'Dir', modalidadPago: 'Contado' });
    expect(e.numero).toMatch(/^OC-/);
    expect(reqs.obtener(id).estado).toBe('OC_EMITIDA');
  });

  it('solo Compras prepara la OC', async () => {
    u.cambiar('solicitante');
    expect(await code(() => oc.generarBorrador(id, undefined, { proveedorId: 1, valorUnitario: 100, ivaPct: 19 }))).toBe('ROL_NO_AUTORIZADO');
  });
});
