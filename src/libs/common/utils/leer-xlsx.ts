/**
 * Lector mínimo de archivos .xlsx para el navegador, sin dependencias: un .xlsx es un zip de XML. Devuelve el texto de las
 * celdas de una hoja (las fechas, como AAAA-MM-DD). Solo lee; no ejecuta macros ni fórmulas (usa el último valor calculado).
 */
export interface HojaXlsx {
  nombre: string;
  filas: string[][];
}

export interface LibroXlsx {
  nombres: string[];
  /** Lee una hoja por nombre (sin distinguir mayúsculas) o la primera si no se indica. */
  hoja(nombre?: string): Promise<HojaXlsx | null>;
}

interface EntradaZip {
  metodo: number;
  tamComprimido: number;
  offset: number;
}

const decoder = new TextDecoder('utf-8');

function leerZip(buf: Uint8Array): Map<string, EntradaZip> {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('El archivo no es un .xlsx válido (no es un zip).');
  const total = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const entradas = new Map<string, EntradaZip>();
  for (let n = 0; n < total; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('El zip está dañado.');
    const metodo = v.getUint16(p + 10, true);
    const tamComprimido = v.getUint32(p + 20, true);
    const lenNombre = v.getUint16(p + 28, true);
    const lenExtra = v.getUint16(p + 30, true);
    const lenComentario = v.getUint16(p + 32, true);
    const offset = v.getUint32(p + 42, true);
    entradas.set(decoder.decode(buf.subarray(p + 46, p + 46 + lenNombre)), { metodo, tamComprimido, offset });
    p += 46 + lenNombre + lenExtra + lenComentario;
  }
  return entradas;
}

/** Pasa los bytes por un flujo de (des)compresión y junta el resultado. */
export async function pasarPorFlujo(datos: Uint8Array, transformacion: ReadableWritablePair<Uint8Array, Uint8Array>): Promise<Uint8Array> {
  const entrada = new ReadableStream({ start(c) { c.enqueue(datos); c.close(); } });
  const lector = entrada.pipeThrough(transformacion).getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    trozos.push(value);
    total += value.length;
  }
  const salida = new Uint8Array(total);
  let p = 0;
  for (const t of trozos) { salida.set(t, p); p += t.length; }
  return salida;
}

const inflar = (datos: Uint8Array) => pasarPorFlujo(datos, new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);

async function extraer(buf: Uint8Array, e: EntradaZip): Promise<string> {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const inicio = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
  const datos = buf.subarray(inicio, inicio + e.tamComprimido);
  if (e.metodo === 0) return decoder.decode(datos);
  if (e.metodo === 8) return decoder.decode(await inflar(datos));
  throw new Error(`Compresión del zip no soportada (${e.metodo}).`);
}

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodificar = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTIDADES[e.toLowerCase()] ?? m;
  });

/** Texto de un elemento: junta todos los <t> (el texto con formato viene en varios trozos). */
function textoDe(xml: string): string {
  let t = '';
  for (const m of xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) t += decodificar(m[1]);
  return t;
}

const colAIndice = (ref: string): number => {
  let n = 0;
  for (const ch of ref.replace(/[0-9]/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

/** Formatos de número que son fechas: los integrados (14–22, 27–36, 45–47, 50–58) y los personalizados con d, m o a. */
function formatosDeFecha(estilos: string): boolean[] {
  const custom = new Map<number, string>();
  for (const m of estilos.matchAll(/<numFmt\s[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) custom.set(Number(m[1]), decodificar(m[2]));
  const esFecha = (id: number) => {
    if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58)) return true;
    const c = custom.get(id);
    return !!c && /[dmyhs]/i.test(c.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));
  };
  const xfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(estilos)?.[1] ?? '';
  return [...xfs.matchAll(/<xf\s[^>]*?numFmtId="(\d+)"/g)].map((m) => esFecha(Number(m[1])));
}

/** Número de serie de Excel (sistema 1900) a AAAA-MM-DD. */
function serieAFecha(serie: number): string {
  const ms = Math.round((serie - 25_569) * 86_400_000);
  return new Date(ms).toISOString().slice(0, 10);
}

function leerFilas(xml: string, compartidas: string[], fechas: boolean[]): string[][] {
  const filas: string[][] = [];
  for (const fm of xml.matchAll(/<row\s[^>]*?r="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const r = Number(fm[1]) - 1;
    const celdas: string[] = [];
    for (const cm of (fm[2] ?? '').matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1];
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      if (!ref) continue;
      const tipo = /\bt="(\w+)"/.exec(attrs)?.[1] ?? 'n';
      const estilo = Number(/\bs="(\d+)"/.exec(attrs)?.[1] ?? 0);
      const cuerpo = cm[2] ?? '';
      const v = /<v>([\s\S]*?)<\/v>/.exec(cuerpo)?.[1];
      let valor = '';
      if (tipo === 's') valor = v === undefined ? '' : (compartidas[Number(v)] ?? '');
      else if (tipo === 'inlineStr') valor = textoDe(cuerpo);
      else if (tipo === 'str' || tipo === 'e') valor = v === undefined ? '' : decodificar(v);
      else if (tipo === 'b') valor = v === '1' ? 'VERDADERO' : 'FALSO';
      else if (v !== undefined && v !== '') valor = fechas[estilo] && !Number.isNaN(Number(v)) ? serieAFecha(Number(v)) : String(Number(v));
      celdas[colAIndice(ref)] = valor;
    }
    for (let i = 0; i < celdas.length; i++) celdas[i] ??= '';
    filas[r] = celdas;
  }
  for (let i = 0; i < filas.length; i++) filas[i] ??= [];
  return filas;
}

export async function abrirXlsx(contenido: ArrayBuffer): Promise<LibroXlsx> {
  const buf = new Uint8Array(contenido);
  const zip = leerZip(buf);
  const leer = async (ruta: string): Promise<string | null> => {
    const e = zip.get(ruta);
    return e ? extraer(buf, e) : null;
  };
  const libro = await leer('xl/workbook.xml');
  if (!libro) throw new Error('El archivo no es un libro de Excel (.xlsx).');
  const rels = (await leer('xl/_rels/workbook.xml.rels')) ?? '';
  const destino = new Map<string, string>();
  for (const m of rels.matchAll(/<Relationship\s([^>]*?)\/?>/g)) {
    const id = /\bId="([^"]+)"/.exec(m[1])?.[1];
    const target = /\bTarget="([^"]+)"/.exec(m[1])?.[1];
    if (id && target) destino.set(id, target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, ''));
  }
  const hojas = [...libro.matchAll(/<sheet\s([^>]*?)\/?>/g)].map((m) => ({
    nombre: decodificar(/\bname="([^"]*)"/.exec(m[1])?.[1] ?? ''),
    ruta: destino.get(/\br:id="([^"]+)"/.exec(m[1])?.[1] ?? '') ?? '',
  }));

  let compartidas: string[] | null = null;
  let fechas: boolean[] | null = null;
  return {
    nombres: hojas.map((h) => h.nombre),
    async hoja(nombre?: string): Promise<HojaXlsx | null> {
      const h = nombre ? hojas.find((x) => x.nombre.toLowerCase() === nombre.toLowerCase()) : hojas[0];
      if (!h) return null;
      const xml = await leer(h.ruta);
      if (xml === null) return null;
      compartidas ??= [...((await leer('xl/sharedStrings.xml')) ?? '').matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => textoDe(m[1] ?? ''));
      fechas ??= formatosDeFecha((await leer('xl/styles.xml')) ?? '');
      return { nombre: h.nombre, filas: leerFilas(xml, compartidas, fechas) };
    },
  };
}
