const ascii = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '?').replace(/([()\\])/g, '\\$1');

/**
 * PDF mínimo para la demo: se usa cuando la medida no trae el documento adjunto (medidas de la semilla o del histórico).
 * Es solo una página con líneas de texto; no es el oficio real.
 */
export function pdfSimulado(titulo: string, lineas: readonly string[]): Uint8Array {
  const texto = [titulo, '', ...lineas].map((l, i) => `${i === 0 ? '' : 'T* '}(${ascii(l)}) Tj`).join('\n');
  const contenido = `BT /F1 13 Tf 50 780 Td 18 TL\n${texto}\nET`;
  const cuerpo =
    '%PDF-1.4\n' +
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n' +
    `4 0 obj<</Length ${contenido.length}>>stream\n${contenido}\nendstream endobj\n` +
    '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n' +
    'trailer<</Root 1 0 R/Size 6>>\n%%EOF\n';
  return new TextEncoder().encode(cuerpo);
}
