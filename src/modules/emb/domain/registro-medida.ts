import { DatosBanco, DocumentoMedida, EstadoMedida, FormulaDescuento, Medida, SolicitudTercero, Tercero, TipoContrato, TipoDescuento } from './models/medida.model';

/** Estados en los que la medida sigue viva para efectos de prelación y de concurrencia. */
const VIGENTES: readonly EstadoMedida[] = ['EN_REVISION', 'NUEVO', 'EN_COLA', 'PENDIENTE_TERCERO', 'NO_LIQUIDAR'];

export function estaVigente(m: Medida): boolean {
  return VIGENTES.includes(m.estado);
}

/** Jerarquía legal (RULE-EMB-013): 1 alimentos; 2 retenciones salariales y libranzas; 3 embargos judiciales. */
export function nivelPrelacion(tipo: TipoDescuento): 1 | 2 | 3 {
  return tipo === 'ALIMENTOS' ? 1 : tipo === 'RETENCION' ? 2 : 3;
}

/** Orden de la cola: mayor jerarquía primero; entre iguales, el consecutivo más antiguo (RULE-EMB-001 y 013). */
export function compararPrelacion(a: Medida, b: Medida): number {
  const porNivel = nivelPrelacion(a.tipoDescuento) - nivelPrelacion(b.tipoDescuento);
  if (porNivel !== 0) return porNivel;
  return a.codigoTrazabilidad.localeCompare(b.codigoTrazabilidad) || Number(a.id) - Number(b.id);
}

/** A practicantes y aprendices no se les realiza descuento (RULE-EMB-099). */
export function sinDescuentoPorContrato(tipo: TipoContrato): boolean {
  return tipo === 'APRENDIZ' || tipo === 'PRACTICANTE';
}

/**
 * Estado con el que entra una medida nueva (RULE-EMB-098): «Pendiente por tercero» si el tercero aún no existe;
 * «En cola» si el colaborador ya tiene otra medida vigente; «Nuevo» en los demás casos.
 * Si conviven o se excluyen cuando no superan el 50 % queda pendiente (Q-EMB-034): por ahora toda concurrencia espera en cola.
 */
export function estadoInicial(terceroExiste: boolean, vigentesDelColaborador: readonly Medida[], fueraDeCorte = false): EstadoMedida {
  if (!terceroExiste) return 'PENDIENTE_TERCERO';
  // Si ya no alcanza el cierre de nómina del mes, también espera en cola hasta que la solicitud se reciba de nuevo (RULE-EMB-137).
  return vigentesDelColaborador.length > 0 || fueraDeCorte ? 'EN_COLA' : 'NUEVO';
}

/** La medida en cola que sigue: la de mayor jerarquía y, entre iguales, la más antigua (RULE-EMB-106 y 116). */
export function siguienteEnCola(medidas: readonly Medida[], cedula: string): Medida | null {
  const cola = medidas.filter((m) => m.cedula === cedula && m.estado === 'EN_COLA').sort(compararPrelacion);
  return cola[0] ?? null;
}

/** ¿Ya existe una medida con el mismo pagaré para el mismo colaborador y tercero? Es un reenvío, no una medida nueva (RULE-EMB-098, 106). */
export function esReenvio(medidas: readonly Medida[], cedula: string, terceroId: string | null, numeroPagare: string): boolean {
  const clave = numeroPagare.trim().toLowerCase();
  return medidas.some((m) => m.cedula === cedula && m.terceroId === terceroId && m.numeroPagare.trim().toLowerCase() === clave);
}

export interface BorradorMedida {
  cedula: string;
  terceroId: string | null;
  solicitudTercero: SolicitudTercero | null;
  numeroPagare: string;
  tipoDescuento: TipoDescuento | '';
  formula: FormulaDescuento | '';
  valor: number | null;
  limite: number | null;
  sinLimite: boolean;
  fechaRecepcion: string;
  bancoBeneficiario: string;
  cuentaBeneficiario: string;
  /** Embargo judicial y alimentos: datos que exige el archivo del Banco Agrario. */
  datosBanco: DatosBanco;
  /** PDF del documento recibido (simulado). */
  documento: DocumentoMedida | null;
}

