import { Injectable, computed, inject, signal } from '@angular/core';
import { NOMBRE_ROL_NOMINA, ROL_ADMIN_SISTEMA, ROL_AUXILIAR_NOMINA, ROL_PROFESIONAL_NOMINA, RolDemoService, borrarClave, escribirJson, leerJson } from '@sahi/common';
import { Colaborador, DatosBanco, ETIQUETA_ESTADO, Medida, SolicitudTercero, Tercero } from '../domain/models/medida.model';
import { ContextoCarga, ResultadoCarga, prepararCarga } from '../domain/carga-inicial';
import { construirCorreo, validarNotificacion, validarRevision } from '../domain/notificacion';
import { fueraDeCorte, DIA_CORTE_NOMINA } from '../domain/parametros';
import { BorradorNovedad, EntradaBitacora, aplicarModificacion, validarNovedad } from '../domain/novedades';
import {
  BorradorMedida,
  esReenvio,
  estaVigente,
  estadoInicial,
  siguienteEnCola,
  validarBorrador,
} from '../domain/registro-medida';
import { COLABORADORES_DEMO, MEDIDAS_DEMO, TERCEROS_DEMO } from './data/embargos.seed';

const CLAVE_MEDIDAS = 'emb.medidas.v1';
const CLAVE_BITACORA = 'emb.bitacora.v1';
/** Quien actúa en el prototipo (no hay autenticación): se guarda el rol simulado, no una persona. */
const SIN_ROL = 'Sin rol de nómina';

/** Clave del PDF del documento recibido en el almacén de documentos. */
export const claveDocumento = (medidaId: string) => `emb-doc-${medidaId}`;
const CLAVE_SOLICITUDES_TERCERO = 'emb.solicitudes-tercero.v1';

export type ResultadoTramite = { ok: true; medida: Medida } | { ok: false; error: string };

export type ResultadoNovedad = { ok: true; medida: Medida; efecto?: string } | { ok: false; errores: Record<string, string> };

export type ResultadoRegistro =
  | { ok: true; medida: Medida }
  | { ok: false; errores: Record<string, string>; reenvio?: boolean };

/** Medidas de embargo y retención (fase 1, WI-049). Semilla demo con persistencia en localStorage, como el resto del prototipo. */
@Injectable({ providedIn: 'root' })
export class MedidaService {
  private readonly rol = inject(RolDemoService);
  /** Nombre del rol simulado que actúa (queda en la bitácora). */
  readonly nombreRol = computed(() => NOMBRE_ROL_NOMINA[this.rol.usuario()] ?? SIN_ROL);
  readonly esAuxiliar = computed(() => this.rol.usuario() === ROL_AUXILIAR_NOMINA);
  /** Único rol que ve el «Cargue inicial». */
  readonly esAdministrador = computed(() => this.rol.usuario() === ROL_ADMIN_SISTEMA);
  readonly esProfesional = computed(() => this.rol.usuario() === ROL_PROFESIONAL_NOMINA);

  private readonly _medidas = signal<readonly Medida[]>(leerJson<Medida[]>(CLAVE_MEDIDAS, MEDIDAS_DEMO));
  readonly medidas = this._medidas.asReadonly();
  readonly terceros = signal<readonly Tercero[]>(TERCEROS_DEMO).asReadonly();
  readonly colaboradores = signal<readonly Colaborador[]>(COLABORADORES_DEMO).asReadonly();
  /** Solicitudes de creación de tercero hechas a Contabilidad (CAP-EMB-08): no frenan la radicación. */
  private readonly _solicitudesTercero = signal<readonly SolicitudTercero[]>(leerJson<SolicitudTercero[]>(CLAVE_SOLICITUDES_TERCERO, []));
  readonly solicitudesTercero = this._solicitudesTercero.asReadonly();

  /** Bitácora de cambios: cada registro y cada novedad dejan fecha, rol, detalle y soporte (CAP-EMB-09). */
  private readonly _bitacora = signal<readonly EntradaBitacora[]>(leerJson<EntradaBitacora[]>(CLAVE_BITACORA, []));
  readonly bitacora = this._bitacora.asReadonly();

