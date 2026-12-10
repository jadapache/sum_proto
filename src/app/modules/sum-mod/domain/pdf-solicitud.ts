import { Requerimiento } from '../models/requerimiento.model';
import { LogoFcv, bytesDeLogo } from './logo-fcv';
import { LienzoPdf, ajustarLineas, anchoTexto } from './pdf-lienzo';

export interface FirmaSolicitud {
  nivel: number;
  cargo: string;
  usuario: string;
  fecha: string;
}

export interface DatosPdfSolicitud {
  req: Requerimiento;
  servicio: string;
  prioridad: string;
  producto: (id: number) => string;
  presentacion: (id: number) => string;
  /** Firmas ya registradas (en orden de nivel). */
  firmas: FirmaSolicitud[];
  /** Cargos que deben firmar, en orden: los que aún no firman salen como «Pendiente». */
  cargosFirma: { nivel: number; cargo: string }[];
}

// ---- Geometría del formato R-DCS 101-01 v7 (hoja de 29 columnas; medidas en puntos, tomadas del .xls) ----

const COLS = Array.from({ length: 29 }, (_, c) => (c === 9 ? 60.1 : c === 21 ? 40.2 : c === 28 ? 56.6 : 24.5));
/** `CX[c]` es el borde izquierdo de la columna `c`; `CX[29]` el ancho total. */
const CX = COLS.reduce<number[]>((a, w) => (a.push(a[a.length - 1] + w), a), [0]);
const ANCHO_FORMATO = CX[29];

/** Alto de las 59 filas del formato; las filas 16..27 son los 12 renglones de productos. */
const FILAS_BASE = [
  18.75, 18.75, 18.75, 15, 19.5, 19.5, 15, 19.5, 15, 33.75, 33.75, 15, 30, 13.8, 39, 21,
  13.8, 13.8, 13.8, 13.8, 13.8, 13.8, 13.8, 13.8, 13.8, 13.8, 13.8, 13.8,
  13.8, 16.2, 16.2, 16.2, 16.2, 16.2, 45, 15, 13.8, 15, 24, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 4.5, 15, 13.8
];
const FILA_ITEMS = 16;
const RENGLONES = 12;
const FILA_JUSTIFICACION = 34;

const GRIS_BARRA = 150 / 255;
const GRIS_COMPRAS = 128 / 255;
const TAM = 8;
const INTERLINEA = 1.2;
const PAD = 2.5;

type Borde = 0 | 1 | 2;
interface Estilo {
  negrita?: boolean;
  tam?: number;
  /** i = izquierda, c = centro, d = derecha. */
  a?: 'i' | 'c' | 'd';
  /** c = centrado, a = arriba. */
  v?: 'c' | 'a';
  /** Nivel de gris del fondo (0 negro … 1 blanco). */
  fondo?: number;
  /** Nivel de gris del texto. */
  color?: number;
  /** Una sola línea que puede desbordar la celda, como en la hoja de cálculo. */
  sinAjuste?: boolean;
  /** Arriba, abajo, izquierda, derecha: 0 sin línea, 1 fina, 2 media. */
  borde?: [Borde, Borde, Borde, Borde];
}

const TODO: [Borde, Borde, Borde, Borde] = [1, 1, 1, 1];
const MEDIO: [Borde, Borde, Borde, Borde] = [2, 2, 2, 2];

const NOTA =
  'Nota: Para hacer la compra se requieren las especificaciones completas como: color, medidas, material, uso, marca y referencia recomendada e imagén en caso de requirse elaboración a la medida.';
const INDICADOR =
  'Indicador clicico que se impactara con la adquisición de los dispositivos medicos, Riesgos (IIB III) y Mayor 1SMLV (Nombre y Código del indicador de Almera):';

const fechaCorta = (iso: string) => iso.slice(2, 10).replace(/-/g, '/');
const fechaHora = (iso: string) => iso.slice(0, 16).replace('T', ' ');

interface Renglon {
  producto: string;
  especificaciones: string;
  paciente: string;
  cantidad: string;
  ventaPaciente: boolean;
  consumo: boolean;
  constante: boolean;
  mensual: string;
}

