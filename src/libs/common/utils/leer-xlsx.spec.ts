import { describe, expect, it } from 'vitest';
import { abrirXlsx, pasarPorFlujo } from './leer-xlsx';

const enc = new TextEncoder();

function crc32(d: Uint8Array): number {
  let c = ~0;
  for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return ~c >>> 0;
}

/** Arma un zip mínimo (con o sin compresión) para probar el lector con un libro hecho a mano. */
async function zip(archivos: Record<string, string>, comprimir: boolean): Promise<ArrayBuffer> {
  const partes: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [nombre, texto] of Object.entries(archivos)) {
    const datos = enc.encode(texto);
    let guardado: Uint8Array = datos;
    if (comprimir) guardado = await pasarPorFlujo(datos, new CompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
    const n = enc.encode(nombre);
    const local = new Uint8Array(30 + n.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(8, comprimir ? 8 : 0, true); lv.setUint32(14, crc32(datos), true);
    lv.setUint32(18, guardado.length, true); lv.setUint32(22, datos.length, true); lv.setUint16(26, n.length, true);
    local.set(n, 30);
    const cd = new Uint8Array(46 + n.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, comprimir ? 8 : 0, true); cv.setUint32(16, crc32(datos), true);
    cv.setUint32(20, guardado.length, true); cv.setUint32(24, datos.length, true); cv.setUint16(28, n.length, true); cv.setUint32(42, offset, true);
    cd.set(n, 46);
    partes.push(local, guardado); central.push(cd);
    offset += local.length + guardado.length;
  }
  const tamCentral = central.reduce((a, c) => a + c.length, 0);
  const fin = new Uint8Array(22);
  const fv = new DataView(fin.buffer);
  fv.setUint32(0, 0x06054b50, true); fv.setUint16(8, central.length, true); fv.setUint16(10, central.length, true);
  fv.setUint32(12, tamCentral, true); fv.setUint32(16, offset, true);
  const todo = new Uint8Array(offset + tamCentral + 22);
  let p = 0;
  for (const x of [...partes, ...central, fin]) { todo.set(x, p); p += x.length; }
  return todo.buffer;
}

const LIBRO = {
  '[Content_Types].xml': '<Types/>',
  'xl/workbook.xml': '<workbook xmlns:r="x"><sheets><sheet name="Otra" sheetId="1" r:id="rId1"/><sheet name="EMBARGOS" sheetId="2" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>CÉDULA</t></si><si><t>FECHA</t></si><si><r><t>Juzgado </t></r><r><t>Demo &amp; Cía</t></r></si></sst>',
  'xl/styles.xml': '<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/></cellXfs></styleSheet>',
  'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>otra hoja</t></is></c></row></sheetData></worksheet>',
  'xl/worksheets/sheet2.xml': '<worksheet><sheetData>'
    + '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="inlineStr"><is><t>TOTAL</t></is></c></row>'
    + '<row r="3"><c r="A3"><v>1000000001</v></c><c r="B3" s="1"><v>46273</v></c><c r="C3" s="2"><v>46273.5</v></c><c r="E3" t="s"><v>2</v></c><c r="F3"><v>0.5</v></c></row>'
    + '</sheetData></worksheet>',
};

describe('lector de .xlsx', () => {
  for (const comprimir of [false, true]) {
    it(`lee una hoja por nombre: textos compartidos, fechas, números y celdas vacías (${comprimir ? 'comprimido' : 'sin comprimir'})`, async () => {
      const libro = await abrirXlsx(await zip(LIBRO, comprimir));
      expect(libro.nombres).toEqual(['Otra', 'EMBARGOS']);
      const h = (await libro.hoja('embargos'))!;
      expect(h.nombre).toBe('EMBARGOS');
      expect(h.filas[0]).toEqual(['CÉDULA', 'FECHA', 'TOTAL']);
      expect(h.filas[1]).toEqual([]); // fila sin celdas
      expect(h.filas[2]).toEqual(['1000000001', '2026-09-08', '2026-09-08', '', 'Juzgado Demo & Cía', '0.5']);
    });
  }

  it('sin nombre lee la primera hoja y devuelve null si la hoja no existe', async () => {
    const libro = await abrirXlsx(await zip(LIBRO, false));
    expect((await libro.hoja())!.filas[0]).toEqual(['otra hoja']);
    expect(await libro.hoja('NO EXISTE')).toBeNull();
  });

  it('rechaza un archivo que no es un zip o no es un libro de Excel', async () => {
    await expect(abrirXlsx(enc.encode('esto no es un excel').buffer as ArrayBuffer)).rejects.toThrow('no es un .xlsx');
    await expect(abrirXlsx(await zip({ 'a.txt': 'hola' }, false))).rejects.toThrow('no es un libro de Excel');
  });
});