  bitacoraDe(medidaId: string): EntradaBitacora[] {
    return this._bitacora().filter((e) => e.medidaId === medidaId).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  }

  private anotar(medidaId: string, accion: EntradaBitacora['accion'], detalle: string, soporte?: string, ahora = new Date()): void {
    const n = this._bitacora().length + 1;
    const entrada: EntradaBitacora = { id: `BIT-${String(n).padStart(5, '0')}`, medidaId, fecha: ahora.toISOString().slice(0, 19), usuario: this.nombreRol(), accion, detalle, soporte };
    this._bitacora.update((b) => [...b, entrada]);
    escribirJson(CLAVE_BITACORA, this._bitacora());
  }

  readonly vigentes = computed(() => this._medidas().filter(estaVigente));

  buscarColaborador(cedula: string): Colaborador | null {
    return this.colaboradores().find((c) => c.cedula === cedula.trim()) ?? null;
  }

  /** Solo el Auxiliar Jr. Nómina registra medidas; nacen «En revisión» y se notifican al colaborador de forma automática. */
  registrar(b: BorradorMedida, ahora = new Date()): ResultadoRegistro {
    if (!this.esAuxiliar()) return { ok: false, errores: { rol: 'No tiene permisos suficientes para el registro de medidas.' } };
    const colaborador = this.buscarColaborador(b.cedula);
    const errores = validarBorrador(b, colaborador !== null);
    if (Object.keys(errores).length > 0 || !colaborador || !b.tipoDescuento || !b.formula) return { ok: false, errores };
    const medidas = this._medidas();
    const existente = medidas.find((m) => m.cedula === colaborador.cedula && m.terceroId === b.terceroId && esReenvio([m], m.cedula, b.terceroId, b.numeroPagare));
    if (existente) {
      // Es la misma solicitud que vuelve a llegar: no crea medida nueva, pero la recepción queda en la bitácora y, si esperaba en cola, se procesa.
      const efecto = this.procesarRecepcion(existente.id, b.fechaRecepcion, undefined, ahora);
      return { ok: false, reenvio: true, errores: { numeroPagare: `Ya existe la medida ${existente.id} con ese pagaré: no se crea una nueva. Se anotó la recepción en su bitácora. ${efecto}` } };
    }
    const limite = b.sinLimite ? null : b.limite;
    const radicacion = ahora.toISOString().slice(0, 19);
    const nueva: Medida = {
      id: String(medidas.reduce((mx, m) => Math.max(mx, Number(m.id) || 0), 0) + 1),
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
      estado: 'EN_REVISION',
      documento: b.documento ?? undefined,
      datosBanco: b.tipoDescuento === 'EMBARGO_JUDICIAL' || b.tipoDescuento === 'ALIMENTOS' ? { ...b.datosBanco, radicado: b.datosBanco.radicado.trim() } : undefined,
      fechaRecepcion: b.fechaRecepcion,
      fechaRadicacion: radicacion,
      observaciones: '',
    };
    if (!b.terceroId && b.solicitudTercero) {
      const solicitud = b.solicitudTercero;
      this._solicitudesTercero.update((s) => [...s, solicitud]);
      escribirJson(CLAVE_SOLICITUDES_TERCERO, this._solicitudesTercero());
    }
    this.guardar([...medidas, nueva]);
    this.anotar(nueva.id, 'REGISTRO', `Medida radicada en estado «${ETIQUETA_ESTADO[nueva.estado]}»${b.documento ? ` con el documento ${b.documento.nombre}` : ''}. Queda pendiente de la aprobación de la Prof. Nómina.`, undefined, ahora);
    // La notificación al colaborador sale sola al radicar; si no hay correo registrado queda constancia y no frena el registro.
    const envio = this.notificar(nueva.id, ahora);
    if (!envio.ok) this.anotar(nueva.id, 'NOTIFICACION', `No se pudo notificar al colaborador: ${envio.error}`, undefined, ahora);
    return { ok: true, medida: this._medidas().find((x) => x.id === nueva.id) ?? nueva };
  }

