import { MAX_TAMANO_PDF_BYTES } from '../../domain/models/requerimiento.model';
import { ServicioError } from '../services/servicio-error';

export interface ArchivoEntrada {
  nombre: string;
  mime: string;
  bytes: Uint8Array;
}

/** RULE-031 / D-008: solo PDF (extensión, MIME y firma `%PDF-`), ≤ 10 MB. No guarda nada si falla. */
export function validarPdf(a: ArchivoEntrada): void {
  const firma = String.fromCharCode(...a.bytes.slice(0, 5));
  if (!/\.pdf$/i.test(a.nombre) || a.mime !== 'application/pdf' || firma !== '%PDF-') {
    throw new ServicioError('ARCHIVO_NO_PERMITIDO', 'Solo se permiten archivos PDF.');
  }
  if (a.bytes.byteLength > MAX_TAMANO_PDF_BYTES) {
    throw new ServicioError('ARCHIVO_EXCEDE_TAMANO', 'El PDF excede el máximo de 10 MB.');
  }
}

export async function desdeFile(f: File): Promise<ArchivoEntrada> {
  return { nombre: f.name, mime: f.type, bytes: new Uint8Array(await f.arrayBuffer()) };
}

const LINEAS_POR_PAGINA = 52;

/** PDF de texto plano (varias páginas si hace falta): snapshot de documentos del sistema (RULE-027, RULE-031). */
export function generarPdfSimple(titulo: string, lineas: string[]): Uint8Array {
  const esc = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1');
  const todas = [titulo, '', ...lineas];
  const paginas: string[][] = [];
  for (let i = 0; i < todas.length; i += LINEAS_POR_PAGINA) paginas.push(todas.slice(i, i + LINEAS_POR_PAGINA));
  const n = paginas.length;
  // objetos: 1 catálogo, 2 páginas, 3 fuente, luego (página, contenido) por cada página
  const objs: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${paginas.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${n} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  paginas.forEach((ls, p) => {
    const texto = ls.map((l, i) => `${i === 0 ? '' : 'T* '}(${esc(l)}) Tj`).join('\n');
    const contenido = `BT /F1 10 Tf 14 TL 50 800 Td\n${texto}\nET`;
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${5 + p * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
      `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`
    );
  });
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (pdf += `${String(o).padStart(10, '0')} 00000 n \n`));
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
