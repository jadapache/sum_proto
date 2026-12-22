import { Medida } from './models/medida.model';
import { estaVigente } from './registro-medida';

/**
 * Novedades sobre una medida ya registrada (WI-051, CAP-EMB-06 y 09).
 * La «nueva recepción» deja en la bitácora que la solicitud volvió a llegar y, si la medida esperaba en cola, la procesa (RULE-EMB-137).
 * Una medida suspendida no se reactiva: si vuelve a llegar, se registra una línea nueva (RULE-EMB-107).
 */
export type TipoNovedad = 'RECEPCION_NUEVA' | 'LEVANTAMIENTO' | 'SUSPENSION' | 'INSOLVENCIA' | 'MODIFICACION';

export const ETIQUETA_NOVEDAD: Record<TipoNovedad, string> = {
  RECEPCION_NUEVA: 'Nueva recepción de la solicitud',
  LEVANTAMIENTO: 'Levantamiento',
  SUSPENSION: 'Suspensión',
  INSOLVENCIA: 'Auto de insolvencia',
  MODIFICACION: 'Modificación de cuota o cuenta',
};

export const TIPOS_NOVEDAD: TipoNovedad[] = ['RECEPCION_NUEVA', 'LEVANTAMIENTO', 'SUSPENSION', 'INSOLVENCIA', 'MODIFICACION'];

/**
 * Campos que no se pueden editar una vez radicada la medida (RULE-EMB-062): quien los cambie debe registrar una
 * línea nueva. Solo la modificación de cuota o cuenta actualiza condiciones, y siempre deja historial y soporte.
 */
export const CAMPOS_CRITICOS = ['colaborador', 'entidad', 'número de proceso o pagaré', 'tipo de descuento', 'forma de cálculo', 'límite'] as const;

export interface BorradorNovedad {
  tipo: TipoNovedad | '';
  /** Cuándo llegó el oficio o el auto. */
  fechaRecibido: string;
  /** Desde cuándo aplica (suspensión e insolvencia: desde cuándo no se descuenta). */
  fechaAplicacion: string;
  /** Número o referencia del oficio o auto que soporta la novedad. */
  soporte: string;
  observaciones: string;
  /** Modificación: nueva cuota en pesos o porcentaje (0–100). */
  nuevoValor: number | null;
  /** Modificación de la cuenta del beneficiario (alimentos). */
  nuevoBanco: string;
  nuevaCuenta: string;
  /** Nombre del PDF del oficio o auto adjunto (el binario vive en el almacén de documentos). */
  documento: string;
}

export function novedadVacia(hoy = new Date().toISOString().slice(0, 10)): BorradorNovedad {
  return { tipo: '', fechaRecibido: hoy, fechaAplicacion: hoy, soporte: '', observaciones: '', nuevoValor: null, nuevoBanco: '', nuevaCuenta: '', documento: '' };
}

export interface EntradaBitacora {
  id: string;
  medidaId: string;
  /** Fecha y hora del registro. */
  fecha: string;
  /** Rol de quien lo hizo (el prototipo no tiene autenticación). */
  usuario: string;
  accion: 'REGISTRO' | 'NOTIFICACION' | 'REVISION' | TipoNovedad;
  detalle: string;
  soporte?: string;
}

/** Qué novedades admite una medida: solo las vigentes; la insolvencia no aplica a alimentos (RULE-EMB-020 y 114). */
export function novedadesPermitidas(m: Medida): TipoNovedad[] {
  if (!estaVigente(m)) return [];
  return TIPOS_NOVEDAD.filter((t) => !(t === 'INSOLVENCIA' && m.tipoDescuento === 'ALIMENTOS') && !(t === 'MODIFICACION' && !admiteModificacion(m)));
}

/** La quinta parte no tiene valor que cambiar; solo alimentos tiene cuenta del beneficiario. */
function admiteModificacion(m: Medida): boolean {
  return m.formula !== 'QUINTA_PARTE' || !!m.cuentaBeneficiario;
}

export function validarNovedad(b: BorradorNovedad, m: Medida): Record<string, string> {
  const e: Record<string, string> = {};
  if (!estaVigente(m)) e['medida'] = 'La medida ya no está vigente: no admite novedades.';
  if (!b.tipo) {
    e['tipo'] = 'Seleccione la novedad.';
    return e;
  }
  if (!novedadesPermitidas(m).includes(b.tipo) && estaVigente(m)) {
    e['tipo'] = b.tipo === 'INSOLVENCIA'
      ? 'El auto de insolvencia no suspende descuentos por alimentos (excepción legal).'
      : 'Esta novedad no aplica a la medida.';
  }
  if (!b.fechaRecibido) e['fechaRecibido'] = 'Indique la fecha en que se recibió.';
  if (!b.soporte.trim()) e['soporte'] = 'Indique el oficio o auto que soporta la novedad.';
  if ((b.tipo === 'INSOLVENCIA' || b.tipo === 'SUSPENSION') && !b.fechaAplicacion) e['fechaAplicacion'] = 'Indique desde cuándo aplica.';
  if (b.tipo === 'MODIFICACION') {
    const cambiaValor = b.nuevoValor !== null;
    const cambiaCuenta = !!b.nuevoBanco.trim() || !!b.nuevaCuenta.trim();
    if (!cambiaValor && !cambiaCuenta) e['modificacion'] = 'Indique la nueva cuota o la nueva cuenta.';
    if (cambiaValor) {
      if (m.formula === 'QUINTA_PARTE') e['nuevoValor'] = 'La quinta parte no tiene valor que modificar.';
      else if (b.nuevoValor! <= 0) e['nuevoValor'] = 'El valor debe ser mayor que cero.';
      else if (m.formula === 'PORCENTAJE' && b.nuevoValor! > 100) e['nuevoValor'] = 'El porcentaje no puede superar 100.';
    }
    if (cambiaCuenta) {
      if (!m.cuentaBeneficiario) e['nuevaCuenta'] = 'Solo las medidas de alimentos tienen cuenta del beneficiario.';
      else if (!b.nuevoBanco.trim() || !b.nuevaCuenta.trim()) e['nuevaCuenta'] = 'Indique el banco y el número de cuenta.';
    }
  }
  return e;
}

const pesosTxt = (n: number | null) => (n === null ? 'sin valor' : n.toLocaleString('es-CO'));

/** Aplica la modificación a la medida y devuelve el texto «antes → después» para la bitácora. */
export function aplicarModificacion(m: Medida, b: BorradorNovedad): { medida: Medida; detalle: string } {
  const cambios: string[] = [];
  let medida = m;
  if (b.nuevoValor !== null) {
    cambios.push(m.formula === 'PORCENTAJE' ? `Porcentaje: ${pesosTxt(m.valor)} % → ${pesosTxt(b.nuevoValor)} %` : `Cuota: $ ${pesosTxt(m.valor)} → $ ${pesosTxt(b.nuevoValor)}`);
    medida = { ...medida, valor: b.nuevoValor };
  }
  if (b.nuevoBanco.trim() && b.nuevaCuenta.trim() && m.cuentaBeneficiario) {
    cambios.push(`Cuenta: ${m.cuentaBeneficiario.banco} ${m.cuentaBeneficiario.numeroCuenta} → ${b.nuevoBanco.trim()} ${b.nuevaCuenta.trim()}`);
    medida = { ...medida, cuentaBeneficiario: { banco: b.nuevoBanco.trim(), numeroCuenta: b.nuevaCuenta.trim() } };
  }
  return { medida, detalle: cambios.join('; ') };
}