  /** Deja constancia en el expediente (bitácora) de la medida: comprobantes, envíos y oficios de respuesta. */
  anotarExpediente(medidaId: string, detalle: string, soporte?: string, ahora = new Date()): void {
    this.anotar(medidaId, 'MODIFICACION', detalle, soporte, ahora);
  }

  /** Guarda los datos que pide el archivo del Banco Agrario (radicado y demandante). Queda en la bitácora. */
  guardarDatosBanco(medidaId: string, datos: DatosBanco, ahora = new Date()): void {
    this.guardar(this._medidas().map((m) => (m.id === medidaId ? { ...m, datosBanco: datos } : m)));
    this.anotar(medidaId, 'MODIFICACION', 'Datos para el archivo del Banco Agrario actualizados (radicado y demandante).', undefined, ahora);
  }

  /** Valida el archivo de carga inicial contra la base principal, el maestro de terceros y las medidas existentes. No guarda nada. */
  previsualizarCarga(filas: string[][], ahora = new Date()): ResultadoCarga {
    const ctx: ContextoCarga = { colaboradores: this.colaboradores(), terceros: this.terceros(), existentes: this._medidas() };
    return prepararCarga(filas, ctx, ahora);
  }

  /** Carga las medidas ya validadas: quedan en la bitácora como cargadas desde el histórico. Devuelve cuántas cargó. */
  confirmarCarga(carga: ResultadoCarga, ahora = new Date()): number {
    const nuevas = carga.medidas.filter((m) => !this._medidas().some((x) => x.id === m.id));
    if (nuevas.length === 0) return 0;
    this.guardar([...this._medidas(), ...nuevas]);
    for (const m of nuevas) this.anotar(m.id, 'REGISTRO', `Medida cargada desde el histórico (carga inicial) en estado «${ETIQUETA_ESTADO[m.estado]}».`, undefined, ahora);
    return nuevas.length;
  }

  /** Vuelve a los datos demo y borra lo guardado en el navegador. */
  restablecer(): void {
    borrarClave(CLAVE_MEDIDAS);
    borrarClave(CLAVE_SOLICITUDES_TERCERO);
    borrarClave(CLAVE_BITACORA);
    this._bitacora.set([]);
    this._medidas.set(MEDIDAS_DEMO);
    this._solicitudesTercero.set([]);
  }

  private guardar(medidas: readonly Medida[]): void {
    this._medidas.set(medidas);
    escribirJson(CLAVE_MEDIDAS, medidas);
  }

  /**
   * Registra una novedad sobre una medida vigente (RULE-EMB-018 a 021, 106, 114): levantamiento, suspensión e insolvencia
   * detienen el descuento y pasan la siguiente de la cola; la modificación cambia cuota o cuenta. Todas dejan bitácora.
   */
  registrarNovedad(medidaId: string, b: BorradorNovedad, ahora = new Date()): ResultadoNovedad {
    const medida = this._medidas().find((m) => m.id === medidaId);
    if (!medida) return { ok: false, errores: { medida: 'No existe la medida.' } };
    const errores = validarNovedad(b, medida);
    if (Object.keys(errores).length > 0 || !b.tipo) return { ok: false, errores };
    const soporte = b.soporte.trim();
    if (b.tipo === 'RECEPCION_NUEVA') {
      const efecto = this.procesarRecepcion(medidaId, b.fechaRecibido, soporte, ahora, b.observaciones.trim());
      return { ok: true, medida: this._medidas().find((m) => m.id === medidaId)!, efecto };
    }
    const obs = (b.observaciones.trim() ? ` ${b.observaciones.trim()}` : '') + (b.documento ? ` Documento: ${b.documento}.` : '');
    if (b.tipo === 'MODIFICACION') {
      const { medida: nueva, detalle } = aplicarModificacion(medida, b);
      this.guardar(this._medidas().map((m) => (m.id === medidaId ? nueva : m)));
      this.anotar(medidaId, 'MODIFICACION', detalle + obs, soporte, ahora);
      return { ok: true, medida: nueva };
    }
    const estado = b.tipo === 'LEVANTAMIENTO' ? 'LEVANTADO' : b.tipo === 'SUSPENSION' ? 'SUSPENDIDO' : 'SUSPENDIDO_INSOLVENCIA';
    this.cerrar(medidaId, estado);
    const desde = b.tipo === 'LEVANTAMIENTO' ? '' : ` Aplica desde ${b.fechaAplicacion}.`;
    this.anotar(medidaId, b.tipo, `Recibido el ${b.fechaRecibido}.${desde}${obs}`, soporte, ahora);
    return { ok: true, medida: this._medidas().find((m) => m.id === medidaId)! };
  }

