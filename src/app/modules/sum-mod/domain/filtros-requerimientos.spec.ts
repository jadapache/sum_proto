import { describe, expect, it } from 'vitest';
import { FILTROS_REQ_VACIOS, aplicarFiltrosRequerimientos, filtrosActivos } from './filtros-requerimientos';
import { Requerimiento } from '../models/requerimiento.model';

const AHORA = Date.parse('2026-12-07T12:00:00Z');
const dia = (n: number) => new Date(AHORA - n * 86_400_000).toISOString();
const r = (numero: string, extra: Partial<Requerimiento> = {}) =>
  ({ numero, estado: 'PENDIENTE', cancelacion: null, ubicacionId: 1, tipoProducto: 'INSUMO', fechaRegistro: dia(1), ...extra }) as unknown as Requerimiento;
const filtrar = (lista: Requerimiento[], f: Partial<typeof FILTROS_REQ_VACIOS>, requiere = () => true) =>
  aplicarFiltrosRequerimientos(lista, { ...FILTROS_REQ_VACIOS, ...f }, AHORA, (x) => (x as never as { texto?: string }).texto ?? '', requiere);

describe('filtros de Requerimientos › Consultar (WI-032)', () => {
  it('por defecto muestra los últimos 30 días', () => {
    const l = [r('1', { fechaRegistro: dia(5) }), r('2', { fechaRegistro: dia(45) })];
    expect(filtrar(l, {}).map((x) => x.numero)).toEqual(['1']);
    expect(filtrar(l, { periodo: '90' }).map((x) => x.numero)).toEqual(['1', '2']);
    expect(filtrar(l, { periodo: '7' }).map((x) => x.numero)).toEqual(['1']);
    expect(filtrar(l, { periodo: '' }).map((x) => x.numero)).toEqual(['1', '2']);
  });

  it('busca por número o por texto de un insumo', () => {
    const l = [r('12'), { ...r('7'), texto: 'Catéter venoso' } as never as Requerimiento];
    expect(filtrar(l, { q: '12' }).map((x) => x.numero)).toEqual(['12']);
    expect(filtrar(l, { q: 'catéter' }).map((x) => x.numero)).toEqual(['7']);
  });

  it('filtra por estado, tipo de producto y servicio', () => {
    const l = [r('1'), r('2', { estado: 'APROBADO' as never }), r('3', { tipoProducto: 'MEDICAMENTO' as never }), r('4', { ubicacionId: 3 })];
    expect(filtrar(l, { estado: 'APROBADO' }).map((x) => x.numero)).toEqual(['2']);
    expect(filtrar(l, { tipo: 'MEDICAMENTO' }).map((x) => x.numero)).toEqual(['3']);
    expect(filtrar(l, { servicioId: 3 }).map((x) => x.numero)).toEqual(['4']);
  });

  it('«Cancelada» muestra solo las canceladas y un estado excluye las canceladas', () => {
    const l = [r('1'), r('2', { cancelacion: { motivo: 'x' } as never })];
    expect(filtrar(l, { estado: 'CANCELADA' }).map((x) => x.numero)).toEqual(['2']);
    expect(filtrar(l, { estado: 'PENDIENTE' }).map((x) => x.numero)).toEqual(['1']);
  });

  it('«Requieren mi acción» usa la regla del rol', () => {
    const l = [r('1'), r('2')];
    expect(filtrar(l, { requierenAccion: true }, () => false)).toEqual([]);
    expect(filtrar(l, { requierenAccion: true }, () => true)).toHaveLength(2);
  });

  it('cuenta como activos solo los filtros distintos del valor por defecto', () => {
    expect(filtrosActivos(FILTROS_REQ_VACIOS)).toBe(0);
    expect(filtrosActivos({ ...FILTROS_REQ_VACIOS, q: 'x', periodo: '7', servicioId: 2 })).toBe(3);
  });
});
