import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { aplicarFiltros, FILTROS_VACIOS } from '../../domain/bandeja';
import { DemoService } from './demo.service';
import { FILTROS_INFORME_VACIOS, InformesRequisicionesService } from './informes-requisiciones.service';
import { DatosRequerimiento, RequerimientoService } from './requerimiento.service';
import { UsuarioService } from './usuario.service';

const datos = (productoId: number, cantidad: number, ubicacionId: number, sedeId: 'HIC' | 'ICV' = 'HIC'): DatosRequerimiento => ({
  sedeId, ubicacionId, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'Necesidad, urgente', impactoClinico: 'ALTO',
  items: [{ productoId, presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
});

describe('InformesRequisicionesService (TEST-042)', () => {
  let inf: InformesRequisicionesService, u: UsuarioService, reqs: RequerimientoService;

  /** 3 requerimientos de 2 ubicaciones: Cirugía (2: uno cancelado) y UCI Adultos (1). */
  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    inf = TestBed.inject(InformesRequisicionesService); u = TestBed.inject(UsuarioService); reqs = TestBed.inject(RequerimientoService);
    u.cambiar('solicitante');
    reqs.crear(datos(1001, 5, 1));
    const r2 = reqs.crear(datos(1002, 3, 1)); reqs.cancelar(r2.id);
    reqs.crear(datos(1001, 2, 3, 'ICV'));
    u.cambiar('compras');
  });

  it('consolidado por ubicación: totales correctos (TEST-042)', () => {
    const i = inf.generar('consolidado-ubicacion');
    expect(i.filas).toEqual([
      { grupo: 'Cirugía', requerimientos: 2, cantidad: 8, enCurso: 1, cerrados: 0, anulados: 1 },
      { grupo: 'UCI Adultos', requerimientos: 1, cantidad: 2, enCurso: 1, cerrados: 0, anulados: 0 }
    ]);
    expect(i.totales).toEqual({ grupo: 'TOTAL', requerimientos: 3, cantidad: 10, enCurso: 2, cerrados: 0, anulados: 1 });
  });

  it('consolidado por producto agrupa por insumo', () => {
    const i = inf.generar('consolidado-producto');
    expect(i.filas.map((f) => [f['grupo'], f['requerimientos'], f['cantidad']])).toEqual([
      ['Guantes de nitrilo talla M', 2, 7], ['Jeringa desechable 10 ml', 1, 3]
    ]);
    expect(i.totales?.['cantidad']).toBe(10);
  });

  it('el listado coincide con las bandejas (mismo filtro y fuente) y el ampliado agrega columnas', () => {
    const lista = inf.generar('listado');
    const esperado = aplicarFiltros(reqs.lista(), FILTROS_VACIOS, () => false, (r) => inf.insumo(r));
    expect(lista.filas.map((f) => f['numero']).sort()).toEqual(esperado.map((r) => r.numero).sort());
    expect(lista.totales).toBeNull();
    const amp = inf.generar('ampliado');
    expect(amp.filas).toHaveLength(lista.filas.length);
    expect(amp.columnas.length).toBeGreaterThan(lista.columnas.length);
    expect(amp.filas[0]).toHaveProperty('solicitante', 'solicitante');
    expect(amp.filas[0]).toHaveProperty('cancelada', 'No');
  });

  it('filtros: estado, sede, ubicación y texto', () => {
    expect(inf.generar('listado', { ...FILTROS_INFORME_VACIOS, estado: 'CANCELADA' }).filas).toHaveLength(1);
    expect(inf.generar('listado', { ...FILTROS_INFORME_VACIOS, sedeId: 'ICV' }).filas).toHaveLength(1);
    expect(inf.generar('listado', { ...FILTROS_INFORME_VACIOS, ubicacionId: 1 }).filas).toHaveLength(2);
    expect(inf.generar('listado', { ...FILTROS_INFORME_VACIOS, q: 'jeringa' }).filas).toHaveLength(1);
    expect(inf.generar('listado', { ...FILTROS_INFORME_VACIOS, desde: '2999-01-01' }).filas).toHaveLength(0);
  });

  it('sin datos: informe vacío, sin fila de totales', () => {
    const i = inf.generar('consolidado-ubicacion', { ...FILTROS_INFORME_VACIOS, estado: 'CERRADO' });
    expect(i.filas).toEqual([]);
    expect(i.totales).toBeNull();
    expect(inf.csv(i).split('\r\n')).toHaveLength(1);
  });

  it('el servicio solicitante solo ve su ubicación (RULE-025)', () => {
    u.cambiar('solicitante');
    expect(inf.generar('listado').filas).toHaveLength(2);
    expect(inf.generar('consolidado-ubicacion').totales?.['requerimientos']).toBe(2);
  });

  it('CSV: encabezado, filas y totales, con celdas escapadas', () => {
    const csv = inf.csv(inf.generar('consolidado-ubicacion')).split('\r\n');
    expect(csv[0]).toBe('Ubicación,Requerimientos,Cantidad total,En curso,Cerrados,Rechazados/Cancelados');
    expect(csv).toHaveLength(4);
    expect(csv.at(-1)).toBe('TOTAL,3,10,2,0,1');
    const amp = inf.csv(inf.generar('ampliado'));
    expect(amp).toContain('"Necesidad, urgente"');
  });
});