export const DATOS_BANCO_VACIOS: DatosBanco = { radicado: '', demandanteTipoId: 'CC', demandanteId: '', demandanteApellidos: '', demandanteNombres: '' };

/** Errores de validación del registro por campo; vacío = válido. Mensajes listos para mostrar. */
export function validarBorrador(b: BorradorMedida, colaboradorExiste: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (!b.cedula.trim()) e['cedula'] = 'Indique la identificación del colaborador.';
  else if (!colaboradorExiste) e['cedula'] = 'El colaborador no existe en la base principal.';
  if (!b.terceroId && !b.solicitudTercero) e['tercero'] = 'Elija la entidad o el juzgado, o solicite su creación.';
  if (!b.numeroPagare.trim()) e['numeroPagare'] = 'El número de proceso o pagaré es obligatorio.';
  if (!b.tipoDescuento) e['tipoDescuento'] = 'Elija el tipo de descuento.';
  if (!b.formula) e['formula'] = 'Elija cómo se calcula la cuota.';
  if (b.formula && b.formula !== 'QUINTA_PARTE') {
    if (b.valor === null || b.valor <= 0) e['valor'] = 'Indique un valor mayor que cero.';
    else if (b.formula === 'PORCENTAJE' && b.valor > 100) e['valor'] = 'El porcentaje no puede superar 100.';
  }
  if (!b.sinLimite && b.limite !== null && b.limite <= 0) e['limite'] = 'El límite debe ser mayor que cero o marque «Sin límite».';
  if (!b.fechaRecepcion) e['fechaRecepcion'] = 'La fecha de recepción real es obligatoria.';
  if (b.tipoDescuento === 'ALIMENTOS') {
    if (!b.bancoBeneficiario.trim()) e['banco'] = 'En alimentos se requiere el banco del beneficiario.';
    if (!/^\d{4,20}$/.test(b.cuentaBeneficiario.trim())) e['cuenta'] = 'En alimentos se requiere el número de cuenta del beneficiario (solo dígitos).';
  }
  if (!b.documento) e['documento'] = 'Adjunte el PDF del documento recibido.';
  if (b.tipoDescuento === 'EMBARGO_JUDICIAL' || b.tipoDescuento === 'ALIMENTOS') {
    const d = b.datosBanco;
    if (!/^\d{23}$/.test(d.radicado.trim())) e['radicado'] = 'El radicado del proceso lleva 23 dígitos.';
    if (!d.demandanteId.trim()) e['demandanteId'] = 'Indique la identificación del demandante.';
    if (!d.demandanteApellidos.trim()) e['demandanteApellidos'] = 'Indique los apellidos del demandante.';
    if (!d.demandanteNombres.trim()) e['demandanteNombres'] = 'Indique los nombres del demandante.';
  }
  return e;
}

const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const soloDigitos = (t: string) => t.replace(/\D/g, '');

/** Tercero del maestro con el mismo NIT (sin dígito de verificación) o el mismo nombre: evita pedir dos veces el mismo tercero. */
export function terceroExistente(terceros: readonly Tercero[], nombre: string, nit: string): Tercero | null {
  const n = normalizar(nombre);
  const base = soloDigitos(nit.split('-')[0]);
  return terceros.find((t) => (n && normalizar(t.nombre) === n) || (base.length >= 6 && soloDigitos(t.nit.split('-')[0]) === base)) ?? null;
}

/** Errores de la solicitud de creación de tercero por campo; vacío = válida. */
export function validarSolicitudTercero(s: SolicitudTercero, terceros: readonly Tercero[]): Record<string, string> {
  const e: Record<string, string> = {};
  if (!s.nombre.trim()) e['nombre'] = 'Indique el nombre del tercero.';
  if (s.nit.trim() && !/^\d{6,12}(-\d)?$/.test(s.nit.trim())) e['nit'] = 'El NIT lleva solo dígitos, con guion y dígito de verificación si lo conoce.';
  const igual = terceroExistente(terceros, s.nombre, s.nit);
  if (igual && !e['nombre']) e['nombre'] = `Ya existe en el maestro: «${igual.nombre}». Elíjalo de la lista.`;
  return e;
}
