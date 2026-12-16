import { describe, expect, it } from 'vitest';
import { FILTROS_OC_VACIOS, FilaFiltrableOc, filtrarOrdenes, hayFiltrosOrdenes } from './filtros-ordenes';

const fila = (o: Partial<FilaFiltrableOc>): FilaFiltrableOc => ({
  numero: '1', solicitud: 'Sin solicitud', insumo: 'Guantes de nitrilo', proveedor: 'Distribuciones Clínicas del Valle', proveedorId: 2,
  sede: 'HIC', origen: 'INDEPENDIENTE', ...o
});

describe('filtrarOrdenes', () => {
  const filas = [fila({ numero: '12' }), fila({ numero: '120', solicitud: '12', origen: 'SOLICITUD', sede: 'ICV', proveedorId: 5 }), fila({ numero: '13', insumo: 'Jeringa' })];

  it('el número de OC se compara exacto (12 no trae la 120)', () => {
    expect(filtrarOrdenes(filas, { ...FILTROS_OC_VACIOS, numero: '12' }).map((x) => x.numero)).toEqual(['12']);
    expect(filtrarOrdenes(filas, { ...FILTROS_OC_VACIOS, numero: 'OC 13' }).map((x) => x.numero)).toEqual(['13']);
  });

  it('el texto libre ignora mayúsculas y tildes y mira solicitud, insumo y proveedor', () => {
    expect(filtrarOrdenes(filas, { ...FILTROS_OC_VACIOS, q: 'clinicas' })).toHaveLength(3);
    expect(filtrarOrdenes(filas, { ...FILTROS_OC_VACIOS, q: 'JERINGA' }).map((x) => x.numero)).toEqual(['13']);
  });

  it('combina proveedor, sede y origen', () => {
    expect(filtrarOrdenes(filas, { ...FILTROS_OC_VACIOS, proveedorId: 5 }).map((x) => x.numero)).toEqual(['120']);
    expect(filtrarOrdenes(filas, { ...FILTROS_OC_VACIOS, sede: 'HIC', origen: 'INDEPENDIENTE' })).toHaveLength(2);
    expect(hayFiltrosOrdenes(FILTROS_OC_VACIOS)).toBe(false);
    expect(hayFiltrosOrdenes({ ...FILTROS_OC_VACIOS, sede: 'HIC' })).toBe(true);
  });
});
