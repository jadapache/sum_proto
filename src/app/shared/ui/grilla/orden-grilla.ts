export type Direccion = 'asc' | 'desc';
/** `null` = orden por defecto de la pantalla. */
export type OrdenGrilla = { clave: string; dir: Direccion } | null;

/** Clic en un encabezado: ascendente → descendente → orden por defecto; otra columna vuelve a empezar. */
export function siguienteOrden(actual: OrdenGrilla, clave: string): OrdenGrilla {
  if (!actual || actual.clave !== clave) return { clave, dir: 'asc' };
  return actual.dir === 'asc' ? { clave, dir: 'desc' } : null;
}

/** Flecha del encabezado: ↑ ascendente (o columna del orden por defecto), ↓ descendente, ↕ sin orden en esa columna. */
export function flechaOrden(orden: OrdenGrilla, clave: string, porDefecto: string | null = null): '↑' | '↓' | '↕' {
  if (!orden) return clave === porDefecto ? '↑' : '↕';
  if (orden.clave !== clave) return '↕';
  return orden.dir === 'asc' ? '↑' : '↓';
}

export function ordenarFilas<T>(
  filas: readonly T[], orden: OrdenGrilla, valor: (fila: T, clave: string) => string | number, porDefecto: (a: T, b: T) => number
): T[] {
  const copia = [...filas];
  if (!orden) return copia.sort(porDefecto);
  const signo = orden.dir === 'asc' ? 1 : -1;
  return copia.sort((a, b) => {
    const x = valor(a, orden.clave), y = valor(b, orden.clave);
    const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true });
    return c * signo || porDefecto(a, b);
  });
}
