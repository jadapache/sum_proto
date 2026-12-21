import { Colaborador, ETIQUETA_TIPO, Medida } from './models/medida.model';
import { COPIA_NOTIFICACION, DIAS_PLAZO_LEVANTAMIENTO } from './parametros';
import { estaVigente } from './registro-medida';

/**
 * Notificación al colaborador y revisión de calidad previa a liquidar (WI-052, CAP-EMB-04 y 05).
 * La notificación sale del sistema con vista previa y deja fecha, hora, usuario y soporte (RULE-EMB-016); las novedades
 * posteriores no se notifican (RULE-EMB-022). La medida no se liquida hasta que la profesional de nómina aprueba la revisión.
 */
export interface CorreoNotificacion {
  para: string;
  cc: string[];
  asunto: string;
  apertura: string[];
  encabezados: string[];
  /** Una sola fila: la medida que se notifica. */
  fila: string[];
  cierre: string[];
  /** Nombre del PDF del oficio que se adjunta. */
  adjunto: string;
  avisoLegal: string;
  /** Versión en texto plano, que se guarda como soporte del envío. */
  cuerpo: string;
}

export const ASUNTO_NOTIFICACION = 'NOTIFICACIÓN DE EMBARGO Y/O RETENCIÓN SALARIAL NOMINA';

export const ENCABEZADOS_NOTIFICACION = [
  'AÑO',
  'MES',
  'EMPRESA A LA CUAL SE ENCUENTRA VINCULADO EL COLABORADOR',
  'ESTADO EMPLEADO',
  'CÉDULA',
  'NOMBRE Y APELLIDOS',
  'NOMBRE COOPERATIVA O JUZGADO',
  'LÍMITE DE LA MEDIDA',
  'TIPO DE DESCUENTO',
  'TIPO EMBARGOS SALARIOS, RETENCIONES, ETC.',
  'FECHA DE RECEPCIÓN DE DOCUMENTO',
];

const AVISO_LEGAL =
  'AVISO LEGAL: La Privacidad y la Confidencialidad de la información aquí suministrada contienen datos personales los cuales están protegidos por la Constitución Nacional artículo 15, Ley 23 de 1981 artículo 34, Resolución 1995 de 1999 artículo 14, Ley 1581 de 2012 y el decreto 1377 de 2013. Esta información se suministra por previa autorización de su titular por lo que se advierte las consecuencias jurídicas al uso y/o tratamiento diferente que se le dé. Al recibir la información adquiere la obligación de protegerla, guardar y mantener el secreto de los datos de carácter personal que su titular ha autorizado entregar. Está prohibida la retención, grabación, utilización, aprovechamiento o divulgación con cualquier propósito. Si por error recibe este mensaje, por favor destruya su contenido y avise a su remitente.';

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

/** Los valores del correo van como en el formato actual: $8,000,000. */
const pesos = (n: number) => '$' + n.toLocaleString('en-US');

