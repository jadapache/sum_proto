const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Búsqueda inteligente de las bandejas: sin importar tildes ni mayúsculas, cada palabra escrita debe aparecer en alguno
 * de los campos (colaborador, cédula, medida, pagaré, entidad…), en cualquier orden. Texto vacío = todo coincide.
 */
export function coincideBusqueda(texto: string, campos: readonly (string | number | null | undefined)[]): boolean {
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return true;
  const pajar = normalizar(campos.filter((c) => c !== null && c !== undefined).join(' '));
  return palabras.every((p) => pajar.includes(p));
}
