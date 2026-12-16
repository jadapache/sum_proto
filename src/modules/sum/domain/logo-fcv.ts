/** Logo de los encabezados de los PDF (imagen JPEG que el PDF incrusta tal cual). */
export interface LogoFcv {
  base64: string;
  ancho: number;
  alto: number;
}

/**
 * Logos en `public/formatos`: `requerimiento` es el del formato R-DCS 101-01 (`logo-fcv.png` de
 * `knowledge/sources/evidence/formatos`, recortado) y `proveedor` el de los formatos que se envían al proveedor
 * (cotización y orden de compra; `logo-fcv-imp.png`, sobre fondo blanco).
 */
const LOGOS = {
  requerimiento: { archivo: 'formatos/logo-fcv.jpg', ancho: 360, alto: 261 },
  proveedor: { archivo: 'formatos/logo-fcv-imp.jpg', ancho: 256, alto: 220 }
} as const;

const cache = new Map<keyof typeof LOGOS, Promise<LogoFcv | null>>();

/** Descarga el logo una sola vez; si no se puede (p. ej. sin servidor), el PDF se genera sin logo. */
export function cargarLogo(tipo: keyof typeof LOGOS): Promise<LogoFcv | null> {
  let p = cache.get(tipo);
  if (!p) {
    const { archivo, ancho, alto } = LOGOS[tipo];
    p = (async () => {
      try {
        const r = await fetch(archivo);
        if (!r.ok) return null;
        let bin = '';
        for (const x of new Uint8Array(await r.arrayBuffer())) bin += String.fromCharCode(x);
        return { base64: btoa(bin), ancho, alto };
      } catch { return null; }
    })();
    cache.set(tipo, p);
  }
  return p;
}

export function bytesDeLogo(logo: LogoFcv): Uint8Array {
  const bin = atob(logo.base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
