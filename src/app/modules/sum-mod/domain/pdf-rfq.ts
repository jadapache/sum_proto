import { LOGO_FCV, LogoFcv, bytesDeLogo } from './logo-fcv';
import { LienzoPdf, ajustarLineas, anchoTexto } from './pdf-lienzo';

export interface DatosPdfRfq {
  /** Número de la solicitud de cotización (el del requerimiento). */
  numero: string;
  /** Fecha de envío (ISO). */
  fecha: string;
  proveedor: { nombre: string; nit: string; direccion: string; telefono: string; correo: string };
  comprador: { nombre: string; telefono: string; fax: string };
  items: { codigo: string; descripcion: string; cantidad: number }[];
  nota?: string;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** 2026-12-04T15:30:00Z → 04-dic-26 10:30 a. m. (hora de Colombia, UTC-5) */
export function fechaRfq(iso: string): string {
  const d = new Date(new Date(iso).getTime() - 5 * 3_600_000);
  const h = d.getUTCHours();
  const hora = `${String(h % 12 || 12).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
  return `${String(d.getUTCDate()).padStart(2, '0')}-${MESES[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(2)} ${hora}`;
}

const ANCHO = 560;
const TAM = 8.5;
const LINEA = 11;
const EMPRESA = ['FCV - Comercializadora', 'NIT. 8902125680', 'Km 7 Via Piedecuesta-Floridablanca Valle Menzuly', 'Fax (97) 6498606, AA 1143, Floridablanca - Santander -', 'Colombia - Sur America'];
const NOTA = 'DESCRIPCIÓN ADICIONAL QUE ESTE EN EL REQUERIMIENTO DEL SERVICIO';

/**
 * PDF «Cotización de insumos» que se envía a cada proveedor invitado (formato de Comercializadora FCV): encabezado con
 * logo y datos de la empresa, número y fecha, cuadros de proveedor y comprador, y la tabla de insumos (código,
 * descripción y cantidad) sin precios. Una página A4; la tabla crece según las descripciones.
 */
export function generarPdfRfq(d: DatosPdfRfq, logo: LogoFcv | null = LOGO_FCV): Uint8Array {
  const l = new LienzoPdf();
  const W_COD = 58, W_CANT = 56, W_DESC = ANCHO - W_COD - W_CANT;
  const filas = d.items.map((i) => ({ ...i, lineas: ajustarLineas(i.descripcion, W_DESC - 10, TAM) }));
  const altoFila = (n: number) => Math.max(24, n * LINEA + 10);
  const yTabla = 292;
  const altoTabla = 22 + filas.reduce((a, f) => a + altoFila(f.lineas.length), 0);
  const yPie = yTabla + altoTabla + 40;
  l.ajustar(ANCHO, yPie + 80);

  // Encabezado: logo + datos de la empresa
  if (logo) l.imagenJpeg({ bytes: bytesDeLogo(logo), ancho: logo.ancho, alto: logo.alto }, 0, 0, 110, 80);
  EMPRESA.forEach((t, i) => l.texto(122, 14 + i * 12, t, i === 0 ? 9 : 8, i === 0));
  // Cuadro de título
  l.marco(330, 0, 230, 70, 1.2);
  l.linea(330, 38, 560, 38, 1.2);
  const centrado = (t: string, y: number, tam: number) => l.texto(330 + (230 - anchoTexto(t, tam, true)) / 2, y, t, tam, true);
  centrado('COTIZACIÓN DE INSUMOS', 26, 14);
  centrado(`N°. ${d.numero}`, 58, 13);
  l.texto(330, 106, 'Fecha:', 10, true);
  l.texto(375, 106, fechaRfq(d.fecha), 10);

  // Cuadros de proveedor y comprador
  l.marco(0, 130, 292, 132, 1);
  const campo = (x: number, y: number, etiqueta: string, valor: string, ancho: number) => {
    l.texto(x, y, etiqueta, TAM, true);
    ajustarLineas(valor, ancho, TAM).forEach((t, i) => l.texto(x + 66, y + i * LINEA, t, TAM));
  };
  campo(5, 144, 'Proveedor:', `${d.proveedor.nombre} - Nit ${d.proveedor.nit}`, 212);
  campo(5, 190, 'Dirección:', d.proveedor.direccion, 212);
  campo(5, 224, 'Teléfono:', d.proveedor.telefono, 212);
  campo(5, 238, 'Fax:', '', 212);
  campo(5, 252, 'E-mail:', d.proveedor.correo, 212);
  l.marco(300, 130, 260, 80, 1);
  campo(305, 144, 'Comprador:', d.comprador.nombre, 184);
  campo(305, 156, 'Teléfono:', d.comprador.telefono, 184);
  campo(305, 196, 'Fax:', d.comprador.fax, 184);

  // Tabla de insumos
  let y = yTabla;
  l.rellenar(0, y, ANCHO, 22, 0.92);
  l.marco(0, y, ANCHO, altoTabla, 1);
  const xDesc = W_COD, xCant = W_COD + W_DESC;
  l.linea(xDesc, y, xDesc, y + altoTabla, 0.6);
  l.linea(xCant, y, xCant, y + altoTabla, 0.6);
  l.linea(0, y + 22, ANCHO, y + 22, 0.8);
  const cab = (t: string, x: number, w: number) => l.texto(x + (w - anchoTexto(t, 9, true)) / 2, y + 15, t, 9, true);
  cab('Código', 0, W_COD); cab('Descripción', xDesc, W_DESC); cab('Cantidad', xCant, W_CANT);
  y += 22;
  for (const f of filas) {
    const h = altoFila(f.lineas.length);
    const cod = f.codigo;
    l.texto((W_COD - anchoTexto(cod, TAM)) / 2, y + h / 2 + 3, cod, TAM);
    const y0 = y + (h - f.lineas.length * LINEA) / 2 + LINEA - 2;
    f.lineas.forEach((t, i) => l.texto(xDesc + 5, y0 + i * LINEA, t, TAM));
    const c = f.cantidad.toFixed(1);
    l.texto(xCant + (W_CANT - anchoTexto(c, TAM)) / 2, y + h / 2 + 3, c, TAM);
    y += h;
    l.linea(0, y, ANCHO, y, 0.3);
  }

  // Pie
  l.texto(0, yPie, 'FCV', 9);
  l.texto(0, yPie + 12, 'FAVOR ENVIAR COTIZACIÓN', 9);
  ajustarLineas(`NOTA: ${d.nota || NOTA}`, ANCHO, 9).forEach((t, i) => l.texto(0, yPie + 34 + i * 12, t, 9));
  return l.bytes();
}
