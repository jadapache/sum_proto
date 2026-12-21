import { describe, expect, it } from 'vitest';
import { LineaLiquidacion } from './liquidacion';
import { consolidarPrenomina, firmaPrenomina, inactividadesDelPeriodo } from './prenomina';

const linea = (p: Partial<LineaLiquidacion> & { medidaId: string; cedula: string }, turno = 1, netoAntes = 2_000_000): LineaLiquidacion => ({
  cuota: 100_000, descuento: 100_000, pendiente: 0, saldoProyectado: null, motivo: null, alertas: [],
  traza: { baseEmbargable: 0, devengado: 0, diasLaborados: 30, smmlv: 0, prelacion: 1, turno, netoAntes, netoMinimo: 0, capacidad: 0, saldoAntes: null },
  ...p,
} as LineaLiquidacion);

describe('prenómina', () => {
  it('suma por colaborador y calcula el neto después de la última medida', () => {
    const f = consolidarPrenomina([linea({ medidaId: 'A', cedula: '1' }, 1, 2_000_000), linea({ medidaId: 'B', cedula: '1', descuento: 50_000 }, 2, 1_900_000)], () => 'X');
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ medidas: 2, descuento: 150_000, cuota: 200_000, netoFinal: 1_850_000, estado: 'LISTA' });
  });

  it('marca Revisar por pendiente, motivo o alerta, y Bloqueada si falta la revisión de calidad', () => {
    const f = consolidarPrenomina([
      linea({ medidaId: 'A', cedula: '1', pendiente: 10 }),
      linea({ medidaId: 'B', cedula: '2', descuento: 0, motivo: 'MINIMO_VITAL' }),
      linea({ medidaId: 'C', cedula: '3', alertas: ['Revisar'] }),
      linea({ medidaId: 'D', cedula: '4', descuento: 0, motivo: 'SIN_REVISION' }),
    ], (c) => c);
    expect(Object.fromEntries(f.map((x) => [x.cedula, x.estado]))).toEqual({ 1: 'REVISAR', 2: 'REVISAR', 3: 'REVISAR', 4: 'BLOQUEADA' });
  });

  it('la huella cambia cuando cambia un descuento y no depende del orden', () => {
    const a = linea({ medidaId: 'A', cedula: '1' });
    const b = linea({ medidaId: 'B', cedula: '2' });
    expect(firmaPrenomina([a, b])).toBe(firmaPrenomina([b, a]));
    expect(firmaPrenomina([a, b])).not.toBe(firmaPrenomina([{ ...a, descuento: 1 }, b]));
  });

  it('el informe de inactividades trae solo las de 30 días', () => {
    const l = [linea({ medidaId: 'A', cedula: '1', motivo: 'INACTIVIDAD_30_DIAS' }), linea({ medidaId: 'B', cedula: '2' })];
    expect(inactividadesDelPeriodo(l).map((x) => x.medidaId)).toEqual(['A']);
  });
});
