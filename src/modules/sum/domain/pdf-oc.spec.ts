import { describe, expect, it } from 'vitest';
import { DatosPdfOc, dinero, fechaOc, generarPdfOc } from './pdf-oc';

const datos = (n: number): DatosPdfOc => ({
  ocNumero: '24660', fecha: '2026-12-04T10:00:00Z',
  proveedor: { nombre: 'IMBICOL S.A.S', nit: '900877441', direccion: 'CR 79 A 11 A 40', telefono: '311456662', correo: 'cpineda151@hotmail.com' },
  comprador: { nombre: 'Maribel Barbosa', telefono: '097 - 6796470', fax: '(7) 6498606' },
  despacharA: 'FCV- Centro Suministros Hospitalarios CSH', terminosPago: 'Crédito 30 días', ivaPct: 19,
  lineas: Array.from({ length: n }, (_, i) => ({ codigo: String(19605 + i), descripcion: 'Electrodo Desechable Quick- Combo Adulto REF: F7952', cantidad: 150, presentacion: 'Unidad', valorUnitario: 135800 }))
});
const texto = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');

describe('PDF «Orden de compra»', () => {
  it('trae título, número, partes, tabla con valores y totales', () => {
    const t = texto(generarPdfOc(datos(1), null));
    expect(t.startsWith('%PDF-1.4')).toBe(true);
    for (const s of ['ORDEN COMPRA DISPOSITIVOS MEDICOS', 'N\xB0. 24660', '04-dic-26', 'Facturar a:', 'Comprador:', 'Proveedor:', 'Despachar a:', 'INCOTERMS:',
      '19605', '150.0', '$135.800,00', '$25.802,00', '$20.370.000,00', 'SUBTOTAL:', '$24.240.300,00', 'TOTAL:', 'FAVOR ENVIAR FACTURA ORIGINAL']) expect(t).toContain(s);
  });

  it('la ubicación de entrega queda en la nota', () => {
    const t = texto(generarPdfOc({ ...datos(1), ubicacion: 'Urgencias' }, null));
    expect(t).toContain('UBICACI');
    expect(t).toContain('URGENCIAS');
  });

  it('con muchos insumos sigue siendo una sola página', () => {
    expect(texto(generarPdfOc(datos(40), null)).match(/\/Type \/Page /g)).toHaveLength(1);
  });

  it('formatea fecha y dinero como el documento del cliente', () => {
    expect(fechaOc('2026-01-09T20:05:00Z')).toBe('09-ene-26');
    expect(dinero(28881300)).toBe('$28.881.300,00');
    expect(dinero(0)).toBe('$0,00');
  });
});
