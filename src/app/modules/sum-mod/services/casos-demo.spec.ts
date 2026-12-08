import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AUX_ANA, AUX_CARLOS, AUX_LAURA } from '../data/casos-demo.mock';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { CLAVE_CASOS_DEMO, DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { RequerimientoService } from './requerimiento.service';
import { RevisionService } from './revision.service';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

/** WI-042: casos de demo de los tableros (plan de rediseño, sección 6). */
describe('Casos de demo del rediseño (WI-042)', () => {
  let reqs: RequerimientoService;
  const porNumero = (n: number) => reqs.lista().find((r) => r.numero === String(n))!;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    reqs = TestBed.inject(RequerimientoService);
    await TestBed.inject(DemoService).restablecerConCasos();
  });

  it('siembra los requerimientos del tablero Main con su estado', () => {
    const estados = Object.fromEntries([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 22].map((n) => [n, porNumero(n).estado]));
    expect(estados).toEqual({
      1: 'CERRADO', 2: 'COTIZADO', 3: 'APROBADO', 4: 'ORDEN_COMPRA', 5: 'PENDIENTE', 6: 'DEVUELTO', 8: 'VERIFICADO',
      9: 'VERIFICADO', 10: 'ATENDIDO_SIN_COMPRA', 11: 'PENDIENTE', 12: 'PENDIENTE', 22: 'VERIFICADO'
    });
    expect([5, 11, 12].map((n) => porNumero(n).nivelAprobacionActual)).toEqual([3, 3, 3]);
  });

  it('el requerimiento 3 trae sus dos insumos, las tres firmas y la validación «No cubre» del catéter', () => {
    const r = porNumero(3);
    expect(r.items.map((i) => [i.productoId, i.cantidad])).toEqual([[1003, 3], [1004, 12]]);
    const firmas = TestBed.inject(AprobacionFlujoService).historial(r.id);
    expect(firmas.map((a) => [a.nivel, a.usuario])).toEqual([[1, 'especialista'], [2, 'jefe'], [3, 'gerencia']]);
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(r.id).map((e) => e.evento)).toEqual(['crear', 'enviar', 'editar', 'aprobar', 'aprobar', 'aprobar']);
    expect(TestBed.inject(RevisionService).registros().find((x) => x.requerimientoId === r.id)?.insumos).toEqual([{ linea: 0, homologoId: null, cubre: false }]);
    const inv = TestBed.inject(InventarioService);
    expect([inv.existenciaTotal(1003), inv.existenciaConsignacion(1003), inv.antecedentes(1003).length]).toEqual([2, 4, 3]);
  });

  it('Mis asignadas de Ana María Ríos: 16 (2 de 4), 17 (4 de 4), 19 (1 de 3) y 9 sin RFQ', () => {
    const cot = TestBed.inject(CotizacionService);
    const fila = (n: number) => { const r = porNumero(n); return [cot.ofertasDe(r.id).length, cot.rfqDe(r.id)?.proveedorIds.length ?? 0]; };
    expect([fila(16), fila(17), fila(19), fila(9)]).toEqual([[2, 4], [4, 4], [1, 3], [0, 0]]);
    expect([16, 17, 19, 9].every((n) => porNumero(n).auxiliarId === AUX_ANA)).toBe(true);
    expect(TestBed.inject(ComparativoService).seleccionDe(porNumero(2).id)?.proveedorId).toBe(3);
  });

  it('carga «en gestión»: Ana 6, Carlos 9, Laura 4; 18, 22 y 8 quedan sin responsable', () => {
    const enGestion = (u: string) => reqs.lista().filter((r) => r.auxiliarId === u && r.etapa !== 'CERRADO').length;
    expect([enGestion(AUX_ANA), enGestion(AUX_CARLOS), enGestion(AUX_LAURA)]).toEqual([6, 9, 4]);
    expect([18, 22, 8].map((n) => porNumero(n).auxiliarId)).toEqual([null, null, null]);
  });

  it('la numeración sigue después del mayor caso sembrado y la marca evita volver a sembrar', async () => {
    TestBed.inject(UsuarioService).cambiar('solicitante');
    const nuevo = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1001, presentacionId: 1, cantidad: 1, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    });
    expect(nuevo.numero).toBe('36');
    expect(localStorage.getItem(CLAVE_CASOS_DEMO)).toBe('true');
    await TestBed.inject(DemoService).cargarSiFalta();
    expect(reqs.lista().some((r) => r.id === nuevo.id)).toBe(true);
  });

  it('el expediente muestra el tiempo en etapa desde la última firma', () => {
    const r = porNumero(3);
    const enc = TestBed.inject(ExpedienteService).encabezado(r, new Date('2026-12-03T16:05:00').getTime());
    expect(enc.tiempoEnEtapaMs).toBe(32 * 3_600_000);
  });
});
