import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { revisarOferta } from '../testing/revision-oferta';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { DemoService } from './demo.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { RevisionOfertaService } from './revision-oferta.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { verificar } from '../testing/verificacion';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL' }
};
const oferta = (proveedorId: number, valorUnitario: number) => ({
  proveedorId, valorUnitario, ivaPct: 19, descuentoPct: 0, formaPago: 'Contado', tiempoEntregaDias: 5, garantia: '1 año', validezDias: 30
});

async function code(f: () => unknown): Promise<string> {
  try { await f(); } catch (e) { return (e as ServicioError).code; }
  return 'NO_ERROR';
}

describe('RevisionOfertaService (Cotización, D-011)', () => {
  let rev: RevisionOfertaService, comp: ComparativoService, cot: CotizacionService, reqs: RequerimientoService, u: UsuarioService;
  let id: string, ofertaIds: string[];

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    rev = TestBed.inject(RevisionOfertaService); comp = TestBed.inject(ComparativoService);
    cot = TestBed.inject(CotizacionService); reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    const flujo = TestBed.inject(AprobacionFlujoService);
    id = reqs.crear(datos).id; reqs.enviar(id);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('junior'); reqs.asignarTipoCompra(id, 2); // el Profesional Junior también opera la cotización
    verificar(id);
    await cot.enviarRfq(id, [1, 2]);
    ofertaIds = [];
    for (const o of [oferta(1, 120), oferta(2, 100)]) {
      ofertaIds.push((await cot.registrarOferta(id, { ...o, soporte: 'cotizacion.pdf' })).id);
    }
    cot.cerrarOfertas(id);
    u.cambiar('compras');
  });

  it('el soporte de la oferta queda registrado', () => {
    expect(cot.ofertasDe(id).map((o) => o.soporte)).toEqual(['cotizacion.pdf', 'cotizacion.pdf']);
  });

  it('sin revisión completa no se puede seleccionar la oferta', async () => {
    expect(await code(() => comp.seleccionar(id, ofertaIds[1]))).toBe('REVISION_PENDIENTE');
    u.cambiar('coordinacion');
    rev.emitirConcepto(id, ofertaIds[1], true);
    u.cambiar('compras');
    expect(await code(() => comp.seleccionar(id, ofertaIds[1]))).toBe('REVISION_PENDIENTE'); // falta Especialista y servicio
  });

  it('con concepto de Coordinación y Especialista y confirmación del servicio, la selección procede', async () => {
    revisarOferta(id, ofertaIds[1]);
    expect(rev.estado(id, ofertaIds[1]).aprobada).toBe(true);
    expect((await comp.seleccionar(id, ofertaIds[1])).etapa).toBe('ADJUDICADO');
  });

  it('un concepto desfavorable exige motivo y bloquea la oferta', async () => {
    u.cambiar('especialista');
    expect(await code(() => rev.emitirConcepto(id, ofertaIds[1], false, ' '))).toBe('OBSERVACION_REQUERIDA');
    rev.emitirConcepto(id, ofertaIds[1], false, 'No cumple la ficha técnica');
    u.cambiar('coordinacion');
    rev.emitirConcepto(id, ofertaIds[1], true);
    u.cambiar('compras');
    rev.confirmarServicio(id, ofertaIds[1], 'CORREO', 'ok');
    expect(rev.estado(id, ofertaIds[1]).aprobada).toBe(false);
    expect(await code(() => comp.seleccionar(id, ofertaIds[1]))).toBe('REVISION_PENDIENTE');
  });

  it('la confirmación del servicio exige nota', () => {
    expect(() => rev.confirmarServicio(id, ofertaIds[0], 'WHATSAPP', ' ')).toThrow();
  });

  it('solo Coordinación y Especialista opinan; solo Compras confirma', () => {
    u.cambiar('solicitante');
    expect(() => rev.emitirConcepto(id, ofertaIds[0], true)).toThrow();
    expect(() => rev.confirmarServicio(id, ofertaIds[0], 'WHATSAPP', 'x')).toThrow();
    u.cambiar('coordinacion');
    expect(() => rev.confirmarServicio(id, ofertaIds[0], 'WHATSAPP', 'x')).toThrow();
  });

  it('el Profesional Junior de Compras también selecciona la oferta', async () => {
    revisarOferta(id, ofertaIds[1]);
    u.cambiar('junior');
    expect((await comp.seleccionar(id, ofertaIds[1])).etapa).toBe('ADJUDICADO');
  });
});
