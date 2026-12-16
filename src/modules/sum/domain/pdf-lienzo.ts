/**
 * Lienzo PDF vectorial mínimo (una página A4, Helvetica y Helvetica-Bold) para reproducir formatos institucionales.
 * Las coordenadas de diseño tienen el origen arriba a la izquierda y se escalan al cuadro útil de la página.
 */

export const A4_ANCHO = 595.28;
export const A4_ALTO = 841.89;

/** Anchos AFM de Helvetica y Helvetica-Bold (milésimas de em) para los códigos 32..126. */
const ANCHOS_REG = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
];
const ANCHOS_NEG = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584
];

/** Caracteres fuera de Latin-1 que WinAnsi sí tiene. */
const WIN_ANSI: Record<string, number> = { '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };

/** Código WinAnsi de un carácter (`?` si no existe). */
function codigo(ch: string): number {
  const c = ch.charCodeAt(0);
  if (c >= 32 && c <= 126) return c;
  if (c >= 160 && c <= 255) return c;
  return WIN_ANSI[ch] ?? 63;
}

/** Ancho base (sin acento) de un carácter para medir y ajustar líneas. */
function anchoCaracter(ch: string, negrita: boolean): number {
  const tabla = negrita ? ANCHOS_NEG : ANCHOS_REG;
  const c = ch.charCodeAt(0);
  if (c >= 32 && c <= 126) return tabla[c - 32];
  const base = ch.normalize('NFD').charAt(0);
  const b = base.charCodeAt(0);
  if (b >= 32 && b <= 126 && base !== ch) return tabla[b - 32];
  if (ch === '¿') return tabla[63 - 32];
  if (ch === '¡') return tabla[33 - 32];
  return 556;
}

export function anchoTexto(texto: string, tam: number, negrita = false): number {
  let w = 0;
  for (const ch of texto) w += anchoCaracter(ch, negrita);
  return (w * tam) / 1000;
}

/** Parte `texto` en líneas que caben en `ancho` (palabras largas se cortan por caracteres). */
export function ajustarLineas(texto: string, ancho: number, tam: number, negrita = false): string[] {
  const salida: string[] = [];
  for (const parrafo of String(texto ?? '').split(/\r?\n/)) {
    let actual = '';
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (anchoTexto(prueba, tam, negrita) <= ancho) { actual = prueba; continue; }
      if (actual) { salida.push(actual); actual = ''; }
      let resto = palabra;
      while (anchoTexto(resto, tam, negrita) > ancho && resto.length > 1) {
        let n = resto.length - 1;
        while (n > 1 && anchoTexto(resto.slice(0, n), tam, negrita) > ancho) n--;
        salida.push(resto.slice(0, n));
        resto = resto.slice(n);
      }
      actual = resto;
    }
    salida.push(actual);
  }
  return salida.length ? salida : [''];
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();

function literal(texto: string): string {
  let s = '';
  for (const ch of texto) {
    const c = codigo(ch);
    const k = String.fromCharCode(c);
    s += c === 40 || c === 41 || c === 92 ? '\\' + k : k;
  }
  return `(${s})`;
}

export interface ImagenJpeg {
  bytes: Uint8Array;
  ancho: number;
  alto: number;
}

export class LienzoPdf {
  private readonly ops: string[] = [];
  private imagen: ImagenJpeg | null = null;
  private escala = 1;
  private ox = 0;
  private oy = 0;

  /** Ajusta el área de diseño (`anchoDiseno` × `altoDiseno`) al cuadro útil de la página, centrado en horizontal. */
  ajustar(anchoDiseno: number, altoDiseno: number, margen = 22): void {
    const s = Math.min((A4_ANCHO - 2 * margen) / anchoDiseno, (A4_ALTO - 2 * margen) / altoDiseno);
    this.escala = s;
    this.ox = (A4_ANCHO - anchoDiseno * s) / 2;
    this.oy = margen;
  }

  get factor(): number {
    return this.escala;
  }

  private px(x: number): string { return num(this.ox + x * this.escala); }
  private py(y: number): string { return num(A4_ALTO - (this.oy + y * this.escala)); }

  /** Relleno de un rectángulo con un nivel de gris (0 negro … 1 blanco). */
  rellenar(x: number, y: number, w: number, h: number, gris: number): void {
    const s = this.escala;
    this.ops.push(`q ${num(gris)} g ${this.px(x)} ${num(A4_ALTO - (this.oy + (y + h) * s))} ${num(w * s)} ${num(h * s)} re f Q`);
  }

  linea(x1: number, y1: number, x2: number, y2: number, grosor = 0.5): void {
    this.ops.push(`q ${num(grosor * this.escala)} w 0 G ${this.px(x1)} ${this.py(y1)} m ${this.px(x2)} ${this.py(y2)} l S Q`);
  }

  /** Marco de un rectángulo. */
  marco(x: number, y: number, w: number, h: number, grosor = 0.5): void {
    const s = this.escala;
    this.ops.push(`q ${num(grosor * s)} w 0 G ${this.px(x)} ${num(A4_ALTO - (this.oy + (y + h) * s))} ${num(w * s)} ${num(h * s)} re S Q`);
  }

  /** Texto con la línea base en (x, y). `gris`: 0 negro, 1 blanco. */
  texto(x: number, y: number, texto: string, tam: number, negrita = false, gris = 0): void {
    if (!texto) return;
    this.ops.push(`q ${num(gris)} g BT /${negrita ? 'F2' : 'F1'} ${num(tam * this.escala)} Tf ${this.px(x)} ${this.py(y)} Td ${literal(texto)} Tj ET Q`);
  }

  /** Dibuja la imagen JPEG dentro del rectángulo, conservando su proporción. */
  imagenJpeg(img: ImagenJpeg, x: number, y: number, w: number, h: number): void {
    this.imagen = img;
    const r = Math.min(w / img.ancho, h / img.alto);
    const iw = img.ancho * r;
    const ih = img.alto * r;
    const ix = x + (w - iw) / 2;
    const iy = y + (h - ih) / 2;
    const s = this.escala;
    this.ops.push(`q ${num(iw * s)} 0 0 ${num(ih * s)} ${this.px(ix)} ${num(A4_ALTO - (this.oy + (iy + ih) * s))} cm /Im1 Do Q`);
  }

  /** Documento PDF completo. */
  bytes(): Uint8Array {
    const contenido = this.ops.join('\n');
    const tieneImg = !!this.imagen;
    const idPagina = tieneImg ? 6 : 5;
    const recursos = `/Font << /F1 3 0 R /F2 4 0 R >>${tieneImg ? ' /XObject << /Im1 5 0 R >>' : ''}`;
    const objs: (string | Uint8Array)[][] = [
      ['<< /Type /Catalog /Pages 2 0 R >>'],
      ['<< /Type /Pages /Kids [' + idPagina + ' 0 R] /Count 1 >>'],
      ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'],
      ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']
    ];
    if (this.imagen) {
      const i = this.imagen;
      objs.push([`<< /Type /XObject /Subtype /Image /Width ${i.ancho} /Height ${i.alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${i.bytes.length} >>\nstream\n`, i.bytes, '\nendstream']);
    }
    objs.push(
      [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_ANCHO} ${A4_ALTO}] /Contents ${idPagina + 1} 0 R /Resources << ${recursos} >> >>`],
      [`<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`]
    );

    const partes: (string | Uint8Array)[] = ['%PDF-1.4\n'];
    const offsets: number[] = [];
    let pos = 9;
    const largo = (p: string | Uint8Array) => (typeof p === 'string' ? p.length : p.length);
    objs.forEach((o, i) => {
      offsets.push(pos);
      const cab = `${i + 1} 0 obj\n`;
      partes.push(cab, ...o, '\nendobj\n');
      pos += largo(cab) + o.reduce((a, p) => a + largo(p), 0) + 8;
    });
    let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach((o) => (xref += `${String(o).padStart(10, '0')} 00000 n \n`));
    partes.push(xref, `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF`);

    const total = partes.reduce((a, p) => a + largo(p), 0);
    const salida = new Uint8Array(total);
    let k = 0;
    for (const p of partes) {
      if (typeof p === 'string') for (let i = 0; i < p.length; i++) salida[k++] = p.charCodeAt(i) & 0xff;
      else { salida.set(p, k); k += p.length; }
    }
    return salida;
  }
}