/**
 * PDF del formato institucional R-DCS 101-01 (Requisición compras nacionales, versión 7): encabezado con logo, datos del
 * servicio, grilla de productos, justificación, firmas y bloque «Uso exclusivo de compras». Una sola página A4: si hay más
 * de 12 productos la grilla crece y todo se reduce para que quepa.
 */
export function generarPdfRdcs10101(d: DatosPdfSolicitud, logo: LogoFcv | null = null): Uint8Array {
  const r = d.req;
  const lienzo = new LienzoPdf();

  const renglones: Renglon[] = r.items.map((i) => ({
    producto: i.productoId ? d.producto(i.productoId) : `${i.descripcionNuevo ?? ''} (no codificado)`,
    especificaciones: i.especificaciones ?? '',
    paciente: i.formaFacturacion === 'VENTA_PACIENTE' ? (i.nombrePaciente ?? '') : '',
    cantidad: `${i.cantidad} ${d.presentacion(i.presentacionId)}`.trim(),
    ventaPaciente: i.formaFacturacion === 'VENTA_PACIENTE',
    consumo: i.formaFacturacion !== 'VENTA_PACIENTE',
    constante: i.modalidadConsumo === 'CONSTANTE',
    mensual: i.modalidadConsumo === 'CONSTANTE' ? String(i.cantidadMensual ?? '') : ''
  }));
  const nRenglones = Math.max(RENGLONES, renglones.length);
  const extra = nRenglones - RENGLONES;

  // ---- Alturas: los renglones y la justificación crecen según su texto ----
  const alto = (texto: string, ancho: number, tam = TAM, negrita = false) =>
    ajustarLineas(texto, ancho - 2 * PAD, tam, negrita).length * tam * INTERLINEA + 2 * PAD;
  const anchoCols = (c0: number, c1: number) => CX[c1] - CX[c0];
  const altosRenglon = Array.from({ length: nRenglones }, (_, k) => {
    const x = renglones[k];
    if (!x) return FILAS_BASE[FILA_ITEMS];
    return Math.max(
      FILAS_BASE[FILA_ITEMS],
      alto(x.producto, anchoCols(0, 8)),
      alto(x.especificaciones, anchoCols(8, 12)),
      alto(x.paciente, anchoCols(15, 19)),
      alto(x.cantidad, anchoCols(19, 21))
    );
  });
  const filas = [...FILAS_BASE.slice(0, FILA_ITEMS), ...altosRenglon, ...FILAS_BASE.slice(FILA_ITEMS + RENGLONES)];
  const idxJust = FILA_JUSTIFICACION + extra;
  filas[idxJust] = Math.max(filas[idxJust], alto(r.justificacion || '', anchoCols(3, 29)));
  const RY = filas.reduce<number[]>((a, h) => (a.push(a[a.length - 1] + h), a), [0]);
  const idx = (fila: number) => (fila >= FILA_ITEMS + RENGLONES ? fila + extra : fila);
  const yy = (fila: number) => RY[idx(fila)];

  lienzo.ajustar(ANCHO_FORMATO, RY[RY.length - 1]);

  // ---- Primitivas ----
  const dibujar = (x: number, y: number, w: number, h: number, texto: string, e: Estilo = {}) => {
    if (e.fondo !== undefined) lienzo.rellenar(x, y, w, h, e.fondo);
    const [t, b, i, dd] = e.borde ?? [0, 0, 0, 0];
    const g = (n: Borde) => (n === 2 ? 1.2 : 0.5);
    if (t) lienzo.linea(x, y, x + w, y, g(t));
    if (b) lienzo.linea(x, y + h, x + w, y + h, g(b));
    if (i) lienzo.linea(x, y, x, y + h, g(i));
    if (dd) lienzo.linea(x + w, y, x + w, y + h, g(dd));
    if (!texto) return;
    const tam = e.tam ?? TAM;
    const lineas = e.sinAjuste ? [texto] : ajustarLineas(texto, w - 2 * PAD, tam, e.negrita);
    const paso = tam * INTERLINEA;
    const tope = e.v === 'a' ? y + PAD : y + (h - lineas.length * paso) / 2;
    lineas.forEach((l, n) => {
      const ancho = anchoTexto(l, tam, e.negrita);
      const tx = e.a === 'i' ? x + PAD : e.a === 'd' ? x + w - PAD - ancho : x + (w - ancho) / 2;
      lienzo.texto(tx, tope + n * paso + paso / 2 + tam * 0.33, l, tam, e.negrita, e.color ?? 0);
    });
  };
  /** Celda combinada del formato: filas `[f0, f1)` y columnas `[c0, c1)` (índices del .xls). */
  const celda = (f0: number, f1: number, c0: number, c1: number, texto: string, e: Estilo = {}) =>
    dibujar(CX[c0], yy(f0), anchoCols(c0, c1), yy(f1) - yy(f0), texto, e);
  const casilla = (f: number, c: number, marcada: boolean) => {
    const lado = 7;
    const x = CX[c] + (COLS[c] - lado) / 2;
    const y = yy(f) + (yy(f + 1) - yy(f) - lado) / 2;
    lienzo.marco(x, y, lado, lado, 0.5);
    if (marcada) {
      lienzo.linea(x + 1, y + 1, x + lado - 1, y + lado - 1, 0.9);
      lienzo.linea(x + lado - 1, y + 1, x + 1, y + lado - 1, 0.9);
    }
  };

  const c = r.contactos;
  const firma = (re: RegExp) => d.firmas.find((f) => re.test(f.cargo));
  const firmaJefe = firma(/jefe/i);
  const firmaGerencia = firma(/gerencia|gerente/i);

  // ---- Encabezado ----
  celda(0, 3, 0, 3, '', { borde: TODO });
  if (logo) lienzo.imagenJpeg({ bytes: bytesDeLogo(logo), ancho: logo.ancho, alto: logo.alto }, CX[0] + 3, yy(0) + 3, anchoCols(0, 3) - 6, yy(3) - yy(0) - 6);
  celda(0, 2, 3, 23, 'REQUISICIÓN COMPRAS NACIONALES', { negrita: true, tam: 12, borde: TODO });
  celda(2, 3, 3, 23, 'PROCESO: COMPRAS', { tam: 10, borde: TODO });
  celda(0, 1, 23, 29, 'FCV', { negrita: true, borde: TODO });
  celda(1, 2, 23, 26, 'Versión: 7', { borde: TODO });
  celda(1, 2, 26, 29, 'R-DCS101-01', { borde: TODO });
  celda(2, 3, 23, 29, 'Página 1 de 1', { borde: TODO });
  celda(3, 4, 17, 29, `Solicitud Nro. ${r.numero}`, { negrita: true, a: 'd' });

  // ---- Sede, fecha, servicio y solicitud por ----
  celda(4, 5, 0, 4, 'LEN/GEN solicitante', {});
  const sedes: [string, number][] = [['HIC', 5], ['ICV', 7], ['Corporativo', 9], ['HV', 11], ['IMAP', 13], ['QM', 15], ['TAM', 17]];
  for (const [nombre, col] of sedes) {
    celda(4, 5, col, col + 1, nombre, { a: 'd', sinAjuste: true });
    casilla(4, col + 1, nombre === r.sedeId);
  }
  celda(5, 8, 0, 3, 'Fecha solicitud (aa/mm/dd)', {});
  celda(5, 8, 3, 8, fechaCorta(r.fechaRegistro), { borde: [0, 1, 0, 0] });
  celda(5, 6, 22, 24, 'Servicio', {});
  celda(5, 6, 24, 28, d.servicio, { borde: TODO });
  celda(7, 8, 8, 13, 'Dirección Corporativa solicitante', {});
  casilla(7, 13, false);
  celda(7, 8, 19, 21, 'Solicitud por:', { sinAjuste: true });
  celda(7, 8, 22, 23, 'Baja', { a: 'd', sinAjuste: true });
  casilla(7, 23, r.solicitudPor === 'BAJA');
  celda(7, 8, 25, 26, 'Nuevo', { a: 'd', sinAjuste: true });
  casilla(7, 26, r.solicitudPor !== 'BAJA');

  // ---- Jefe del servicio y solicitante ----
  celda(9, 10, 0, 3, 'Nombre Jefe del Servicio', {});
  celda(9, 10, 3, 10, c?.jefeNombre ?? '', { borde: [0, 1, 0, 0] });
  celda(9, 10, 10, 12, 'Firma Jefe del Servicio', {});
  celda(9, 10, 12, 17, firmaJefe ? `Firmado electrónicamente por ${firmaJefe.usuario} el ${fechaHora(firmaJefe.fecha)}` : '', { borde: [0, 1, 0, 0], tam: 6.5 });
  celda(9, 10, 17, 20, 'No. Celular y mail Jefe del Servicio', {});
  celda(9, 10, 20, 29, c ? `${c.jefeCelular} · ${c.jefeCorreo}` : '', { borde: [0, 1, 0, 0] });
  celda(10, 11, 0, 3, 'Nombre del solicitante', {});
  celda(10, 11, 3, 17, c?.solicitanteNombre || r.solicitanteUsuario, { borde: [0, 1, 0, 0] });
  celda(10, 11, 17, 20, 'No. Celular y mail del Solicitante', {});
  celda(10, 11, 20, 29, c ? `${c.solicitanteCelular} · ${c.solicitanteCorreo}` : '', { borde: [1, 1, 0, 0] });

  celda(12, 13, 0, 29, NOTA, { negrita: true, a: 'i', fondo: 0, color: 1, borde: TODO });

  // ---- Grilla de productos ----
  const enc: Estilo = { negrita: true, borde: TODO };
  celda(14, 16, 0, 8, 'Nombre del producto requerido', enc);
  celda(14, 16, 8, 12, 'Marca y especificaciones del equipo solicitado', enc);
  celda(14, 16, 12, 15, 'Precio estimado', enc);
  celda(14, 16, 15, 19, 'Nombre del Paciente', enc);
  celda(14, 16, 19, 21, 'Cantidad', enc);
  celda(14, 15, 21, 25, 'Forma de facturación', enc);
  celda(14, 15, 25, 29, 'Producto para Consumo constante', enc);
  celda(15, 16, 21, 23, 'Venta a paciente', enc);
  celda(15, 16, 23, 25, 'Consumo', enc);
  celda(15, 16, 25, 26, 'SI', enc);
  celda(15, 16, 26, 27, 'NO', enc);
  celda(15, 16, 27, 29, 'Cant mensual', enc);
  for (let k = 0; k < nRenglones; k++) {
    const x = renglones[k];
    const y = RY[FILA_ITEMS + k];
    const h = filas[FILA_ITEMS + k];
    const col = (c0: number, c1: number, t: string, e: Estilo = {}) => dibujar(CX[c0], y, anchoCols(c0, c1), h, t, { borde: TODO, ...e });
    col(0, 8, x?.producto ?? '', { a: 'i' });
    col(8, 12, x?.especificaciones ?? '', { a: 'i' });
    col(12, 15, '');
    col(15, 19, x?.paciente ?? '', { a: 'i' });
    col(19, 21, x?.cantidad ?? '');
    col(21, 23, x?.ventaPaciente ? 'X' : '', { negrita: true });
    col(23, 25, x?.consumo ? 'X' : '', { negrita: true });
    col(25, 26, x?.constante ? 'X' : '', { negrita: true });
    col(26, 27, x && !x.constante ? 'X' : '', { negrita: true });
    col(27, 29, x?.mensual ?? '');
  }

  // ---- Impacto clínico y justificación ----
  celda(28, 29, 0, 29, 'Impacto Clinico y Justificación de la Adquisición', { negrita: true, fondo: GRIS_BARRA });
  celda(29, 30, 0, 29, INDICADOR, { a: 'i', borde: TODO });
  const impacto = [`Impacto clínico: ${r.impactoClinico}    Prioridad: ${d.prioridad}    Tipo de producto: ${r.tipoProducto ?? '-'}`];
  if (r.atencion) {
    impacto.push(`Atención ${r.atencion.numero}: ${r.atencion.nombre} · CC ${r.atencion.cedula} · ${r.atencion.diagnosticoPrincipal}`);
  }
  celda(30, 34, 0, 29, impacto.join('\n'), { a: 'i', v: 'a', borde: [1, 1, 1, 1] });
  celda(34, 35, 0, 3, 'Justificación de la compra', { negrita: true, borde: TODO });
  celda(34, 35, 3, 29, r.justificacion || '-', { a: 'i', borde: [1, 1, 0, 1] });

  // ---- Autorización y firmas ----
  celda(36, 37, 0, 29, 'Según listado de rubros y montos de autorizaciones vigentes al momento de la solicitud', { negrita: true, fondo: GRIS_BARRA });
  celda(37, 39, 0, 6, 'Nombre y firma Gerente de Instituto / Gerente LEN / Director Corporativo', { negrita: true });
  celda(37, 39, 6, 11, firmaGerencia?.usuario ?? '', {});
  celda(37, 39, 12, 17, firmaGerencia ? `Firmado electrónicamente el ${fechaHora(firmaGerencia.fecha)}` : '', { tam: 6.5 });
  celda(38, 39, 17, 24, 'Tiene asignación presupuestal', { a: 'd' });
  celda(38, 39, 24, 25, 'SI', { a: 'd', sinAjuste: true });
  casilla(38, 25, false);
  celda(38, 39, 26, 27, 'NO', { a: 'd', sinAjuste: true });
  casilla(38, 27, false);

  celda(40, 48, 0, 17, 'Firmas LEN', { negrita: true, a: 'i', v: 'a', borde: MEDIO });
  const lineasFirma = d.cargosFirma.map((cf) => {
    const f = d.firmas.find((x) => x.nivel === cf.nivel);
    return f ? `${cf.cargo}: firmado por ${f.usuario} el ${fechaHora(f.fecha)}` : `${cf.cargo}: pendiente`;
  });
  dibujar(CX[0], yy(40) + 11, anchoCols(0, 17), yy(48) - yy(40) - 11, lineasFirma.join('\n'), { a: 'i', v: 'a' });
  celda(40, 48, 17, 20, 'Firma y sello responsable control presupuestal LEN/Dirección Corporativa', {});
  celda(40, 48, 20, 29, '', { borde: MEDIO });

  // ---- Uso exclusivo de compras ----
  celda(50, 51, 0, 29, 'USO EXCLUSIVO DE COMPRAS', { negrita: true, fondo: GRIS_COMPRAS, color: 1, borde: TODO });
  celda(51, 52, 0, 3, 'Recibido por:', { negrita: true, a: 'i' });
  celda(51, 52, 3, 10, '', { borde: [0, 1, 0, 0] });
  celda(51, 52, 10, 14, 'Fecha recibido:', { negrita: true, a: 'i' });
  celda(51, 52, 14, 19, '', { borde: [0, 1, 0, 0] });
  celda(51, 52, 19, 22, 'Consecutivo:', { negrita: true, a: 'i' });
  celda(51, 52, 22, 29, '', { borde: [0, 1, 0, 0] });
  celda(53, 54, 0, 13, 'Elaborado Por: Profesional Junior Cadena de Abastecimiento', { borde: TODO });
  celda(53, 54, 15, 29, 'Aprobado Por: Director Corporativo Cadena de Abastecimiento', { borde: TODO });
  celda(53, 55, 13, 15, '', { borde: TODO });
  celda(54, 55, 0, 13, 'Revisado Por: Jefes Corporativos Compras Nacionales', { borde: TODO });
  celda(54, 55, 15, 29, 'Fecha de Aprobación: 2026-08-18', { borde: TODO });
  celda(57, 58, 8, 21, 'Todos los derechos reservados. FCV', {});

  return lienzo.bytes();
}