  /** Texto del correo para la vista previa, o null si la medida o el colaborador no existen. */
  correoDe(medidaId: string, envio = new Date()) {
    const m = this._medidas().find((x) => x.id === medidaId);
    const c = m ? this.buscarColaborador(m.cedula) : null;
    if (!m || !c) return null;
    const entidad = this.terceros().find((t) => t.id === m.terceroId)?.nombre ?? m.terceroSolicitado ?? 'la entidad';
    return construirCorreo(m, c, entidad, envio);
  }

  /** Envía la notificación al colaborador (simulada): guarda fecha, hora, usuario y el texto como soporte (RULE-EMB-016). */
  notificar(medidaId: string, ahora = new Date()): ResultadoTramite {
    const m = this._medidas().find((x) => x.id === medidaId);
    if (!m) return { ok: false, error: 'No existe la medida.' };
    const error = validarNotificacion(m, this.buscarColaborador(m.cedula));
    const correo = this.correoDe(medidaId, ahora);
    if (error || !correo) return { ok: false, error: error ?? 'No se pudo preparar el correo.' };
    const fecha = ahora.toISOString().slice(0, 19);
    const nueva: Medida = { ...m, notificacion: { fecha, usuario: this.nombreRol(), correo: correo.para, asunto: correo.asunto, cuerpo: correo.cuerpo } };
    this.guardar(this._medidas().map((x) => (x.id === medidaId ? nueva : x)));
    this.anotar(medidaId, 'NOTIFICACION', `Notificación enviada a ${correo.para}.`, correo.asunto, ahora);
    return { ok: true, medida: nueva };
  }

  /**
   * La Prof. Nómina aprueba la medida (único nivel de aprobación, CAP-EMB-05): sale de «En revisión» y toma su estado según la
   * prelación, la cola y el corte de nómina; desde ahora entra a la liquidación.
   */
  aprobarRevision(medidaId: string, confirmados: readonly string[], observaciones = '', ahora = new Date()): ResultadoTramite {
    if (!this.esProfesional()) return { ok: false, error: 'No tiene permisos suficientes para aprobar la medida.' };
    const m = this._medidas().find((x) => x.id === medidaId);
    if (!m) return { ok: false, error: 'No existe la medida.' };
    const error = validarRevision(m, confirmados);
    if (error) return { ok: false, error };
    const otras = this._medidas().filter((x) => x.cedula === m.cedula && x.id !== m.id && estaVigente(x) && x.estado !== 'EN_REVISION');
    const estado = m.estado === 'EN_REVISION' ? estadoInicial(m.terceroId !== null, otras, fueraDeCorte(m.fechaRecepcion)) : m.estado;
    const nueva: Medida = { ...m, estado, revision: { fecha: ahora.toISOString().slice(0, 19), usuario: this.nombreRol(), observaciones: observaciones.trim() } };
    this.guardar(this._medidas().map((x) => (x.id === medidaId ? nueva : x)));
    const cola = estado === 'EN_COLA' && fueraDeCorte(m.fechaRecepcion) ? ` Llegó después del día ${DIA_CORTE_NOMINA}: espera en cola hasta que la solicitud se reciba de nuevo.` : '';
    this.anotar(medidaId, 'REVISION', `Medida aprobada por la Prof. Nómina: pasa a «${ETIQUETA_ESTADO[estado]}» y queda lista para liquidar.${cola}` + (observaciones.trim() ? ' ' + observaciones.trim() : ''), undefined, ahora);
    return { ok: true, medida: nueva };
  }

