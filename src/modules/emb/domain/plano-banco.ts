import { CODIGO_TIPO_ID_BANCO, CONSIGNANTE_DEMO, OFICINA_ORIGEN_BANCO } from './parametros';
import { LineaLiquidacion } from './liquidacion';
import { Colaborador, Medida, Tercero } from './models/medida.model';

/**
 * Archivo plano del Banco Agrario para depósitos judiciales (WI-055, RM-EMB-006, CAP-EMB-17 y 18). Ancho fijo de 200
 * caracteres: una cabecera con el consignante y el total, y una línea por depósito. Antes de generarlo corre el semáforo de
 * errores, que bloquea en lugar de truncar como hace la macro (RULE-EMB-044).
 */
export interface ErrorPlano {
  medidaId: string;
  colaborador: string;
  campo: string;
  mensaje: string;
}

export interface RegistroPlano {
  consecutivo: number;
  medidaId: string;
  colaborador: string;
  juzgado: string;
  concepto: string;
  expediente: string;
  proceso: string;
  cuentaJudicial: string;
  cuentaAhorros: string;
  valor: number;
  demandante: string;
  demandado: string;
}

export interface Consignante {
  tipoId: keyof typeof CODIGO_TIPO_ID_BANCO;
  identificacion: string;
  apellidos: string;
  nombres: string;
}

export interface ResultadoPlano {
  errores: ErrorPlano[];
  registros: RegistroPlano[];
  /** Vacío mientras haya errores: el semáforo no deja descargar. */
  txt: string;
  nombreArchivo: string;
  total: number;
}

/** Concepto del banco: 1 depósitos judiciales, 6 cuotas alimentarias. Las retenciones no van en este archivo (RULE-EMB-041). */
export const CONCEPTO_BANCO = { EMBARGO_JUDICIAL: '1', ALIMENTOS: '6' } as const;

/** Mayúsculas, sin tildes ni diéresis, Ñ→N, sin puntos, comas ni caracteres especiales (RULE-EMB-043 y 073). */
export const sanitizarNombre = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Los 5 dígitos que siguen al año en el radicado de 23 dígitos, sin ceros a la izquierda (RULE-EMB-094 y 146; falta confirmar desde qué mes con el banco, Q-EMB-097). */
export const expedienteDe = (radicado: string): string => radicado.slice(16, 21).replace(/^0+(?=\d)/, '');

const soloDigitos = (s: string) => /^\d+$/.test(s);
const izq = (s: string, n: number) => s.padStart(n, '0');
const der = (s: string, n: number) => s.padEnd(n, ' ');
const AAAAMMDD = (f: Date) => `${f.getFullYear()}${String(f.getMonth() + 1).padStart(2, '0')}${String(f.getDate()).padStart(2, '0')}`;

function poner(linea: string[], desde: number, texto: string): void {
  for (let i = 0; i < texto.length; i++) linea[desde - 1 + i] = texto[i];
}

