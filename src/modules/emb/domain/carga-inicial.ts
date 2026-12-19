import { Colaborador, EstadoMedida, ETIQUETA_TIPO, FormulaDescuento, Medida, Tercero, TipoDescuento } from './models/medida.model';
import { compararPrelacion, estaVigente } from './registro-medida';

/**
 * Carga inicial de las medidas vigentes desde el histórico (WI-053, RM-EMB-007). Se carga el libro de Excel del
 * histórico («EMBARGOS, DESCUENTOS Y LEVANTAMIENTOS»), hoja `EMBARGOS`: un registro por mes y medida. Se consolida por
 * medida (colaborador + entidad + datos de la deuda), se toma el último registro y se valida contra la base principal y el
 * maestro de terceros. Cada medida recibe un consecutivo y un código de trazabilidad nuevos (RULE-EMB-105).
 */
export const HOJA_HISTORICO = 'EMBARGOS';

export interface ErrorCarga {
  /** Fila de la hoja (la 1 es el encabezado). */
  fila: number;
  mensaje: string;
}

export interface AvisoCarga {
  fila: number;
  mensaje: string;
}

/** Una medida leída de la hoja, tal como viene, con el resultado de validarla (para mostrarla en la tabla). */
export interface RegistroCarga {
  fila: number;
  cedula: string;
  entidad: string;
  tipo: string;
  calculo: string;
  limite: string;
  fecha: string;
  resultado: 'VALIDA' | 'RECHAZADA';
  /** Motivo del rechazo, o avisos de una medida válida. */
  detalle: string;
}

export interface ContextoCarga {
  colaboradores: readonly Colaborador[];
  terceros: readonly Tercero[];
  existentes: readonly Medida[];
}

export interface ResultadoCarga {
  /** Error general del archivo (hoja o encabezado inválidos, o sin filas). */
  errorArchivo: string | null;
  medidas: Medida[];
  errores: ErrorCarga[];
  avisos: AvisoCarga[];
  /** Todas las medidas de la hoja, válidas o no, en el orden del archivo. */
  registros: RegistroCarga[];
  /** Observaciones generales de la carga (no son de una fila). */
  notas: string[];
  /** Medidas distintas encontradas en la hoja. */
  totalFilas: number;
  /** Registros mensuales leídos de la hoja. */
  filasLeidas: number;
}

/** Texto sin tildes, en mayúsculas y con espacios simples, para comparar encabezados y valores. */
export const normalizar = (s: unknown): string =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

