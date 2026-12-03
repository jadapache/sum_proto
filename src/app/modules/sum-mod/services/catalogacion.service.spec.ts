import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { DocumentacionSanitariaService } from './documentacion-sanitaria.service';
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
const pdf = { nombre: 'ficha.pdf', mime: 'application/pdf', bytes: new TextEncoder().encode('%PDF-1.4 demo') };
const futuro = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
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
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [2]);
    const o = await cot.registrarOferta(id, oferta);
    cot.cerrarOfertas(id);
    if (reqs.obtener(id).etapa === 'EN_COMPARATIVO') {
      revisarOferta(id, o.id);
      await comp.seleccionar(id, o.id);
    }
    return id;
  }
  /** Soportes sanitarios del insumo nuevo (RULE-008): requisito para crear el código. */
  async function soportes(id: string): Promise<void> {
    u.cambiar('compras');
    await TestBed.inject(DocumentacionSanitariaService).cargarDocumentacion(id, {
      nivelRiesgo: 'IIB', invimaNumero: 'INV-1', invimaVigencia: futuro, invimaVerificado: true, udi: 'U1', fichaTecnica: pdf
    });
  }
  const datos = (o = {}) => ({ codigo: 'INS-9001', codigoBarras: '7700000000001', nombre: 'Insumo nuevo', presentacionId: 1, ...o });

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); cat = TestBed.inject(CatalogacionService); u = TestBed.inject(UsuarioService);
  });

  it('insumo nuevo adjudicado → continuar lo pasa a EN_CATALOGACION (TR-18)', async () => {
    const id = await adjudicado(null);
    expect(reqs.obtener(id).etapa).toBe('ADJUDICADO');
    expect(cat.continuar(id).etapa).toBe('EN_CATALOGACION');
  });

  it('crea código: producto activo en 4 sedes + proveedor + EN_ORDEN_COMPRA + expediente (TEST-020)', async () => {
    const id = await adjudicado(null); cat.continuar(id);
    await soportes(id);
    const p = await cat.crearCodigo(id, datos());
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
    expect(cat.sedesDe(p.id).map((s) => s.sedeId).sort()).toEqual(['COM', 'HIC', 'ICV', 'IMAP']);
    expect(cat.sedesDe(p.id).every((s) => s.activo)).toBe(true);
    expect(cat.proveedoresDe(p.id).map((x) => x.proveedorId)).toEqual([2]);
    expect(p.nivelRiesgo).toBe('IIB');
    expect(TestBed.inject(ExpedienteService).documentosDe(id).some((d) => d.tipo === 'CODIGO_PRODUCTO')).toBe(true);
  });

  it('sin soportes sanitarios no se crea código (RULE-013, TEST-020)', async () => {
    const id = await adjudicado(null);
    cat.continuar(id);
    u.cambiar('compras');
    expect(await code(() => cat.crearCodigo(id, datos()))).toBe('PRECONDICION_NO_CUMPLIDA');
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(cat.productos()).toHaveLength(0);
  });

  it('sin adjudicación no se crea código (RULE-013, TEST-020)', async () => {
    const id = await adjudicado(null);
    cat.continuar(id);
    await soportes(id);
    TestBed.inject(ComparativoService).restablecer();
    expect(await code(() => cat.crearCodigo(id, datos()))).toBe('PRECONDICION_NO_CUMPLIDA');
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    expect(cat.productos()).toHaveLength(0);
  });

  it('código o código de barras duplicado → CODIGO_DUPLICADO con el producto existente (TEST-021)', async () => {
    const a = await adjudicado(null); cat.continuar(a);
    await soportes(a);
    await cat.crearCodigo(a, datos());
    const b = await adjudicado(null); cat.continuar(b);
    await soportes(b);
    expect(await code(() => cat.crearCodigo(b, datos({ codigoBarras: null })))).toBe('CODIGO_DUPLICADO');
    expect(await code(() => cat.crearCodigo(b, datos({ codigo: 'INS-9002' })))).toBe('CODIGO_DUPLICADO'); // mismo código de barras
    expect(await code(() => cat.crearCodigo(b, datos({ codigo: 'ins-0001', codigoBarras: null })))).toBe('CODIGO_DUPLICADO'); // existente en el catálogo
    try { await cat.crearCodigo(b, datos({ codigoBarras: null })); } catch (e) { expect((e as ServicioError).message).toContain('Insumo nuevo'); }
    expect(reqs.obtener(b).etapa).toBe('EN_CATALOGACION');
  });

  it('falla en una sede → rollback total (TEST-022)', async () => {
    const id = await adjudicado(null); cat.continuar(id);
    await soportes(id);
    let n = 0;
    const orig = (cat as any).activarEnSede.bind(cat);
    vi.spyOn(cat as any, 'activarEnSede').mockImplementation((...a: unknown[]) => {
      if (++n === 3) throw new Error('fallo de sede');
      return orig(...a);
    });
    await expect(cat.crearCodigo(id, datos())).rejects.toThrow('fallo de sede');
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

  it('solo el Auxiliar de Compras crea y continúa; estado correcto', async () => {
    const id = await adjudicado(null);
    u.cambiar('solicitante');
    expect(await code(() => cat.continuar(id))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras'); cat.continuar(id);
    await soportes(id);
    u.cambiar('solicitante');
    expect(await code(() => cat.crearCodigo(id, datos()))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(await code(() => cat.crearCodigo(id, datos({ codigo: ' ' })))).toBe('VALIDACION');
    expect(await code(() => cat.continuar(id))).toBe('ESTADO_INVALIDO');
  });
});
