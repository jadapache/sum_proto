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

/**
 * Genera un UUID v4 compatible con contextos HTTP no seguros donde crypto.randomUUID no existe.
 */
export function generarUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
