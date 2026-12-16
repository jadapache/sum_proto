import { describe, expect, it } from 'vitest';
import { aCsv, escaparCelda } from './csv-export';

describe('csv-export', () => {
  it('escapa comas, comillas y saltos de línea', () => {
    expect(escaparCelda('a,b')).toBe('"a,b"');
    expect(escaparCelda('dice "hola"')).toBe('"dice ""hola"""');
    expect(escaparCelda('l1\nl2')).toBe('"l1\nl2"');
    expect(escaparCelda('simple')).toBe('simple');
  });

  it('trata nulos, números y booleanos', () => {
    expect(escaparCelda(null)).toBe('');
    expect(escaparCelda(undefined)).toBe('');
    expect(escaparCelda(0)).toBe('0');
    expect(escaparCelda(-5)).toBe('-5');
    expect(escaparCelda(true)).toBe('true');
  });

  it('neutraliza fórmulas en celdas de texto', () => {
    expect(escaparCelda('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escaparCelda('+1')).toBe("'+1");
    expect(escaparCelda('@usuario')).toBe("'@usuario");
    expect(escaparCelda('-x')).toBe("'-x");
  });

  it('arma encabezado y filas con CRLF en el orden de las columnas', () => {
    const csv = aCsv(
      [{ clave: 'a', titulo: 'Insumo' }, { clave: 'b', titulo: 'Cantidad' }],
      [{ a: 'Guantes, M', b: 4 }, { b: 2, a: 'Jeringa' }]
    );
    expect(csv).toBe('Insumo,Cantidad\r\n"Guantes, M",4\r\nJeringa,2');
  });

  it('sin filas devuelve solo el encabezado', () => {
    expect(aCsv([{ clave: 'a', titulo: 'A' }], [])).toBe('A');
  });
});
