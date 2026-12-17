/**
 * Acceso seguro a localStorage (SSR / modo privado / cuota). Prototipo solo navegador (D-002).
 * Si no hay almacenamiento disponible, usa memoria del proceso.
 */
const memoria = new Map<string, string>();

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function leerJson<T>(clave: string, porDefecto: T): T {
  try {
    const raw = storage()?.getItem(clave) ?? memoria.get(clave) ?? null;
    return raw === null ? porDefecto : (JSON.parse(raw) as T);
  } catch {
    return porDefecto;
  }
}

export function escribirJson(clave: string, valor: unknown): void {
  const raw = JSON.stringify(valor);
  try {
    const s = storage();
    if (s) {
      s.setItem(clave, raw);
      return;
    }
  } catch {
    /* cuota/privado: cae a memoria */
  }
  memoria.set(clave, raw);
}

export function borrarClave(clave: string): void {
  memoria.delete(clave);
  try {
    storage()?.removeItem(clave);
  } catch {
    /* ignorar */
  }
}
