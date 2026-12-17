export interface ColumnaCsv {
  clave: string;
  titulo: string;
}

export type CeldaCsv = string | number | boolean | null | undefined;

/**
 * Escapa una celda CSV (RFC 4180): comillas dobles, comas, saltos de línea. Las celdas de texto que empiezan
 * por `=`, `+`, `-` o `@` se prefijan con `'` para evitar la inyección de fórmulas al abrir en una hoja de cálculo.
 */
export function escaparCelda(valor: CeldaCsv): string {
  if (valor === null || valor === undefined) return '';
  let s = String(valor);
  if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Arma el contenido CSV (encabezado + filas) con saltos de línea CRLF. */
export function aCsv(columnas: ColumnaCsv[], filas: Record<string, CeldaCsv>[]): string {
  const encabezado = columnas.map((c) => escaparCelda(c.titulo)).join(',');
  const cuerpo = filas.map((f) => columnas.map((c) => escaparCelda(f[c.clave])).join(','));
  return [encabezado, ...cuerpo].join('\r\n');
}

/** Descarga un CSV en el navegador (con BOM UTF-8 para que Excel respete las tildes). */
export function descargarCsv(nombre: string, contenido: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob(['﻿', contenido], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre.endsWith('.csv') ? nombre : `${nombre}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
