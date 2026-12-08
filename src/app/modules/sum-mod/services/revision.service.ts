import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ActorId } from '../models/enums';
import { Requerimiento } from '../models/requerimiento.model';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.revision.v1';

export type TipoValidacion = 'EXISTENCIA' | 'HOMOLOGO';

/** Validación de un actor de Compras (Auxiliar/Profesional Junior o Coord. de Planeación e Insumos Médicos). */
export interface ValidacionRevision {
  tipo: TipoValidacion;
  actor: ActorId;
  /** ¿El insumo (o su homólogo) está disponible? */
  disponible: boolean;
  usuario: string;
  fecha: string;
  nota: string | null;
  /** Línea (0-based) de la solicitud a la que aplica; sin valor aplica a todas las líneas. */
  linea?: number;
}

export interface EstadoValidacion {
  compras: ValidacionRevision | null;
  coordinacion: ValidacionRevision | null;
  aprobada: boolean;
}

/** Validación de Planeación por insumo (WI-035): homólogo elegido y si cubre la necesidad (null = sin validar). */
export interface ValidacionInsumo { linea: number; homologoId: number | null; cubre: boolean | null }

export interface RevisionRegistro {
  requerimientoId: string;
  validaciones: ValidacionRevision[];
  insumos?: ValidacionInsumo[];
}

export type CaminoRevision = 'EXISTENCIA' | 'HOMOLOGO' | 'COTIZACION';

/** Actores que validan (WI-030): el Auxiliar de Compras (lado del área) y Planeación, que confirma la validación. */
const LADO_COMPRAS: readonly ActorId[] = ['ACT-05'];
const COORDINACION: ActorId = 'ACT-11';

/**
 * Aprobado → Verificado (WI-030): Compras valida con la Coord. de Planeación e Insumos Médicos y decide la salida: existencias u homólogo (Atendido sin compra) o cotización (Verificado).
 */
@Injectable({ providedIn: 'root' })
export class RevisionService {
  private readonly reqs = inject(RequerimientoService);
  private readonly usuarios = inject(UsuarioService);
  private readonly _registros = signal<RevisionRegistro[]>(leerJson<RevisionRegistro[]>(CLAVE, []));
  readonly registros = this._registros.asReadonly();

