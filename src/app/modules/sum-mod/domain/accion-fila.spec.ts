import { describe, expect, it } from 'vitest';
import { accionDeFila } from './accion-fila';
import { ActorId, Etapa } from '../models/enums';
import { Requerimiento } from '../models/requerimiento.model';

const req = (etapa: Etapa, extra: Partial<Requerimiento> = {}) =>
  ({ etapa, cancelacion: null, ubicacionId: 1, nivelAprobacionActual: null, auxiliarId: undefined, items: [], ...extra }) as unknown as Requerimiento;
const accion = (r: Requerimiento, actor: ActorId, usuario = 'x', ubic: number | null = null, codigo = false) => accionDeFila(r, actor, usuario, ubic, codigo);

describe('accionDeFila: botón único según estado y rol (plan 3.3, WI-032)', () => {
  it('Servicio solicitante: «Corregir y reenviar» solo en sus devueltos', () => {
    expect(accion(req('DEVUELTO'), 'ACT-01', 'x', 1)).toMatchObject({ texto: 'Corregir y reenviar', requiere: true });
    expect(accion(req('DEVUELTO'), 'ACT-01', 'x', 3)).toMatchObject({ texto: 'Ver expediente', requiere: false });
    expect(accion(req('PENDIENTE_APROBACION', { nivelAprobacionActual: 1 }), 'ACT-01', 'x', 1).id).toBe('VER_EXPEDIENTE');
  });

  it('Especialista, Jefe del Servicio y Gerencia aprueban solo en su nivel', () => {
    const n1 = req('PENDIENTE_APROBACION', { nivelAprobacionActual: 1 });
    const n2 = req('PENDIENTE_APROBACION', { nivelAprobacionActual: 2 });
    const n3 = req('PENDIENTE_APROBACION', { nivelAprobacionActual: 3 });
    expect(accion(n1, 'ACT-12').id).toBe('APROBAR');
    expect(accion(n2, 'ACT-12').id).toBe('VER_EXPEDIENTE');
    expect(accion(n2, 'ACT-13').id).toBe('APROBAR');
    expect(accion(n3, 'ACT-13').id).toBe('VER_EXPEDIENTE');
    expect(accion(n3, 'ACT-04').id).toBe('APROBAR');
    expect(accion(n1, 'ACT-04').id).toBe('VER_EXPEDIENTE'); // Gerencia solo con las dos aprobaciones previas
  });

  it('Planeación revisa los Aprobados', () => {
    expect(accion(req('APROBADO'), 'ACT-11').texto).toBe('Revisar requerimiento');
    expect(accion(req('VERIFICADO'), 'ACT-11').id).toBe('VER_EXPEDIENTE');
  });

  it('Jefe de Compras asigna los Verificados sin responsable', () => {
    expect(accion(req('VERIFICADO'), 'ACT-15').texto).toBe('Asignar auxiliar');
    expect(accion(req('VERIFICADO', { auxiliarId: 'compras' }), 'ACT-15').id).toBe('VER_EXPEDIENTE');
  });

  it('Auxiliar de Compras: solo lo asignado a él; cotizar, pedir código o generar la OC', () => {
    const mio = (e: Etapa) => req(e, { auxiliarId: 'compras' });
    expect(accion(mio('VERIFICADO'), 'ACT-05', 'compras').texto).toBe('Gestionar cotización');
    expect(accion(mio('EN_COMPARATIVO'), 'ACT-05', 'compras').id).toBe('GESTIONAR_COTIZACION');
    expect(accion(mio('ADJUDICADO'), 'ACT-05', 'compras', null, false).texto).toBe('Solicitar código');
    expect(accion(mio('ADJUDICADO'), 'ACT-05', 'compras', null, true).texto).toBe('Generar OC');
    expect(accion(mio('EN_ORDEN_COMPRA'), 'ACT-05', 'compras').texto).toBe('Generar OC');
    expect(accion(req('VERIFICADO', { auxiliarId: 'otro' }), 'ACT-05', 'compras').id).toBe('VER_EXPEDIENTE');
    expect(accion(req('VERIFICADO'), 'ACT-05', 'compras').id).toBe('VER_EXPEDIENTE');
  });

  it('Tablas Básicas revisa las solicitudes de código; Bodega recibe las OC enviadas', () => {
    expect(accion(req('EN_CATALOGACION'), 'ACT-16').texto).toBe('Revisar');
    expect(accion(req('OC_ENVIADA'), 'ACT-02').texto).toBe('Recibir mercancía');
    expect(accion(req('RECEPCION_PARCIAL'), 'ACT-02').id).toBe('RECIBIR');
    expect(accion(req('OC_EMITIDA'), 'ACT-02').id).toBe('VER_EXPEDIENTE');
  });

  it('en cualquier otro caso es «Ver expediente» (Cerrado, Orden de Compra, Atendido sin compra, canceladas)', () => {
    for (const e of ['CERRADO', 'ATENDIDO', 'RECHAZADO'] as Etapa[]) {
      for (const a of ['ACT-01', 'ACT-02', 'ACT-04', 'ACT-05', 'ACT-11', 'ACT-12', 'ACT-13', 'ACT-15', 'ACT-16'] as ActorId[]) {
        expect(accion(req(e, { auxiliarId: 'compras' }), a, 'compras', 1).id, `${e} ${a}`).toBe('VER_EXPEDIENTE');
      }
    }
    const cancelada = req('DEVUELTO', { cancelacion: { motivo: 'x' } as never });
    expect(accion(cancelada, 'ACT-01', 'x', 1).id).toBe('VER_EXPEDIENTE');
  });
});
