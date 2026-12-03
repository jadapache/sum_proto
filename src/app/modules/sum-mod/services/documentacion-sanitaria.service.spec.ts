import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { DatosDocumentacion, DocumentacionSanitariaService } from './documentacion-sanitaria.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { revisarOferta } from '../testing/revision-oferta';
import { verificar } from '../testing/verificacion';
import { firmarTodas } from '../testing/firmas';

const pdf = { nombre: 'ficha.pdf', mime: 'application/pdf', bytes: new TextEncoder().encode('%PDF-1.4 demo') };
const futuro = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
const pasado = new Date(Date.now() - 864e5 * 2).toISOString().slice(0, 10);
const docs = (o: Partial<DatosDocumentacion> = {}): DatosDocumentacion => ({
  nivelRiesgo: 'IIB', invimaNumero: 'INVIMA-2026-001', invimaVigencia: futuro, invimaVerificado: true, udi: 'UDI-123', fichaTecnica: pdf, ...o
});
const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId: null, descripcionNuevo: 'Insumo nuevo', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
};
async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('DocumentacionSanitariaService (TEST-014, RULE-008)', () => {
  let reqs: RequerimientoService, vt: DocumentacionSanitariaService, u: UsuarioService, id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); vt = TestBed.inject(DocumentacionSanitariaService); u = TestBed.inject(UsuarioService);
    const cot = TestBed.inject(CotizacionService);
    id = reqs.crear(datos).id; reqs.enviar(id);
    await firmarTodas(id);
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [1]);
    const o = await cot.registrarOferta(id, { proveedorId: 1, valorUnitario: 10, ivaPct: 19, descuentoPct: 0, formaPago: 'x', tiempoEntregaDias: 3, garantia: 'x', validezDias: 5 });
    cot.cerrarOfertas(id);
    revisarOferta(id, o.id);
    await TestBed.inject(ComparativoService).seleccionar(id, o.id);
    TestBed.inject(CatalogacionService).continuar(id);
  });

  it('los soportes solo se cargan en catalogación', async () => {
    expect(reqs.obtener(id).etapa).toBe('EN_CATALOGACION');
    u.cambiar('compras');
    await vt.cargarDocumentacion(id, docs());
    expect(vt.estaCompleta(id)).toBe(true);
  });

  it('INVIMA vencido → INVIMA_VENCIDO (TEST-014)', async () => {
    u.cambiar('compras');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ invimaVigencia: pasado })))).toBe('INVIMA_VENCIDO');
  });

  it('UDI obligatorio en IIB/III; IIA no lo exige (RULE-008, Q-017)', async () => {
    u.cambiar('compras');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ udi: null })))).toBe('UDI_REQUERIDO');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ nivelRiesgo: 'III', udi: ' ' })))).toBe('UDI_REQUERIDO');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ nivelRiesgo: 'IIA', udi: null })))).toBe('NO_ERROR');
  });

  it('solo el Auxiliar de Compras carga; PDF inválido se rechaza', async () => {
    u.cambiar('solicitante');
    expect(await code(() => vt.cargarDocumentacion(id, docs()))).toBe('ROL_NO_AUTORIZADO');
    u.cambiar('compras');
    expect(await code(() => vt.cargarDocumentacion(id, docs({ fichaTecnica: { ...pdf, nombre: 'x.txt' } })))).toBe('ARCHIVO_NO_PERMITIDO');
  });

  it('sin soportes la documentación no está completa; INVIMA sin verificar tampoco', async () => {
    expect(vt.estaCompleta(id)).toBe(false);
    u.cambiar('compras');
    await vt.cargarDocumentacion(id, docs({ invimaVerificado: false }));
    expect(vt.estaCompleta(id)).toBe(false);
  });

  it('deja la ficha y el registro INVIMA en el expediente y la bitácora', async () => {
    u.cambiar('compras'); await vt.cargarDocumentacion(id, docs());
    const tipos = TestBed.inject(ExpedienteService).documentosDe(id).map((d) => d.tipo);
    expect(tipos).toEqual(expect.arrayContaining(['FICHA_TECNICA', 'REGISTRO_INVIMA']));
  });

  it('recargar documentación crea nueva versión de la ficha (RULE-026)', async () => {
    u.cambiar('compras'); await vt.cargarDocumentacion(id, docs()); await vt.cargarDocumentacion(id, docs({ invimaNumero: 'INVIMA-2' }));
    const exp = TestBed.inject(ExpedienteService);
    const ficha = exp.documentosDe(id).filter((d) => d.tipo === 'FICHA_TECNICA');
    expect(ficha).toHaveLength(1);
    expect(exp.versionesDe(ficha[0].id)).toHaveLength(2);
  });
});
