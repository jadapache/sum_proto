import { LogoFcv, bytesDeLogo } from './logo-fcv';
import { LienzoPdf, ajustarLineas, anchoTexto } from './pdf-lienzo';

export interface LineaPdfOc {
  codigo: string;
  descripcion: string;
  cantidad: number;
  presentacion: string;
  valorUnitario: number;
}

export interface DatosPdfOc {
  ocNumero: string;
  /** Fecha de emisión (ISO). */
  fecha: string;
  proveedor: { nombre: string; nit: string; direccion: string; telefono: string; correo: string };
  comprador: { nombre: string; telefono: string; fax: string };
  /** Sede a la que se despacha. */
  despacharA: string;
  terminosPago: string;
  lineas: LineaPdfOc[];
  ivaPct: number;
  nota?: string;
  /** Ubicación de entrega elegida al generar la OC; se agrega a la nota. */
  ubicacion?: string;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** 2026-12-04T15:30:00Z → 04-dic-26 (hora de Colombia, UTC-5) */
export function fechaOc(iso: string): string {
  const d = new Date(new Date(iso).getTime() - 5 * 3_600_000);
  return `${String(d.getUTCDate()).padStart(2, '0')}-${MESES[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(2)}`;
}

/** 135800 → $135.800,00 (formato del documento del cliente). */
export function dinero(n: number): string {
  const [ent, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}$${ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${dec}`;
}

const ANCHO = 560;
const TAM = 8;
const LINEA = 10.5;
const EMPRESA = ['FCV - Comercializadora', 'NIT. 8902125680', 'Km 7 Via Piedecuesta-Floridablanca Valle Menzuly', 'Fax (97) 6498606, AA 1143, Floridablanca - Santander -', 'Colombia - Sur America'];
const NOTA = 'ENTREGAR LOS INSUMOS CON FECHA DE VENCIMIENTO MAYOR A 2 AÑOS Y QUE ESTOS CORRESPONDAN UN MISMO LOTE';
const COLS = [50, 168, 48, 62, 52, 66, 56, 58]; // código, descripción, cantidad, presentación, fecha entrega, valor unidad, iva, subtotal

/**
 * PDF «Orden compra dispositivos médicos» que se envía al proveedor (formato de Comercializadora FCV): logo y datos de la
 * empresa, número y fecha, cuadros de facturación, comprador, proveedor y despacho, tabla de insumos con valores, totales y
 * observaciones. Una página A4; la tabla crece según las descripciones. Documento de prototipo, sin valor legal.
 */
export function generarPdfOc(d: DatosPdfOc, logo: LogoFcv | null = null): Uint8Array {
  const l = new LienzoPdf();
  const filas = d.lineas.map((x) => {
    const subtotal = x.valorUnitario * x.cantidad;
    return { ...x, iva: x.valorUnitario * d.ivaPct / 100, subtotal, desc: ajustarLineas(x.descripcion, COLS[1] - 8, TAM) };
  });
  const subtotal = filas.reduce((a, f) => a + f.subtotal, 0);
  const impuestos = subtotal * d.ivaPct / 100;
  const altoFila = (n: number) => Math.max(22, n * LINEA + 8);
  const yTabla = 292;
  const altoTabla = 22 + filas.reduce((a, f) => a + altoFila(f.desc.length), 0) + 18;
  const yTotales = yTabla + altoTabla + 26;
  const notaLineas = ajustarLineas(`NOTA: ${d.nota || NOTA}${d.ubicacion ? `. UBICACIÓN DE ENTREGA: ${d.ubicacion.toUpperCase()}` : ''}`, ANCHO, 8.5);
  const yPie = yTotales + 100;
  l.ajustar(ANCHO, yPie + 44 + notaLineas.length * 11);

  // Encabezado: logo + datos de la empresa
  if (logo) l.imagenJpeg({ bytes: bytesDeLogo(logo), ancho: logo.ancho, alto: logo.alto }, 0, 0, 93, 80);
  EMPRESA.forEach((t, i) => l.texto(104, 16 + i * 11, t, 8, i === 0));
  l.marco(330, 0, 230, 70, 1.2);
  l.linea(330, 38, 560, 38, 1.2);
  const centrado = (t: string, y: number, tam: number) => l.texto(330 + (230 - anchoTexto(t, tam, true)) / 2, y, t, tam, true);
  centrado('ORDEN COMPRA DISPOSITIVOS MEDICOS', 25, 8.5);
  centrado(`N°. ${d.ocNumero}`, 58, 9);
  l.texto(330, 106, 'Fecha:', 10, true);
  l.texto(375, 106, fechaOc(d.fecha), 10);

  const campo = (x: number, y: number, etiqueta: string, valor: string, ancho: number, desfase = 66) => {
    l.texto(x, y, etiqueta, TAM, true);
    ajustarLineas(valor, ancho, TAM).forEach((t, i) => l.texto(x + desfase, y + i * LINEA, t, TAM));
  };
  // Facturar a / Comprador
  l.marco(0, 126, 290, 56, 1);
  l.texto(5, 140, 'Facturar a:', TAM, true);
  ajustarLineas('FUNDACION CARDIOVASCULAR DE COLOMBIA - Nit 890212568', 205, TAM).forEach((t, i) => l.texto(62, 140 + i * LINEA, t, TAM));
  l.marco(300, 126, 260, 56, 1);
  campo(305, 138, 'Comprador:', d.comprador.nombre, 185);
  campo(305, 149, 'Teléfono:', d.comprador.telefono, 185);
  campo(305, 175, 'Fax:', d.comprador.fax, 185);

  // Proveedor / Despachar a
  l.marco(0, 200, 290, 82, 1);
  campo(5, 213, 'Proveedor:', `${d.proveedor.nombre} - Nit ${d.proveedor.nit}`, 205);
  campo(5, 236, 'Dirección:', d.proveedor.direccion, 205);
  campo(5, 258, 'Teléfono:', d.proveedor.telefono, 205);
  campo(5, 268, 'Fax:', '', 205);
  campo(5, 278, 'E-mail:', d.proveedor.correo, 205);
  l.marco(300, 200, 260, 82, 1);
  campo(305, 213, 'Despachar a:', d.despacharA, 170, 62);
  campo(305, 236, 'INCOTERMS:', 'N/A - No Aplica', 170, 62);
  campo(305, 246, 'Términos Pago:', d.terminosPago, 160, 68);
  campo(305, 256, 'Moneda:', 'Pesos Colombianos', 170, 62);
  campo(305, 270, 'Punto Envío:', '', 170, 62);

  // Tabla de insumos
  let y = yTabla;
  l.rellenar(0, y, ANCHO, 22, 0.92);
  l.marco(0, y, ANCHO, altoTabla, 1);
  const xs = COLS.reduce<number[]>((a, w) => [...a, a[a.length - 1] + w], [0]);
  xs.slice(1, -1).forEach((x) => l.linea(x, y, x, y + altoTabla, 0.6));
  l.linea(0, y + 22, ANCHO, y + 22, 0.8);
  const centro = (t: string, i: number, yy: number, tam: number, negrita = false) => l.texto(xs[i] + (COLS[i] - anchoTexto(t, tam, negrita)) / 2, yy, t, tam, negrita);
  const derecha = (t: string, i: number, yy: number) => l.texto(xs[i + 1] - 4 - anchoTexto(t, TAM), yy, t, TAM);
  ['Código', 'Descripción', 'Cantidad', 'Presentación'].forEach((t, i) => centro(t, i, y + 15, 8.5, true));
  centro('Fecha', 4, y + 10, 8.5, true); centro('Entrega', 4, y + 19, 8.5, true);
  ['Valor Unidad', 'Iva', 'SubTotal'].forEach((t, i) => centro(t, i + 5, y + 15, 8.5, true));
  y += 22;
  for (const f of filas) {
    const h = altoFila(f.desc.length);
    const medio = y + h / 2 + 3;
    centro(f.codigo, 0, medio, TAM);
    const y0 = y + (h - f.desc.length * LINEA) / 2 + LINEA - 2;
    f.desc.forEach((t, i) => l.texto(xs[1] + 4, y0 + i * LINEA, t, TAM));
    centro(f.cantidad.toFixed(1), 2, medio, TAM);
    centro(f.presentacion, 3, medio, TAM);
    derecha(dinero(f.valorUnitario), 5, medio); derecha(dinero(f.iva), 6, medio); derecha(dinero(f.subtotal), 7, medio);
    y += h;
    l.linea(0, y, ANCHO, y, 0.3);
  }
  l.texto(xs[6] - anchoTexto('Subtotal', 8.5, true) - 4, y + 13, 'Subtotal', 8.5, true);
  derecha(dinero(subtotal), 7, y + 13);

  // Totales (alineados a la derecha)
  const total = (etiqueta: string, valor: string, yy: number, grande = false) => {
    const tam = grande ? 11 : 10;
    l.texto(ANCHO - 170 - anchoTexto(etiqueta, tam, true), yy, etiqueta, tam, true);
    l.texto(ANCHO - anchoTexto(valor, tam, true), yy, valor, tam, true);
  };
  total('SUBTOTAL:', dinero(subtotal), yTotales);
  total('DESCUENTO:', dinero(0), yTotales + 18);
  total('IMPUESTOS:', dinero(impuestos), yTotales + 36);
  total('OTROS:', dinero(0), yTotales + 54);
  total('TOTAL:', dinero(subtotal + impuestos), yTotales + 76, true);

  // Observaciones
  l.texto(0, yPie, 'FCV', 9);
  l.texto(0, yPie + 12, 'FAVOR ENVIAR FACTURA ORIGINAL Y DOS COPIAS', 9);
  notaLineas.forEach((t, i) => l.texto(0, yPie + 34 + i * 11, t, 8.5));
  return l.bytes();
}
