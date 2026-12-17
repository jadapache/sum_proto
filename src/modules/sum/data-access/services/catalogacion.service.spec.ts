import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { SolicitudCodigoService } from './solicitud-codigo.service';
import { accionDeFila } from '../../domain/accion-fila';
import { SedeId } from '../../domain/models/enums';
import { ExpedienteService } from './expediente.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';
import { firmarTodas } from '../testing/firmas';

const req = (productoId: number | null): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [productoId
    ? { productoId, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }
    : { productoId: null, descripcionNuevo: 'Insumo nuevo', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
});
const oferta = { proveedorId: 2, valorUnitario: 10, ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 };
async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('CatalogacionService (TEST-020..023)', () => {
  let reqs: RequerimientoService, cat: CatalogacionService, u: UsuarioService;

  /** Lleva un requerimiento hasta ADJUDICADO (con o sin pasar por validación técnica según sea nuevo). */
  async function adjudicado(productoId: number | null): Promise<string> {
    const cot = TestBed.inject(CotizacionService);
    const comp = TestBed.inject(ComparativoService), flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('solicitante');
    const id = reqs.crear(req(productoId)).id; reqs.enviar(id);
    await firmarTodas(id);
    verificar(id);
    u.cambiar('jefecompras'); reqs.asignar(id, 'compras');
    u.cambiar('compras');
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, oferta);
    cot.cerrarOfertas(id);
    if (reqs.obtener(id).etapa === 'EN_COMPARATIVO') {
      revisarOferta(id, o.id);
      await comp.seleccionar(id, o.id);
    }
    return id;
  }
  const completos = { FICHA_TECNICA: 'ficha.pdf', REGISTRO_INVIMA: 'INVIMA 1', CODIGO_UDI: 'udi.pdf', AVAL_TECNICO: 'aval.pdf' };
  /** El Auxiliar solicita el código (ADJUDICADO → EN_CATALOGACION) y devuelve el id de la solicitud. */
  function solicitar(id: string, soportes: Record<string, string | null> = completos): string {
    u.cambiar('compras');
    return cat.solicitarCodigo(id, soportes as never).id;
  }
  const datos = (o = {}) => ({ nivelRiesgo: 'IIB' as const, presentacionId: 1, unidadMedida: 'Unidad', sedes: ['HIC', 'ICV', 'IMAP', 'COM'] as SedeId[], codigo: 'INS-9001', codigoBarras: '7700000000001', ...o });

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); cat = TestBed.inject(CatalogacionService); u = TestBed.inject(UsuarioService);
  });

  it('el auxiliar diligencia nombre, tipo, riesgo, presentación y unidad al solicitar el código', async () => {
    const id = await adjudicado(null);
    u.cambiar('compras');
    const sc = cat.solicitarCodigo(id, completos as never, undefined, { nombre: ' Sonda Foley 16 Fr ', tipo: 'Activo Fijo-Bien Devolutivo', nivelRiesgo: 'IIA', presentacionId: 2, unidadMedida: 'Caja' });
    expect(sc).toMatchObject({ producto: 'Sonda Foley 16 Fr', tipo: 'Activo Fijo-Bien Devolutivo', nivelRiesgo: 'IIA', presentacionId: 2, unidadMedida: 'Caja' });
    u.cambiar('tablas');
    const p = await cat.crearCodigo(sc.id, datos({ codigo: 'INS-9100', codigoBarras: null, nombre: 'Sonda Foley 16 Fr látex' }));
    expect(p.nombre).toBe('Sonda Foley 16 Fr látex');
  });

  it('el nombre vacío no se acepta al solicitar el código', async () => {
    const id = await adjudicado(null);
    u.cambiar('compras');
    expect(await code(() => cat.solicitarCodigo(id, completos as never, undefined, { nombre: '  ', tipo: 'Insumo médico', nivelRiesgo: 'I', presentacionId: 1, unidadMedida: 'Unidad' }))).toBe('VALIDACION');
  });

  it('insumo nuevo adjudicado → continuar lo pasa a EN_CATALOGACION (TR-18)', async () => {
    const id = await adjudicado(null);
    expect(reqs.obtener(id).etapa).toBe('ADJUDICADO');
    expect(cat.continuar(id).etapa).toBe('EN_CATALOGACION');
  });

  it('«Solicitar código» crea la solicitud Pendiente con proveedor y soportes (WI-039)', async () => {
    const id = await adjudicado(null);
    const s = TestBed.inject(SolicitudCodigoService).obtener(solicitar(id, { ...completos, CODIGO_UDI: null }));
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(reqs.obtener(id).estado).toBe('COTIZADO');
    expect(s.estado).toBe('PENDIENTE');
    expect(s.proveedorId).toBe(2);
    expect(s.soportes.CODIGO_UDI).toBeNull();
  });

  it('crea código: activa solo las sedes marcadas, asocia proveedor, deja Creada y el requerimiento sigue Cotizado con Generar OC (WI-039)', async () => {
    const id = await adjudicado(null);
    const sid = solicitar(id);
    u.cambiar('tablas');
    const p = await cat.crearCodigo(sid, datos({ sedes: ['HIC', 'IMAP'] }));
    const r = reqs.obtener(id);
    expect(r.etapa).toBe('EN_ORDEN_COMPRA');
    expect(r.estado).toBe('COTIZADO');
    expect(accionDeFila(r, 'ACT-05', 'compras', null, false).id).toBe('GENERAR_OC');
    expect(cat.sedesDe(p.id).map((s) => s.sedeId).sort()).toEqual(['HIC', 'IMAP']);
    expect(cat.proveedoresDe(p.id).map((x) => x.proveedorId)).toEqual([2]);
    expect(p.nivelRiesgo).toBe('IIB');
    expect(TestBed.inject(SolicitudCodigoService).obtener(sid).estado).toBe('CREADA');
    expect(TestBed.inject(ExpedienteService).documentosDe(id).some((d) => d.tipo === 'CODIGO_PRODUCTO')).toBe(true);
  });

  it('sin código explícito asigna un entero autoincremental (1, 2…)', async () => {
    const sa = solicitar(await adjudicado(null));
    const sb = solicitar(await adjudicado(null));
    u.cambiar('tablas');
    const a = await cat.crearCodigo(sa, datos({ codigo: undefined, codigoBarras: null }));
    const b = await cat.crearCodigo(sb, datos({ codigo: undefined, codigoBarras: null }));
    expect([a.codigo, b.codigo]).toEqual(['1', '2']);
  });

  it('dos insumos sin código: una solicitud y un código por insumo; avanza a la OC con el último (WI-024)', async () => {
    const cot = TestBed.inject(CotizacionService), comp = TestBed.inject(ComparativoService);
    u.cambiar('solicitante');
    const d = req(null);
    d.items.push({ productoId: null, descripcionNuevo: 'Segundo insumo', presentacionId: 1, cantidad: 3, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' });
    const id = reqs.crear(d).id; reqs.enviar(id);
    await firmarTodas(id);
    verificar(id);
    u.cambiar('jefecompras'); reqs.asignar(id, 'compras');
    u.cambiar('compras');
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, { ...oferta, valorUnitario: undefined, preciosLinea: [10, 20] });
    cot.cerrarOfertas(id);
    revisarOferta(id, o.id);
    await comp.seleccionar(id, o.id);

    const s0 = cat.solicitarCodigo(id, completos as never);
    expect(s0.lineaIndex).toBe(0);
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(cat.lineaPorSolicitar(reqs.obtener(id))).toBe(1);
    const s1 = cat.solicitarCodigo(id, completos as never);
    expect([s1.lineaIndex, s1.producto]).toEqual([1, 'Segundo insumo']);
    expect(await code(() => cat.solicitarCodigo(id, completos as never))).toBe('ESTADO_INVALIDO');

    u.cambiar('tablas');
    await cat.crearCodigo(s0.id, datos({ codigo: 'A-1', codigoBarras: null }));
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION'); // falta el código del segundo insumo
    await cat.crearCodigo(s1.id, datos({ codigo: 'A-2', codigoBarras: null }));
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
    const r = reqs.obtener(id);
    expect([cat.codigoDe(id, 0)?.codigo, cat.codigoDe(id, 1)?.codigo]).toEqual(['A-1', 'A-2']);
    expect(cat.productoIdDeLinea(r, 1)).toBe(cat.codigoDe(id, 1)!.id);
  });

  it('sin los 4 soportes no se crea ni activa el código (punto de control 4)', async () => {
    const id = await adjudicado(null);
    const sid = solicitar(id, { ...completos, CODIGO_UDI: null });
    u.cambiar('tablas');
    expect(await code(() => cat.crearCodigo(sid, datos()))).toBe('PRECONDICION_NO_CUMPLIDA');
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(cat.productos()).toHaveLength(0);
    expect(TestBed.inject(SolicitudCodigoService).obtener(sid).estado).toBe('PENDIENTE');
  });

  it('sin proveedor adjudicado no se crea código (punto de control 4)', async () => {
    const id = await adjudicado(null);
    const sid = solicitar(id);
    TestBed.inject(ComparativoService).restablecer();
    u.cambiar('tablas');
    expect(await code(() => cat.crearCodigo(sid, datos()))).toBe('PRECONDICION_NO_CUMPLIDA');
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(cat.productos()).toHaveLength(0);
  });

  it('código o código de barras duplicado → CODIGO_DUPLICADO con el producto existente (TEST-021)', async () => {
    const a = await adjudicado(null); const sa = solicitar(a);
    u.cambiar('tablas'); await cat.crearCodigo(sa, datos());
    const b = await adjudicado(null); const sb = solicitar(b);
    u.cambiar('tablas');
    expect(await code(() => cat.crearCodigo(sb, datos({ codigoBarras: null })))).toBe('CODIGO_DUPLICADO');
    expect(await code(() => cat.crearCodigo(sb, datos({ codigo: 'INS-9002' })))).toBe('CODIGO_DUPLICADO'); // mismo código de barras
    expect(await code(() => cat.crearCodigo(sb, datos({ codigo: 'ins-0001', codigoBarras: null })))).toBe('CODIGO_DUPLICADO'); // existente en el catálogo
    try { await cat.crearCodigo(sb, datos({ codigoBarras: null })); } catch (e) { expect((e as ServicioError).message).toContain('Insumo nuevo'); }
    expect(reqs.obtener(b).etapa).toBe('EN_CATALOGACION');
  });

  it('falla en una sede → rollback total (TEST-022)', async () => {
    const id = await adjudicado(null); const sid = solicitar(id);
    u.cambiar('tablas');
    let n = 0;
    const orig = (cat as any).activarEnSede.bind(cat);
    vi.spyOn(cat as any, 'activarEnSede').mockImplementation((...a: unknown[]) => {
      if (++n === 3) throw new Error('fallo de sede');
      return orig(...a);
    });
    await expect(cat.crearCodigo(sid, datos())).rejects.toThrow('fallo de sede');
    expect(cat.productos()).toHaveLength(0);
    expect(cat.sedes()).toHaveLength(0);
    expect(cat.proveedores()).toHaveLength(0);
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(localStorage.getItem('sum.catalogacion.productos.v1')).toBeNull();
  });

  it('insumo existente: continuar asocia el proveedor adjudicado → EN_ORDEN_COMPRA (TEST-023)', async () => {
    const id = await adjudicado(1003);
    expect(reqs.obtener(id).etapa).toBe('ADJUDICADO');
    const r = cat.continuar(id);
    expect(r.etapa).toBe('EN_ORDEN_COMPRA');
    expect(cat.proveedoresDe(1003).map((p) => p.proveedorId)).toEqual([2]);
  });

  it('solo Tablas Básicas crea el código; solo el Auxiliar solicita y continúa', async () => {
    const id = await adjudicado(null);
    u.cambiar('solicitante');
    expect(await code(() => cat.continuar(id))).toBe('ROL_NO_AUTORIZADO');
    expect(await code(() => cat.solicitarCodigo(id, completos))).toBe('ROL_NO_AUTORIZADO');
    const sid = solicitar(id);
    for (const rol of ['compras', 'solicitante', 'jefecompras']) {
      u.cambiar(rol);
      expect(await code(() => cat.crearCodigo(sid, datos()))).toBe('ROL_NO_AUTORIZADO');
    }
    u.cambiar('tablas');
    expect(await code(() => cat.crearCodigo(sid, datos({ sedes: [] })))).toBe('VALIDACION');
    u.cambiar('compras');
    expect(await code(() => cat.continuar(id))).toBe('ESTADO_INVALIDO');
  });
});