  /** Solicitudes Aprobadas por verificar (etapa APROBADO). */
  enRevision(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'APROBADO');
  }

  registroDe(id: string): RevisionRegistro {
    return this._registros().find((x) => x.requerimientoId === id) ?? { requerimientoId: id, validaciones: [] };
  }

  /** Última validación del tipo de cada lado (Compras y Coordinación) para una línea; sin línea, la última de cualquiera. */
  estadoLinea(id: string, tipo: TipoValidacion, linea?: number): EstadoValidacion {
    const v = this.registroDe(id).validaciones.filter((x) => x.tipo === tipo && (linea === undefined || x.linea === undefined || x.linea === linea));
    const ultima = (ok: (a: ActorId) => boolean) => [...v].reverse().find((x) => ok(x.actor)) ?? null;
    const compras = ultima((a) => LADO_COMPRAS.includes(a));
    const coordinacion = ultima((a) => a === COORDINACION);
    return { compras, coordinacion, aprobada: !!compras?.disponible && !!coordinacion?.disponible };
  }

  /** Estado de la solicitud completa: aprobada solo si todas sus líneas lo están. */
  estado(id: string, tipo: TipoValidacion): EstadoValidacion {
    const general = this.estadoLinea(id, tipo);
    const n = this.reqs.obtener(id).items.length;
    const todas = Array.from({ length: n }, (_, i) => this.estadoLinea(id, tipo, i).aprobada).every(Boolean);
    return { ...general, aprobada: todas };
  }

  /** Validación de Planeación de cada insumo; los que no se han tocado quedan «sin validar». */
  insumosDe(id: string): ValidacionInsumo[] {
    const guardadas = this.registroDe(id).insumos ?? [];
    return this.reqs.obtener(id).items.map((_, linea) => guardadas.find((v) => v.linea === linea) ?? { linea, homologoId: null, cubre: null });
  }

  /** Planeación (Coord. de Planeación e Insumos Médicos) guarda homólogo y «¿cubre la necesidad?» de un insumo. */
  validarInsumo(id: string, linea: number, datos: { homologoId?: number | null; cubre?: boolean | null }): ValidacionInsumo {
    this.exigirPlaneacion();
    this.exigirEnRevision(id);
    if (!Number.isInteger(linea) || linea < 0 || linea >= this.reqs.obtener(id).items.length) {
      throw new ServicioError('VALIDACION', 'La línea indicada no existe en la solicitud.');
    }
    const actual = this.insumosDe(id)[linea];
    const nuevo: ValidacionInsumo = { linea, homologoId: datos.homologoId === undefined ? actual.homologoId : datos.homologoId, cubre: datos.cubre === undefined ? actual.cubre : datos.cubre };
    this.actualizar(id, (r) => ({ ...r, insumos: [...(r.insumos ?? []).filter((v) => v.linea !== linea), nuevo] }));
    return nuevo;
  }

  /** Resumen de la validación de Planeación para el panel. */
  resumenValidacion(id: string): { total: number; validados: number; cubren: number; noCubren: number; sinValidar: number } {
    const v = this.insumosDe(id);
    const cubren = v.filter((x) => x.cubre === true).length;
    const noCubren = v.filter((x) => x.cubre === false).length;
    return { total: v.length, validados: cubren + noCubren, cubren, noCubren, sinValidar: v.length - cubren - noCubren };
  }

  /**
   * «Confirmar validación»: con todos los insumos validados, si todos cubren la necesidad pasa a Atendido sin compra;
   * si alguno no cubre, a Verificado (cotizar). El caso mixto no está definido en el plan: se trata como Verificado.
   */
  confirmarValidacion(id: string): Requerimiento {
    this.exigirPlaneacion();
    this.exigirEnRevision(id);
    const r = this.resumenValidacion(id);
    if (r.sinValidar > 0) {
      throw new ServicioError('VALIDACION', `Faltan ${r.sinValidar} de ${r.total} insumos por validar.`);
    }
    return r.noCubren === 0
      ? this.reqs.aplicar(id, 'atenderSinCompra', { cubreTodo: true }, undefined, { camino: 'PLANEACION' })
      : this.reqs.aplicar(id, 'verificar', { planeacionValidada: true }, undefined, { camino: 'PLANEACION' });
  }

  /** Registra la validación de existencia u homólogo del actor actual (Auxiliar/Junior o Coordinación). */
  validar(id: string, tipo: TipoValidacion, disponible: boolean, nota = '', linea?: number): RevisionRegistro {
    const actor = this.usuarios.actor();
    if (!LADO_COMPRAS.includes(actor) && actor !== COORDINACION) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Compras y la Coord. de Planeación e Insumos Médicos validan existencias y homólogos.');
    }
    this.exigirEnRevision(id);
    if (linea !== undefined && (!Number.isInteger(linea) || linea < 0 || linea >= this.reqs.obtener(id).items.length)) {
      throw new ServicioError('VALIDACION', 'La línea indicada no existe en la solicitud.');
    }
    const nuevo: ValidacionRevision = {
      tipo, actor, disponible, usuario: this.usuarios.actual().usuario, fecha: new Date().toISOString(), nota: nota.trim() || null,
      ...(linea !== undefined ? { linea } : {})
    };
    return this.actualizar(id, (r) => ({ ...r, validaciones: [...r.validaciones, nuevo] }));
  }

  /**
   * Cierra la revisión por una de las tres salidas. Existencias → Recibido; homólogo → Enviado (orden de compra);
   * cotización → Verificado (exige validación de Compras y de Coordinación, y el tipo de compra asignado).
   */
  cerrar(id: string, camino: CaminoRevision): Requerimiento {
    this.exigirPlaneacion();
    this.exigirEnRevision(id);
    if (camino === 'COTIZACION') {
      const reg = this.registroDe(id);
      const falta: string[] = [];
      const n = this.reqs.obtener(id).items.length;
      const cubre = (ok: (a: ActorId) => boolean) =>
        Array.from({ length: n }, (_, i) => reg.validaciones.some((v) => ok(v.actor) && (v.linea === undefined || v.linea === i))).every(Boolean);
      if (!cubre((a) => LADO_COMPRAS.includes(a))) falta.push('la validación de Compras en cada insumo');
      if (!cubre((a) => a === COORDINACION)) falta.push('la validación de la Coord. de Planeación e Insumos Médicos en cada insumo');
      if (falta.length) throw new ServicioError('VALIDACION', `Para verificar la solicitud falta: ${falta.join('; ')}.`);
      const lado = (ok: (a: ActorId) => boolean) => reg.validaciones.some((v) => ok(v.actor));
      return this.reqs.aplicar(
        id,
        'verificar',
        { planeacionValidada: lado((a) => LADO_COMPRAS.includes(a)) && lado((a) => a === COORDINACION) },
        undefined,
        { camino }
      );
    }
    const tipo: TipoValidacion = camino;
    const aprobada = this.estado(id, tipo).aprobada;
    // WI-030: homólogo o existencia que cubre la necesidad → Atendido sin compra.
    return this.reqs.aplicar(
      id,
      'atenderSinCompra',
      { cubreTodo: aprobada },
      undefined,
      { camino }
    );
  }

  restablecer(): void {
    this._registros.set([]);
    borrarClave(CLAVE);
  }

  /** Carga la validación de Planeación de los casos de demo (WI-042). */
  cargarDemo(registros: RevisionRegistro[]): void {
    this._registros.set(registros);
    escribirJson(CLAVE, registros);
  }

  // ---- internos ----
  private actualizar(id: string, fn: (r: RevisionRegistro) => RevisionRegistro): RevisionRegistro {
    const nuevo = fn(this.registroDe(id));
    const lista = [...this._registros().filter((x) => x.requerimientoId !== id), nuevo];
    this._registros.set(lista);
    escribirJson(CLAVE, lista);
    return nuevo;
  }

  private exigirPlaneacion(): void {
    if (this.usuarios.actor() !== COORDINACION) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo la Coord. de Planeación e Insumos Médicos confirma la validación.');
    }
  }

  private exigirEnRevision(id: string): void {
    if (this.reqs.obtener(id).etapa !== 'APROBADO' || this.reqs.obtener(id).cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', 'La solicitud no está Aprobada por verificar.');
    }
  }
}
