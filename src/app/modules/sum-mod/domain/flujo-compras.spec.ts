import { describe, expect, it } from 'vitest';
import { ETAPAS } from '../models/enums';
import { ESTADOS_FLUJO, ESTADO_FLUJO_ETIQUETA, estaCerrada } from './flujo-compras';
import { EstadoAnterior, estadoDeEtapa, estadoFlujoDe, etiquetaEstado, migrarEstado } from './migracion-estados';

describe('flujo de compras: nueve estados (WI-030)', () => {
  it('define exactamente los nueve estados, sin Producto Creado', () => {
    expect([...ESTADOS_FLUJO]).toEqual(['PENDIENTE', 'DEVUELTO', 'RECHAZADO', 'APROBADO', 'ATENDIDO_SIN_COMPRA', 'VERIFICADO', 'COTIZADO', 'ORDEN_COMPRA', 'CERRADO']);
    expect(ESTADOS_FLUJO.map((e) => ESTADO_FLUJO_ETIQUETA[e])).toEqual([
      'Pendiente', 'Devuelto', 'Rechazado', 'Aprobado', 'Atendido sin compra', 'Verificado', 'Cotizado', 'Orden de Compra', 'Cerrado'
    ]);
  });

  it('toda etapa interna pertenece a un estado', () => {
    for (const e of ETAPAS) expect(ESTADOS_FLUJO).toContain(estadoDeEtapa(e));
  });

  it('agrupa las etapas por estado', () => {
    expect(['BORRADOR', 'ENVIADO', 'PENDIENTE_APROBACION'].map((e) => estadoDeEtapa(e as never))).toEqual(['PENDIENTE', 'PENDIENTE', 'PENDIENTE']);
    expect(estadoDeEtapa('DEVUELTO')).toBe('DEVUELTO');
    expect(estadoDeEtapa('RECHAZADO')).toBe('RECHAZADO');
    expect(estadoDeEtapa('APROBADO')).toBe('APROBADO');
    expect(estadoDeEtapa('ATENDIDO')).toBe('ATENDIDO_SIN_COMPRA');
    expect(estadoDeEtapa('VERIFICADO')).toBe('VERIFICADO');
    expect(['EN_COTIZACION', 'EN_COMPARATIVO'].every((e) => estadoDeEtapa(e as never) === 'VERIFICADO')).toBe(true);
    // Cotizado empieza con la adjudicación; la creación del código es interna y sigue en Cotizado hasta emitir la OC.
    expect(['ADJUDICADO', 'EN_CATALOGACION', 'EN_ORDEN_COMPRA'].every((e) => estadoDeEtapa(e as never) === 'COTIZADO')).toBe(true);
    expect(['OC_EMITIDA', 'OC_ENVIADA', 'ERROR_ENVIO', 'RECEPCION_PARCIAL'].every((e) => estadoDeEtapa(e as never) === 'ORDEN_COMPRA')).toBe(true);
    expect(estadoDeEtapa('CERRADO')).toBe('CERRADO');
  });

  it('Cerrado, Atendido sin compra, Rechazado o una marca de cancelación cierran la solicitud', () => {
    expect(estaCerrada('CERRADO', false)).toBe(true);
    expect(estaCerrada('ATENDIDO_SIN_COMPRA', false)).toBe(true);
    expect(estaCerrada('RECHAZADO', false)).toBe(true);
    expect(estaCerrada('DEVUELTO', false)).toBe(false);
    expect(estaCerrada('COTIZADO', true)).toBe(true);
    expect(estaCerrada('COTIZADO', false)).toBe(false);
  });

  it('una solicitud cancelada se muestra «Cancelada»', () => {
    expect(etiquetaEstado('COTIZADO', true)).toBe('Cancelada');
    expect(etiquetaEstado('ORDEN_COMPRA')).toBe('Orden de Compra');
  });
});

describe('migración de los 20 estados anteriores', () => {
  const anteriores: EstadoAnterior[] = [
    'BORRADOR', 'ENVIADO', 'EN_DESPACHO', 'ATENDIDO', 'PENDIENTE_APROBACION', 'APROBADO', 'RECHAZADO', 'EN_COTIZACION',
    'EN_COMPARATIVO', 'PENDIENTE_APROB_SOBRECOSTO', 'ADJUDICADO', 'EN_CATALOGACION',
    'EN_ORDEN_COMPRA', 'OC_EMITIDA', 'OC_ENVIADA', 'ERROR_ENVIO', 'RECEPCION_PARCIAL', 'CERRADO', 'CANCELADO'
  ];

  it('todo estado anterior tiene equivalente entre los nueve', () => {
    for (const a of anteriores) expect(ESTADOS_FLUJO).toContain(estadoFlujoDe(a));
  });

  it('agrupa por etapa del flujo', () => {
    expect(estadoFlujoDe('BORRADOR')).toBe('PENDIENTE');
    expect(estadoFlujoDe('PENDIENTE_APROBACION')).toBe('PENDIENTE');
    expect(estadoFlujoDe('APROBADO')).toBe('APROBADO');
    expect(estadoFlujoDe('EN_COMPARATIVO')).toBe('VERIFICADO');
    expect(estadoFlujoDe('PENDIENTE_APROB_SOBRECOSTO')).toBe('VERIFICADO');
    expect(estadoFlujoDe('EN_CATALOGACION')).toBe('COTIZADO');
    expect(estadoFlujoDe('OC_ENVIADA')).toBe('ORDEN_COMPRA');
    expect(estadoFlujoDe('CERRADO')).toBe('CERRADO');
  });

  it('rechazadas y canceladas pasan a marca de cancelación sobre el último estado', () => {
    expect(migrarEstado('RECHAZADO')).toMatchObject({ estado: 'PENDIENTE', cancelada: true });
    expect(migrarEstado('CANCELADO', 'EN_COMPARATIVO')).toMatchObject({ estado: 'VERIFICADO', etapa: 'EN_COMPARATIVO', cancelada: true });
  });
});
