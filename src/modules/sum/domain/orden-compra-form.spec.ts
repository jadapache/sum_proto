import { describe, expect, it } from 'vitest';
import { conLineaEditada, estadoEnvioOc, formularioOcVacio, textoSedesActivas, totalFormularioOc } from './orden-compra-form';

describe('orden-compra-form', () => {
  it('al elegir el producto de la última fila agrega otra en blanco', () => {
    const d = conLineaEditada(formularioOcVacio(), 0, { productoId: 7, cantidad: 2, valorUnitario: 100 });
    expect(d.lineas).toHaveLength(2);
    expect(d.lineas[1].productoId).toBeNull();
    expect(conLineaEditada(d, 1, { cantidad: 3 }).lineas).toHaveLength(2);
  });

  it('el total incluye el IVA y redondea', () => {
    const d = conLineaEditada(formularioOcVacio(), 0, { productoId: 7, cantidad: 2, valorUnitario: 100 });
    expect(totalFormularioOc(d)).toBe(238);
  });

  it('describe las sedes activas', () => {
    expect(textoSedesActivas(3, 3)).toBe('Activo en las 3 sedes');
    expect(textoSedesActivas(2, 3)).toBe('Activo en 2 de 3 sedes');
  });

  it('estado de envío: error, enviada, demo sin registro y enviando', () => {
    expect(estadoEnvioOc({ requerimientoId: 'r1' }, { estado: 'ERROR' })).toBe('Error de envío');
    expect(estadoEnvioOc({ requerimientoId: 'r1' }, { estado: 'ENVIADO' })).toBe('Enviada');
    expect(estadoEnvioOc({ requerimientoId: 'demo-1' }, undefined)).toBe('Enviada');
    expect(estadoEnvioOc({ requerimientoId: 'r1' }, undefined)).toBe('Enviando…');
  });
});