export function construirPlano(
  lineas: readonly LineaLiquidacion[],
  medidas: readonly Medida[],
  colaboradores: readonly Colaborador[],
  terceros: readonly Tercero[],
  fecha: Date,
  consecutivoArchivo = 1,
  consignante: Consignante = CONSIGNANTE_DEMO,
): ResultadoPlano {
  const errores: ErrorPlano[] = [];
  const registros: RegistroPlano[] = [];
  const detalle: string[] = [];
  const f = AAAAMMDD(fecha);
  const idConsignante = consignante.identificacion;

  // Solo lo que se descuenta efectivamente por embargo judicial o alimentos; sin filas en blanco (RULE-EMB-041).
  const aplicables = lineas
    .filter((l) => l.descuento > 0)
    .map((l) => ({ l, m: medidas.find((x) => x.id === l.medidaId) }))
    .filter((x): x is { l: LineaLiquidacion; m: Medida } => !!x.m && (x.m.tipoDescuento === 'EMBARGO_JUDICIAL' || x.m.tipoDescuento === 'ALIMENTOS'));

  for (const { l, m } of aplicables) {
    const col = colaboradores.find((c) => c.cedula === m.cedula);
    const ter = terceros.find((t) => t.id === m.terceroId);
    const d = m.datosBanco;
    const falla = (campo: string, mensaje: string) => errores.push({ medidaId: m.id, colaborador: m.nombreColaborador, campo, mensaje });
    const cuentaJudicial = ter?.cuentaJudicial ?? '';
    const destino = ter?.oficinaDestino ?? '';
    const radicado = d?.radicado ?? '';
    const cuentaAhorros = m.tipoDescuento === 'ALIMENTOS' ? (m.cuentaBeneficiario?.numeroCuenta ?? '').replace(/\s/g, '') : '0';
    const demandanteApe = sanitizarNombre(d?.demandanteApellidos ?? '');
    const demandanteNom = sanitizarNombre(d?.demandanteNombres ?? '');
    const demandadoApe = sanitizarNombre(col?.apellidos ?? '');
    const demandadoNom = sanitizarNombre(col?.nombres ?? '');

    if (!ter) falla('Juzgado', 'La medida no tiene entidad en el maestro de terceros.');
    if (!/^\d{11,12}$/.test(cuentaJudicial)) falla('Cuenta judicial', 'Falta o no tiene 11 o 12 dígitos (se toma del maestro de terceros).');
    if (!/^\d{4}$/.test(destino)) falla('Oficina de destino', 'Falta o no tiene 4 dígitos (se toma del maestro de terceros).');
    if (!/^\d{23}$/.test(radicado)) falla('Radicado', 'El radicado del proceso debe tener 23 dígitos.');
    if (!soloDigitos(cuentaAhorros) || cuentaAhorros.length > 12) falla('Cuenta de ahorros', 'La cuenta del beneficiario debe ser numérica, de máximo 12 dígitos.');
    if (m.tipoDescuento === 'ALIMENTOS' && (cuentaAhorros === '' || cuentaAhorros === '0')) falla('Cuenta de ahorros', 'Alimentos: falta la cuenta del beneficiario.');
    if (!(l.descuento > 0)) falla('Valor', 'El valor del depósito debe ser mayor que cero.');
    if (!d || !soloDigitos(d.demandanteId) || d.demandanteId.length > 11) falla('Identificación del demandante', 'Falta o no es numérica de máximo 11 dígitos.');
    if (!demandanteApe || !demandanteNom) falla('Demandante', 'Faltan los apellidos o los nombres del demandante.');
    if (demandanteApe.length > 20 || demandanteNom.length > 20) falla('Demandante', 'Apellidos o nombres superan los 20 caracteres que admite el banco.');
    if (!col || !soloDigitos(col.cedula) || col.cedula.length > 11) falla('Identificación del demandado', 'La cédula del colaborador debe ser numérica de máximo 11 dígitos.');
    if (!demandadoApe || !demandadoNom) falla('Demandado', 'Faltan los apellidos o los nombres del colaborador.');
    if (demandadoApe.length > 20 || demandadoNom.length > 20) falla('Demandado', 'Apellidos o nombres del colaborador superan los 20 caracteres que admite el banco.');
    if (errores.some((e) => e.medidaId === m.id)) continue;

    const consecutivo = registros.length + 1;
    const concepto = CONCEPTO_BANCO[m.tipoDescuento as keyof typeof CONCEPTO_BANCO];
    const expediente = expedienteDe(radicado);
    const linea = Array<string>(200).fill(' ');
    poner(linea, 1, izq(String(consecutivo), 6));
    poner(linea, 7, f);
    poner(linea, 15, izq(OFICINA_ORIGEN_BANCO, 4));
    poner(linea, 19, izq(destino, 4));
    poner(linea, 23, concepto);
    poner(linea, 24, izq(expediente, 10));
    poner(linea, 34, izq(cuentaJudicial, 12));
    poner(linea, 46, izq(cuentaAhorros, 12));
    poner(linea, 58, l.descuento.toFixed(2).padStart(16, ' '));
    poner(linea, 74, CODIGO_TIPO_ID_BANCO[d!.demandanteTipoId]);
    poner(linea, 75, izq(d!.demandanteId, 11));
    poner(linea, 86, CODIGO_TIPO_ID_BANCO.CC);
    poner(linea, 87, izq(col!.cedula, 11));
    poner(linea, 98, der(demandanteApe, 20));
    poner(linea, 118, der(demandanteNom, 20));
    poner(linea, 138, der(demandadoApe, 20));
    poner(linea, 158, der(demandadoNom, 20));
    poner(linea, 178, izq(radicado, 23));
    detalle.push(linea.join(''));
    registros.push({
      consecutivo, medidaId: m.id, colaborador: m.nombreColaborador, juzgado: ter!.nombre, concepto, expediente, proceso: radicado,
      cuentaJudicial, cuentaAhorros, valor: l.descuento, demandante: `${demandanteApe} ${demandanteNom}`, demandado: `${demandadoApe} ${demandadoNom}`,
    });
  }

  const cabecera = Array<string>(200).fill(' ');
  poner(cabecera, 24, izq(String(registros.length), 10));
  poner(cabecera, 74, CODIGO_TIPO_ID_BANCO[consignante.tipoId]);
  poner(cabecera, 76, der(idConsignante, 10));
  poner(cabecera, 98, der(sanitizarNombre(consignante.apellidos).slice(0, 20), 20));
  poner(cabecera, 118, der(sanitizarNombre(consignante.nombres).slice(0, 20), 20));
  return {
    errores,
    registros,
    txt: errores.length === 0 && registros.length > 0 ? [cabecera.join(''), ...detalle].join('\r\n') + '\r\n' : '',
    nombreArchivo: `GD${f}${izq(idConsignante, 11)}_${izq(String(consecutivoArchivo), 2)}.txt`,
    total: registros.reduce((t, r) => t + r.valor, 0),
  };
}