  /**
   * La solicitud volvió a llegar (RULE-EMB-137): se anota en la bitácora y, si la medida esperaba en cola, se procesa: pasa a «Nuevo»
   * cuando ya alcanza el corte de nómina, el colaborador no tiene otra medida descontando y es la primera de la cola. Devuelve el efecto.
   */
  private procesarRecepcion(medidaId: string, fechaRecibido: string, soporte: string | undefined, ahora: Date, obs = ''): string {
    const medidas = this._medidas();
    const m = medidas.find((x) => x.id === medidaId)!;
    let efecto: string;
    if (m.estado !== 'EN_COLA') {
      efecto = 'Sin efecto sobre el descuento (RULE-EMB-106).';
    } else if (fueraDeCorte(fechaRecibido)) {
      efecto = `Sigue «En cola»: llegó después del día ${DIA_CORTE_NOMINA}, fuera del corte de nómina.`;
    } else if (medidas.some((x) => x.cedula === m.cedula && x.id !== m.id && x.estado === 'NUEVO')) {
      efecto = 'Sigue «En cola»: el colaborador tiene otra medida descontando.';
    } else if (siguienteEnCola(medidas, m.cedula)?.id !== m.id) {
      efecto = 'Sigue «En cola»: hay otra medida de mayor prelación esperando antes.';
    } else {
      this.guardar(medidas.map((x) => (x.id === m.id ? { ...x, estado: 'NUEVO' as const } : x)));
      efecto = 'Pasa a «Nuevo»: se procesa en la nómina del mes.';
    }
    this.anotar(medidaId, 'RECEPCION_NUEVA', `Solicitud recibida nuevamente el ${fechaRecibido}. ${efecto}${obs ? ' ' + obs : ''}`, soporte, ahora);
    return efecto;
  }

  /** Levantamiento: detiene el descuento y activa la siguiente medida en cola del colaborador (RULE-EMB-106 y 116). */
  levantar(id: string): void {
    this.cerrar(id, 'LEVANTADO');
  }

  /** Suspensión: igual que el levantamiento en el efecto sobre la cola; si vuelve a llegar se crea una línea nueva (RULE-EMB-107). */
  suspender(id: string): void {
    this.cerrar(id, 'SUSPENDIDO');
  }

  /**
   * Cierre de la liquidación: baja el saldo de cada medida con el valor descontado; la que llega a cero pasa a «Terminado»
   * y se activa la siguiente en cola del colaborador (RULE-EMB-038). Las medidas sin límite no llevan saldo.
   */
  aplicarDescuentos(descuentos: readonly { medidaId: string; descuento: number }[]): void {
    let medidas = this._medidas();
    for (const d of descuentos) {
      const objetivo = medidas.find((m) => m.id === d.medidaId);
      if (d.descuento <= 0 || !objetivo || objetivo.saldo === null) continue;
      const saldo = Math.max(0, objetivo.saldo - d.descuento);
      medidas = medidas.map((m) => (m.id === d.medidaId ? { ...m, saldo, estado: saldo === 0 ? ('TERMINADO' as const) : m.estado } : m));
      if (saldo === 0) {
        const siguiente = siguienteEnCola(medidas, objetivo.cedula);
        if (siguiente) medidas = medidas.map((m) => (m.id === siguiente.id ? { ...m, estado: 'NUEVO' as const } : m));
      }
    }
    this.guardar(medidas);
  }

  private cerrar(id: string, estado: 'LEVANTADO' | 'SUSPENDIDO' | 'SUSPENDIDO_INSOLVENCIA'): void {
    const medidas = this._medidas();
    const objetivo = medidas.find((m) => m.id === id);
    if (!objetivo || !estaVigente(objetivo)) return;
    const actualizadas = medidas.map((m) => (m.id === id ? { ...m, estado } : m));
    // Solo cuando se libera una medida que estaba descontando pasa la siguiente de la cola; si estaba en cola, no cambia nada más.
    const liberaCupo = objetivo.estado === 'NUEVO';
    const siguiente = liberaCupo ? siguienteEnCola(actualizadas, objetivo.cedula) : null;
    this.guardar(actualizadas.map((m) => (siguiente && m.id === siguiente.id ? { ...m, estado: 'NUEVO' as const } : m)));
  }
}
