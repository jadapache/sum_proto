/**
 * Logo institucional del encabezado del formato R-DCS 101-01 (JPEG reducido, en base64).
 * Mientras sea `null`, el recuadro del logo queda vacío.
 */
export interface LogoFcv {
  base64: string;
  ancho: number;
  alto: number;
}

export const LOGO_FCV: LogoFcv | null = null;

export function bytesDeLogo(logo: LogoFcv): Uint8Array {
  const bin = atob(logo.base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
