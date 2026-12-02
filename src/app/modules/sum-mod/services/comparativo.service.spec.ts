import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL' }
};
const of = (proveedorId: number, valorUnitario: number, ivaPct = 19, descuentoPct = 0) => ({
  proveedorId, valorUnitario, ivaPct, descuentoPct, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5
});
async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('ComparativoService (TEST-016..019)', () => {
  let reqs: RequerimientoService, comp: ComparativoService, cot: CotizacionService, u: UsuarioService, id: string;
  let ofertaIds: string[];

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); comp = TestBed.inject(ComparativoService);
    cot = TestBed.inject(CotizacionService); u = TestBed.inject(UsuarioService);
    const flujo = TestBed.inject(AprobacionFlujoService);
    id = reqs.crear(datos).id; reqs.enviar(id);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [1, 2, 3]);
    ofertaIds = [];
    for (const o of [of(1, 120), of(2, 100), of(3, 110)]) ofertaIds.push((await cot.registrarOferta(id, o)).id);
    cot.cerrarOfertas(id);
    for (const oid of ofertaIds.slice(0, 2)) revisarOferta(id, oid);
  });

  it('ordena por valor comparable y sugiere la menor (TEST-016)', () => {
    const f = comp.filas(id);
    expect(f.map((x) => x.proveedorId)).toEqual([2, 3, 1]);
    expect(f[0].esMenor).toBe(true);
    expect(f[0].valorComparable).toBe(1190); // 100 × 10 × 1,19
    expect(f.filter((x) => x.esMenor)).toHaveLength(1);
  });

  it('la base de comparación es configurable (Q-016)', () => {
    comp.fijarBase('UNITARIO');
    expect(comp.filas(id)[0].valorComparable).toBe(100);
    comp.fijarBase('TOTAL_IVA_DESCUENTO');
    expect(comp.valorComparable({ ...cot.ofertasDe(id)[0], descuentoPct: 10, ivaPct: 0 }, 10)).toBe(1080);
  });

  it('seleccionar la menor adjudica directamente, sin sobrecosto (TEST-016)', async () => {
    const r = await comp.seleccionar(id, ofertaIds[1]);
    expect(r.etapa).toBe('ADJUDICADO');
    expect(comp.seleccionDe(id)?.esMenorValor).toBe(true);
    const tipos = TestBed.inject(ExpedienteService).documentosDe(id).map((d) => d.tipo);
    expect(tipos).toContain('COMPARATIVO');
    expect(tipos).not.toContain('JUSTIFICACION_SOBRECOSTO');
  });

  it('seleccionar otra sin justificación → JUSTIFICACION_REQUERIDA (TEST-018)', async () => {
    expect(await code(() => comp.seleccionar(id, ofertaIds[0], '  '))).toBe('JUSTIFICACION_REQUERIDA');
    expect(reqs.obtener(id).etapa).toBe('EN_COMPARATIVO');
  });

  it('con justificación pasa a PENDIENTE_APROB_SOBRECOSTO y deja comparativo y justificación (TEST-017)', async () => {
    const r = await comp.seleccionar(id, ofertaIds[0], 'Mejor calidad');
    expect(r.etapa).toBe('PENDIENTE_APROB_SOBRECOSTO');
    const sel = comp.seleccionDe(id)!;
    expect(sel.esMenorValor).toBe(false);
    expect(sel.valorSeleccionado - sel.valorMenor).toBe(238);
    const tipos = TestBed.inject(ExpedienteService).documentosDe(id).map((d) => d.tipo);
    expect(tipos).toEqual(expect.arrayContaining(['COMPARATIVO', 'JUSTIFICACION_SOBRECOSTO']));
  });

  it('Gerencia aprueba → ADJUDICADO; rechaza → vuelve a EN_COMPARATIVO (TEST-019)', async () => {
    const flujo = TestBed.inject(AprobacionFlujoService);
    await comp.seleccionar(id, ofertaIds[0], 'Mejor calidad');
    u.cambiar('gerencia');
    expect((await flujo.decidirSobrecosto(id, 'RECHAZAR', 'Muy caro')).etapa).toBe('EN_COMPARATIVO');
    u.cambiar('compras');
    await comp.seleccionar(id, ofertaIds[0], 'Insisto');
    u.cambiar('gerencia');
    expect((await flujo.decidirSobrecosto(id, 'APROBAR')).etapa).toBe('ADJUDICADO');
  });

  it('solo Compras, solo en EN_COMPARATIVO y oferta propia', async () => {
    u.cambiar('solicitante');
    expect(await code(() => comp.seleccionar(id, ofertaIds[1]))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(await code(() => comp.seleccionar(id, 'otra'))).toBe('VALIDACION');
    await comp.seleccionar(id, ofertaIds[1]);
    expect(await code(() => comp.seleccionar(id, ofertaIds[1]))).toBe('ESTADO_INVALIDO');
  });
});