/** AAAA-MM-DD a DD/MM/AAAA. */
const fechaCorta = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`;

function calculo(m: Medida): string {
  if (m.formula === 'PORCENTAJE') return `${m.valor}% del valor base de cálculo`;
  if (m.formula === 'CUOTA_FIJA') return `Cuota fija de ${pesos(m.valor ?? 0)}`;
  return 'Quinta parte';
}

/** Nombre del PDF adjunto: tipo, colaborador y entidad, como se nombra hoy (por ejemplo «EMBARGO JUDICIAL-NOMBRE-JUZGADO.pdf»). */
export function nombreAdjunto(m: Medida, entidad: string): string {
  return `${ETIQUETA_TIPO[m.tipoDescuento].toUpperCase()}-${m.nombreColaborador.toUpperCase()}-${entidad.toUpperCase()}.pdf`;
}

/** Fecha límite en el formato del correo: «25 DE SEPTIEMBRE DEL 2026». */
export function fechaLimiteTexto(envio: Date, dias = DIAS_PLAZO_LEVANTAMIENTO): string {
  const f = new Date(envio.getTime() + dias * 86_400_000);
  return `${f.getDate()} DE ${MESES[f.getMonth()]} DEL ${f.getFullYear()}`;
}

/**
 * Correo de notificación al colaborador, en el formato que hoy envía la profesional de nómina (RULE-EMB-016 y 110):
 * saludo, párrafo de aviso, tabla de una fila con los datos de la medida, plazo para allegar el levantamiento y aviso legal.
 * `entidad` es el nombre del juzgado o la cooperativa.
 */
export function construirCorreo(m: Medida, c: Colaborador, entidad: string, envio = new Date()): CorreoNotificacion {
  const estadoEmpleado = (c.activo ? 'ACTIVO' : 'RETIRADO') + (m.estado === 'EN_COLA' ? '-EN COLA' : '');
  const fila = [
    String(envio.getFullYear()),
    MESES[envio.getMonth()],
    c.empresa ?? '',
    estadoEmpleado,
    c.cedula,
    `${c.nombres} ${c.apellidos}`.toUpperCase(),
    entidad.toUpperCase(),
    m.limite === null ? 'SIN LÍMITE' : pesos(m.limite),
    ETIQUETA_TIPO[m.tipoDescuento].toUpperCase(),
    calculo(m),
    fechaCorta(m.fechaRecepcion),
  ];
  const apertura = [
    'Buen día respetado(a) colaborador(a):',
    'Reciba un cordial saludo,',
    'De manera atenta me permito comunicarle que conforme a la siguiente información le será descontado una vez sea posible y hasta el límite de la medida el valor descrito a continuación:',
  ];
  const cierre = [
    `No obstante, si usted considera que esta orden de descuento no debe aplicarse debido a que la obligación no se encuentra en mora o no está conforme a la realidad, usted podrá allegar documento (orden de levantamiento de la medida) expedido por la entidad respectiva a la oficina de Dirección de Relaciones Laborales o a través de este correo electrónico; la fecha límite de recepción del mencionado documento es el día ${fechaLimiteTexto(envio)}.`,
    'Quedo atenta.',
    '"La información remitida se suministra única y exclusivamente para los fines solicitados y por lo tanto no podrá ser utilizada, divulgada o compartida con terceros para trámites o finalidades distintos al indicado"',
    'Cordialmente,',
  ];
  const adjunto = nombreAdjunto(m, entidad);
  const cuerpo = [
    ...apertura,
    ENCABEZADOS_NOTIFICACION.map((h, i) => `${h}: ${fila[i]}`).join('\n'),
    ...cierre,
    AVISO_LEGAL,
    `Adjunto: ${adjunto}`,
  ].join('\n\n');
  return { para: c.correo ?? '', cc: [...COPIA_NOTIFICACION], asunto: ASUNTO_NOTIFICACION, apertura, encabezados: ENCABEZADOS_NOTIFICACION, fila, cierre, adjunto, avisoLegal: AVISO_LEGAL, cuerpo };
}

export function validarNotificacion(m: Medida, c: Colaborador | null): string | null {
  if (!estaVigente(m)) return 'La medida ya no está vigente: no se notifica.';
  if (m.notificacion) return `Ya se notificó el ${m.notificacion.fecha.replace('T', ' ')}.`;
  if (!c?.correo) return 'El colaborador no tiene correo institucional registrado.';
  return null;
}

/** Puntos que la profesional verifica contra el oficio antes de aprobar (la cuenta solo en alimentos). */
export function criteriosRevision(m: Medida): string[] {
  const base = [
    'El colaborador y su contrato coinciden con la base principal.',
    'La entidad y el número de proceso o pagaré coinciden con el oficio.',
    'La forma de cálculo, el valor y el límite coinciden con el oficio.',
    'La prelación y el estado inicial son los correctos.',
  ];
  return m.cuentaBeneficiario ? [...base, 'La cuenta del beneficiario está verificada.'] : base;
}

export function validarRevision(m: Medida, confirmados: readonly string[]): string | null {
  if (!estaVigente(m)) return 'La medida ya no está vigente: no se revisa.';
  if (m.revision) return 'La revisión ya está aprobada.';
  if (!m.notificacion) return 'Primero se notifica al colaborador.';
  const faltan = criteriosRevision(m).filter((c) => !confirmados.includes(c));
  return faltan.length > 0 ? 'Confirme todos los puntos de la revisión.' : null;
}

/** Trámite de la medida antes de liquidar. */
export type Tramite = 'SIN_NOTIFICAR' | 'EN_REVISION' | 'REVISADA';

export function tramiteDe(m: Medida): Tramite {
  return m.revision ? 'REVISADA' : m.notificacion ? 'EN_REVISION' : 'SIN_NOTIFICAR';
}

export const ETIQUETA_TRAMITE: Record<Tramite, string> = {
  SIN_NOTIFICAR: 'Sin notificar',
  EN_REVISION: 'Notificada · en revisión',
  REVISADA: 'Revisada',
};