/** Número en formato colombiano o simple: «$8.000.000», «1.094.295,50», «8000000». Null si no es un número. */
export function numeroCo(texto: string): number | null {
  let s = texto.replace(/[$\s]/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const punto = s.lastIndexOf('.');
  const coma = s.lastIndexOf(',');
  if (punto >= 0 && coma >= 0) s = punto > coma ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (coma >= 0) s = /,\d{3}$/.test(s) && s.split(',').length > 1 && !/,\d{1,2}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (punto >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function fechaIso(texto: string): string | null {
  const t = texto.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return Number.isNaN(Date.parse(t)) ? null : t;
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(t);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

function tipoDe(...textos: string[]): TipoDescuento | 'NO_EMBARGO' | null {
  for (const t of textos.map(normalizar)) {
    if (t.includes('ALIMENT')) return 'ALIMENTOS';
    if (t.includes('RETENCION')) return 'RETENCION';
    if (t.includes('EMBARGO') || t.includes('JUDIC')) return 'EMBARGO_JUDICIAL';
    if (t.includes('LIBRANZA') || t.includes('COOPERATIVA')) return 'NO_EMBARGO';
  }
  return null;
}

/** Cuando «TIPO DE DESCUENTO» viene vacío, se infiere del texto del oficio que el histórico copia en «EMBARGOS SALARIOS, RETENCIONES, ETC.». */
function tipoDelOficio(texto: string): TipoDescuento | null {
  const t = normalizar(texto);
  if (t.includes('ALIMENT')) return 'ALIMENTOS';
  if (t.includes('EMBARGO')) return 'EMBARGO_JUDICIAL';
  if (/RETEN|DESCONT|DEDUCIR|DESCUENT/.test(t)) return 'RETENCION';
  return null;
}

/** La columna «TIPO» del histórico mezcla porcentajes (0.5, 50%), «QUINTA» y cuotas fijas escritas a mano. */
function formulaDe(texto: string): { formula: FormulaDescuento; valor: number | null } | null {
  const t = normalizar(texto);
  if (!t) return null;
  if (t.includes('QUINTA')) return { formula: 'QUINTA_PARTE', valor: null };
  if (t.includes('CUOTA')) {
    const m = /\$?\s*\d[\d.,]*/.exec(t.replace(/CUOTA\s+(FIJA|MENSUAL)?/, ''));
    const v = m ? numeroCo(m[0]) : null;
    return v !== null && v > 0 ? { formula: 'CUOTA_FIJA', valor: v } : null;
  }
  const pct = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(t);
  if (pct) {
    const v = numeroCo(pct[1]);
    return v !== null && v > 0 && v <= 100 ? { formula: 'PORCENTAJE', valor: v } : null;
  }
  const n = /^\d+(?:[.,]\d+)?$/.test(t) ? numeroCo(t) : null;
  if (n === null || n <= 0) return null;
  if (n <= 1) return { formula: 'PORCENTAJE', valor: Math.round(n * 10_000) / 100 };
  return n <= 100 ? { formula: 'PORCENTAJE', valor: n } : null;
}

const IDENTIDAD = (s: string) => normalizar(s).replace(/[^A-Z0-9 ]/g, '');

function buscarTercero(terceros: readonly Tercero[], nombre: string): Tercero | undefined {
  const n = IDENTIDAD(nombre);
  if (!n) return undefined;
  return (
    terceros.find((t) => IDENTIDAD(t.nombre) === n) ??
    terceros.find((t) => n.length >= 8 && (IDENTIDAD(t.nombre).includes(n) || n.includes(IDENTIDAD(t.nombre))))
  );
}

interface Columnas {
  cedula: number; entidad: number; fecha: number;
  limite: number; tipoDescuento: number; tipo: number; clase: number; deuda: number; estadoEmpleado: number;
}

function ubicarEncabezado(filas: string[][]): { fila: number; col: Columnas } | null {
  for (let i = 0; i < Math.min(filas.length, 10); i++) {
    const h = filas[i].map(normalizar);
    const idx = (f: (x: string) => boolean) => h.findIndex(f);
    const col: Columnas = {
      cedula: idx((x) => x === 'CEDULA'),
      entidad: idx((x) => x.startsWith('NOMBRE COOPERATIVA O JUZGADO')),
      fecha: idx((x) => x.startsWith('FECHA DE RECEPCION')),
      limite: idx((x) => x === 'LIMITE DE LA MEDIDA'),
      tipoDescuento: idx((x) => x === 'TIPO DE DESCUENTO'),
      tipo: idx((x) => x === 'TIPO'),
      clase: idx((x) => x.startsWith('EMBARGOS SALARIOS')),
      deuda: idx((x) => x.startsWith('DATOS DE LA DEUDA')),
      estadoEmpleado: idx((x) => x === 'ESTADO EMPLEADO'),
    };
    if (col.cedula >= 0 && col.entidad >= 0 && col.fecha >= 0) return { fila: i, col };
  }
  return null;
}

export function prepararCarga(filas: string[][], ctx: ContextoCarga, ahora = new Date()): ResultadoCarga {
  const vacio = (errorArchivo: string): ResultadoCarga => ({ errorArchivo, medidas: [], errores: [], avisos: [], registros: [], notas: [], totalFilas: 0, filasLeidas: 0 });
  const enc = ubicarEncabezado(filas);
  if (!enc) return vacio('La hoja no tiene el encabezado del histórico (columnas CÉDULA, NOMBRE COOPERATIVA O JUZGADO y FECHA DE RECEPCIÓN DE DOCUMENTO).');
  const { col } = enc;
  const dato = (celdas: string[], i: number) => (i >= 0 ? (celdas[i] ?? '').trim() : '');

  // Consolidación: un registro mensual por medida; manda el último.
  const grupos = new Map<string, { fila: number; celdas: string[]; veces: number }>();
  let filasLeidas = 0;
  for (let i = enc.fila + 1; i < filas.length; i++) {
    const celdas = filas[i] ?? [];
    const ced = dato(celdas, col.cedula);
    const ent = dato(celdas, col.entidad);
    if (!ced && !ent) continue;
    filasLeidas++;
    const clave = `${ced}|${IDENTIDAD(ent)}|${IDENTIDAD(dato(celdas, col.deuda))}`;
    const previo = grupos.get(clave);
    grupos.set(clave, { fila: i + 1, celdas, veces: (previo?.veces ?? 0) + 1 });
  }
  if (grupos.size === 0) return vacio('La hoja no trae registros de medidas.');

  const errores: ErrorCarga[] = [];
  const avisos: AvisoCarga[] = [];
  const medidas: Medida[] = [];
  const notas: string[] = [];
  const registros: RegistroCarga[] = [];
  const existentes = new Set(ctx.existentes.map((m) => `${m.cedula}|${m.terceroId}|${IDENTIDAD(m.numeroPagare)}`));
  const radicacion = ahora.toISOString().slice(0, 19);
  let consecutivo = ctx.existentes.length;
  const filaDe = new Map<string, number>();
  let sinCuenta = 0;
  let sinLimite = 0;
  let tipoInferido = 0;

  for (const { fila, celdas, veces } of [...grupos.values()].sort((a, b) => a.fila - b.fila)) {
    const fallos: string[] = [];
    const reg: RegistroCarga = {
      fila, cedula: dato(celdas, col.cedula), entidad: dato(celdas, col.entidad), tipo: dato(celdas, col.tipoDescuento),
      calculo: dato(celdas, col.tipo), limite: dato(celdas, col.limite), fecha: dato(celdas, col.fecha), resultado: 'VALIDA', detalle: '',
    };
    registros.push(reg);
    const cedula = dato(celdas, col.cedula);
    const colaborador = ctx.colaboradores.find((c) => c.cedula === cedula);
    if (!cedula) fallos.push('Falta la cédula.');
    else if (!colaborador) fallos.push('El colaborador no existe en la base principal.');

    const nombreEntidad = dato(celdas, col.entidad);
    const tercero = buscarTercero(ctx.terceros, nombreEntidad);
    if (!nombreEntidad) fallos.push('Falta la entidad.');
    else if (!tercero) fallos.push('La entidad no está en el maestro de terceros: solicite su creación a Contabilidad.');

    const deuda = dato(celdas, col.deuda);
    if (!deuda) fallos.push('Faltan los datos de la deuda (número de proceso o pagaré).');

    let tipo = tipoDe(dato(celdas, col.tipoDescuento));
    let inferido = false;
    if (!tipo) {
      tipo = tipoDe(dato(celdas, col.clase)) ?? tipoDelOficio(dato(celdas, col.clase));
      inferido = tipo !== null && tipo !== 'NO_EMBARGO';
    }
    if (tipo === 'NO_EMBARGO') fallos.push('Es una libranza o cooperativa, no un embargo ni retención: no se carga.');
    else if (!tipo) fallos.push('No se reconoce el tipo de descuento (alimentos, retención salarial o embargo judicial).');

    const f = formulaDe(dato(celdas, col.tipo));
    if (!f) fallos.push('No se reconoce la forma de cálculo de la columna TIPO (porcentaje, quinta parte o cuota fija).');

    const fecha = fechaIso(dato(celdas, col.fecha));
    if (!fecha) fallos.push('La fecha de recepción no es válida.');

    const estadoEmp = normalizar(dato(celdas, col.estadoEmpleado));
    if (estadoEmp.includes('LIQUIDADO') || estadoEmp.includes('NINGUNA BASE') || estadoEmp.includes('NIGUNA BASE')) fallos.push('El colaborador figura liquidado o fuera de la base: no se carga.');

    const limTxt = dato(celdas, col.limite);
    const limiteN = limTxt ? numeroCo(limTxt) : null;
    if (limTxt && (limiteN === null || limiteN <= 0)) avisos.push({ fila, mensaje: 'El límite no es numérico: la medida se carga sin límite.' });

    if (colaborador && tercero && deuda) {
      const clave = `${colaborador.cedula}|${tercero.id}|${IDENTIDAD(deuda)}`;
      if (existentes.has(clave)) fallos.push('Ya existe una medida con esos datos de deuda para el colaborador y la entidad (reenvío).');
      else existentes.add(clave);
    }

    if (fallos.length > 0 || !colaborador || !tercero || !tipo || tipo === 'NO_EMBARGO' || !f || !fecha) {
      errores.push({ fila, mensaje: fallos.join(' ') });
      reg.resultado = 'RECHAZADA';
      reg.detalle = fallos.join(' ');
      continue;
    }

    reg.tipo = ETIQUETA_TIPO[tipo];
    reg.fecha = fecha;
    const estado: EstadoMedida = estadoEmp.includes('EN COLA') ? 'EN_COLA' : 'NUEVO';
    const limite = limiteN !== null && limiteN > 0 ? limiteN : null;
    if (limite === null) sinLimite++;
    if (tipo === 'ALIMENTOS') sinCuenta++;
    if (inferido) tipoInferido++;
    if (!colaborador.activo) avisos.push({ fila, mensaje: 'El colaborador está retirado y la medida se carga vigente; revise si debe levantarse.' });
    if (veces > 1) avisos.push({ fila, mensaje: `Se consolidaron ${veces} registros mensuales; se tomó el último.` });
    consecutivo++;
    const id = `EMB-${String(consecutivo).padStart(4, '0')}`;
    filaDe.set(id, fila);
    medidas.push({
      id,
      codigoTrazabilidad: `${fecha}T00:00:${String(consecutivo % 60).padStart(2, '0')}`,
      cedula: colaborador.cedula,
      nombreColaborador: `${colaborador.nombres} ${colaborador.apellidos}`,
      tipoContrato: colaborador.tipoContrato,
      terceroId: tercero.id,
      numeroPagare: deuda,
      tipoDescuento: tipo,
      formula: f.formula,
      valor: f.valor,
      limite,
      saldo: limite,
      afectaPrestaciones: false,
      estado,
      fechaRecepcion: fecha,
      fechaRadicacion: radicacion,
      observaciones: 'Cargada desde el histórico (hoja EMBARGOS).',
      revision: { fecha: radicacion, usuario: 'Carga inicial', observaciones: 'Migrada del histórico.' },
    });
  }

  // Un colaborador descuenta una sola medida a la vez: la de mayor prelación y antigüedad; las demás esperan en cola.
  const porColaborador = new Map<string, Medida[]>();
  for (const m of [...ctx.existentes, ...medidas].filter((x) => x.estado === 'NUEVO' && estaVigente(x))) {
    porColaborador.set(m.cedula, [...(porColaborador.get(m.cedula) ?? []), m]);
  }
  for (const grupo of porColaborador.values()) {
    if (grupo.length < 2) continue;
    const [primera, ...resto] = [...grupo].sort(compararPrelacion);
    for (const m of resto) {
      const nueva = medidas.find((x) => x.id === m.id);
      if (!nueva) continue; // una ya existente no se toca
      nueva.estado = 'EN_COLA';
      avisos.push({ fila: filaDe.get(nueva.id) ?? 0, mensaje: `Pasó a «En cola»: el colaborador ya tiene la medida ${primera.id} descontando.` });
    }
  }

  for (const a of avisos) {
    const r = registros.find((x) => x.fila === a.fila);
    if (r) r.detalle = r.detalle ? `${r.detalle} ${a.mensaje}` : a.mensaje;
  }
  if (medidas.length > 0) notas.push('El histórico no trae el saldo de cada medida: se carga igual al límite. Ajústelo con el primer cierre o con una novedad de modificación.');
  if (tipoInferido > 0) notas.push(`${tipoInferido} medidas no traen el tipo de descuento: se dedujo del texto del oficio. Confírmelo antes de liquidar.`);
  if (sinLimite > 0) notas.push(`${sinLimite} medidas se cargan sin límite.`);
  if (sinCuenta > 0) notas.push(`${sinCuenta} medidas de alimentos quedan sin cuenta del beneficiario (el histórico la trae como texto libre): complétela antes de generar el pago.`);
  if (medidas.length > 0) notas.push('No se cruzó con la hoja LEVANTAMIENTOS: revise que las medidas cargadas no hayan sido levantadas.');
  return { errorArchivo: null, medidas, errores, avisos, registros, notas, totalFilas: grupos.size, filasLeidas };
}
