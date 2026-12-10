import { describe, expect, it } from 'vitest';
import { DatosPdfRfq, fechaRfq, generarPdfRfq } from './pdf-rfq';

const datos = (n: number): DatosPdfRfq => ({
  numero: '24', fecha: '2026-12-04T10:00:00Z',
  proveedor: { nombre: 'Carolina Cañon Pineda', nit: '900877441', direccion: 'CR 79 A 11 A 40', telefono: '311456662', correo: 'cpineda151@hotmail.com' },
  comprador: { nombre: 'Maribel Barbosa', telefono: '097 - 6796470', fax: '(7) 6498606' },
  items: Array.from({ length: n }, (_, i) => ({ codigo: String(19605 + i), descripcion: 'Electrodo Desechable Quick- Combo Adulto REF: F7952', cantidad: 150 }))
});
const texto = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');

describe('PDF «Cotización de insumos»', () => {
  it('es un PDF con el título, el número, el proveedor y los insumos, sin precios', () => {
    const t = texto(generarPdfRfq(datos(2), null));
    expect(t.startsWith('%PDF-1.4')).toBe(true);
    for (const s of ['COTIZACI', 'N\xB0. 24', '04-dic-26 05:00 a. m.', 'Proveedor:', 'Comprador:', '19605', '19606', '150.0', 'FAVOR ENVIAR']) expect(t).toContain(s);
    expect(t).not.toMatch(/Valor unitario|Precio/i);
  });

  it('con muchos insumos sigue siendo una sola página', () => {
    const t = texto(generarPdfRfq(datos(40), null));
    expect(t.match(/\/Type \/Page /g)).toHaveLength(1);
  });

  it('formatea fecha y hora (Colombia) como dd-mmm-aa hh:mm', () => expect(fechaRfq('2026-01-09T20:05:00Z')).toBe('09-ene-26 03:05 p. m.'));
});
