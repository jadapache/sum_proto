import { describe, expect, it } from 'vitest';
import { ETAPAS } from '../models/enums';
import { ESTADOS_FLUJO, ESTADO_FLUJO_ETIQUETA, estaCerrada } from './flujo-compras';
import { EstadoAnterior, estadoDeEtapa, estadoFlujoDe, etiquetaEstado, migrarEstado } from './migracion-estados';

describe('flujo de compras: siete estados (D-014)', () => {
  it('define exactamente los siete estados, sin Devuelta ni Rechazada', () => {
    expect([...ESTADOS_FLUJO]).toEqual(['SOLICITADO', 'APROBADO', 'VERIFICADO', 'COTIZADO', 'PRODUCTO_CREADO', 'ORDEN_COMPRA', 'RECIBIDO']);
    expect(ESTADOS_FLUJO.map((e) => ESTADO_FLUJO_ETIQUETA[e])).toEqual([
      'Solicitado', 'Aprobado', 'Verificado', 'Cotizado', 'Producto Creado', 'Orden de Compra', 'Recibido'
    ]);
  });

  it('toda etapa interna pertenece a un estado', () => {
    for (const e of ETAPAS) expect(ESTADOS_FLUJO).toContain(estadoDeEtapa(e));
  });

  it('agrupa las etapas por estado', () => {
    expect(['BORRADOR', 'ENVIADO', 'PENDIENTE_APROBACION'].map((e) => estadoDeEtapa(e as never))).toEqual(['SOLICITADO', 'SOLICITADO', 'SOLICITADO']);
    expect(estadoDeEtapa('APROBADO')).toBe('APROBADO');
    expect(estadoDeEtapa('VERIFICADO')).toBe('VERIFICADO');
    expect(['EN_COTIZACION', 'EN_VALIDACION_TECNICA', 'EN_COMPARATIVO', 'PENDIENTE_APROB_SOBRECOSTO', 'ADJUDICADO'].every((e) => estadoDeEtapa(e as never) === 'COTIZADO')).toBe(true);
    expect(estadoDeEtapa('EN_CATALOGACION')).toBe('PRODUCTO_CREADO');
    expect(['EN_ORDEN_COMPRA', 'OC_EMITIDA', 'OC_ENVIADA', 'ERROR_ENVIO', 'RECEPCION_PARCIAL'].every((e) => estadoDeEtapa(e as never) === 'ORDEN_COMPRA')).toBe(true);
    expect(['ATENDIDO', 'CERRADO'].every((e) => estadoDeEtapa(e as never) === 'RECIBIDO')).toBe(true);
  });

  it('Recibido o una marca de cancelación cierran la solicitud', () => {
    expect(estaCerrada('RECIBIDO', false)).toBe(true);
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
    'EN_VALIDACION_TECNICA', 'EN_COMPARATIVO', 'PENDIENTE_APROB_SOBRECOSTO', 'ADJUDICADO', 'EN_CATALOGACION',
    'EN_ORDEN_COMPRA', 'OC_EMITIDA', 'OC_ENVIADA', 'ERROR_ENVIO', 'RECEPCION_PARCIAL', 'CERRADO', 'CANCELADO'
  ];

  it('todo estado anterior tiene equivalente entre los siete', () => {
    for (const a of anteriores) expect(ESTADOS_FLUJO).toContain(estadoFlujoDe(a));
  });

  it('agrupa por etapa del flujo', () => {
    expect(estadoFlujoDe('BORRADOR')).toBe('SOLICITADO');
    expect(estadoFlujoDe('PENDIENTE_APROBACION')).toBe('SOLICITADO');
    expect(estadoFlujoDe('APROBADO')).toBe('APROBADO');
    expect(estadoFlujoDe('EN_COMPARATIVO')).toBe('COTIZADO');
    expect(estadoFlujoDe('EN_CATALOGACION')).toBe('PRODUCTO_CREADO');
    expect(estadoFlujoDe('OC_ENVIADA')).toBe('ORDEN_COMPRA');
    expect(estadoFlujoDe('CERRADO')).toBe('RECIBIDO');
  });

  it('rechazadas y canceladas pasan a marca de cancelación sobre el último estado', () => {
    expect(migrarEstado('RECHAZADO')).toMatchObject({ estado: 'SOLICITADO', cancelada: true });
    expect(migrarEstado('CANCELADO', 'EN_COMPARATIVO')).toMatchObject({ estado: 'COTIZADO', etapa: 'EN_COMPARATIVO', cancelada: true });
  });
});
