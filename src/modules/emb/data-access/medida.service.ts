import { Injectable, computed, signal } from '@angular/core';
import { Colaborador, Medida, SolicitudTercero, Tercero } from '../domain/models/medida.model';
import {
  BorradorMedida,
  esReenvio,
  estaVigente,
  estadoInicial,
  siguienteEnCola,
  validarBorrador,
} from '../domain/registro-medida';
import { COLABORADORES_DEMO, MEDIDAS_DEMO, TERCEROS_DEMO } from './data/embargos.seed';

export type ResultadoRegistro =
  | { ok: true; medida: Medida }
  | { ok: false; errores: Record<string, string>; reenvio?: boolean };

/** Medidas de embargo y retención (fase 1, WI-049). Datos en memoria con semilla demo, como el resto del prototipo. */
@Injectable({ providedIn: 'root' })
export class MedidaService {
  private readonly _medidas = signal<readonly Medida[]>(MEDIDAS_DEMO);
  readonly medidas = this._medidas.asReadonly();
  readonly terceros = signal<readonly Tercero[]>(TERCEROS_DEMO).asReadonly();
  readonly colaboradores = signal<readonly Colaborador[]>(COLABORADORES_DEMO).asReadonly();
  /** Solicitudes de creación de tercero hechas a Contabilidad (CAP-EMB-08): no frenan la radicación. */
  private readonly _solicitudesTercero = signal<readonly SolicitudTercero[]>([]);
  readonly solicitudesTercero = this._solicitudesTercero.asReadonly();

  readonly vigentes = computed(() => this._medidas().filter(estaVigente));

  buscarColaborador(cedula: string): Colaborador | null {
    return this.colaboradores().find((c) => c.cedula === cedula.trim()) ?? null;
  }

  registrar(b: BorradorMedida, ahora = new Date()): ResultadoRegistro {
    const colaborador = this.buscarColaborador(b.cedula);
    const errores = validarBorrador(b, colaborador !== null);
    if (Object.keys(errores).length > 0 || !colaborador || !b.tipoDescuento || !b.formula) return { ok: false, errores };
    const medidas = this._medidas();
    if (esReenvio(medidas, colaborador.cedula, b.terceroId, b.numeroPagare)) {
      return { ok: false, reenvio: true, errores: { numeroPagare: 'Ya existe una medida con ese pagaré para el colaborador y la entidad: es un reenvío y no genera una medida nueva.' } };
    }
    const delColaborador = medidas.filter((m) => m.cedula === colaborador.cedula && estaVigente(m));
    const limite = b.sinLimite ? null : b.limite;
    const radicacion = ahora.toISOString().slice(0, 19);
    const nueva: Medida = {
      id: `EMB-${String(medidas.length + 1).padStart(4, '0')}`,
      codigoTrazabilidad: radicacion,
      cedula: colaborador.cedula,
      nombreColaborador: `${colaborador.nombres} ${colaborador.apellidos}`,
      tipoContrato: colaborador.tipoContrato,
      terceroId: b.terceroId,
      terceroSolicitado: b.terceroId ? undefined : b.solicitudTercero?.nombre.trim(),
      numeroPagare: b.numeroPagare.trim(),
      tipoDescuento: b.tipoDescuento,
      formula: b.formula,
      valor: b.formula === 'QUINTA_PARTE' ? null : b.valor,
      limite,
      saldo: limite,
      afectaPrestaciones: false,
      cuentaBeneficiario: b.tipoDescuento === 'ALIMENTOS'
        ? { banco: b.bancoBeneficiario.trim(), numeroCuenta: b.cuentaBeneficiario.trim() }
        : undefined,
      estado: estadoInicial(b.terceroId !== null, delColaborador),
      fechaRecepcion: b.fechaRecepcion,
      fechaRadicacion: radicacion,
      observaciones: '',
    };
    if (!b.terceroId && b.solicitudTercero) {
      const solicitud = b.solicitudTercero;
      this._solicitudesTercero.update((s) => [...s, solicitud]);
    }
    this._medidas.set([...medidas, nueva]);
    return { ok: true, medida: nueva };
  }

  /** Levantamiento: detiene el descuento y activa la siguiente medida en cola del colaborador (RULE-EMB-106 y 116). */
  levantar(id: string): void {
    this.cerrar(id, 'LEVANTADO');
  }

  /** Suspensión: igual que el levantamiento en el efecto sobre la cola; si vuelve a llegar se crea una línea nueva (RULE-EMB-107). */
  suspender(id: string): void {
    this.cerrar(id, 'SUSPENDIDO');
  }

  private cerrar(id: string, estado: 'LEVANTADO' | 'SUSPENDIDO'): void {
    const medidas = this._medidas();
    const objetivo = medidas.find((m) => m.id === id);
    if (!objetivo || !estaVigente(objetivo)) return;
    const actualizadas = medidas.map((m) => (m.id === id ? { ...m, estado } : m));
    // Solo cuando se libera una medida que estaba descontando pasa la siguiente de la cola; si estaba en cola, no cambia nada más.
    const liberaCupo = objetivo.estado === 'NUEVO';
    const siguiente = liberaCupo ? siguienteEnCola(actualizadas, objetivo.cedula) : null;
    this._medidas.set(actualizadas.map((m) => (siguiente && m.id === siguiente.id ? { ...m, estado: 'NUEVO' as const } : m)));
  }
}
