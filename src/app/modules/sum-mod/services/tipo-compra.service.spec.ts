import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const datos = (productoId: number, cantidad: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId, presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL' }
});
async function code(p: Promise<unknown> | (() => unknown)): Promise<string> {
  try { await (typeof p === 'function' ? p() : p); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('Tipo de compra (TEST-040, RULE-030)', () => {
  let reqs: RequerimientoService, u: UsuarioService, id: string;
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    id = reqs.crear(datos(1003, 2)).id; reqs.enviar(id);
    const flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
  });

  it('Verificar sin tipo de compra → VALIDACION; con tipo asignado por Compras → EN_COTIZACION', async () => {
    u.cambiar('compras');
    expect(reqs.obtener(id).etapa).toBe('APROBADO');
    expect(await code(() => reqs.aplicar(id, 'verificar', { verificadoCompras: true, verificadoCoordinacion: true, tipoCompraId: reqs.obtener(id).tipoCompraId }))).toBe('VALIDACION');
    const a = reqs.asignarTipoCompra(id, 2);
    expect(a.tipoCompraId).toBe(2);
    expect(a.etapa).toBe('APROBADO');
    reqs.aplicar(id, 'verificar', { verificadoCompras: true, verificadoCoordinacion: true, tipoCompraId: a.tipoCompraId });
    expect(reqs.aplicar(id, 'enviarRFQ', { rfqValida: true, tipoCompraId: a.tipoCompraId }).etapa).toBe('EN_COTIZACION');
  });

  it('solo Compras asigna y el tipo debe existir en el catálogo', async () => {
    u.cambiar('solicitante');
    expect(await code(() => reqs.asignarTipoCompra(id, 1))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(await code(() => reqs.asignarTipoCompra(id, 99))).toBe('VALIDACION');
  });

});
