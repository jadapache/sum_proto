import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ActorId } from '../models/enums';
import { Requerimiento } from '../models/requerimiento.model';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { esMultiItem } from '../domain/items-requerimiento';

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

/** Confirmación del servicio solicitante: puede llegar por WhatsApp, se registra con nota (D-011). */
export interface ConfirmacionServicio {
  medio: 'WHATSAPP' | 'CORREO' | 'TELEFONO';
  nota: string;
  usuario: string;
  fecha: string;
}

export interface EstadoValidacion {
  compras: ValidacionRevision | null;
  coordinacion: ValidacionRevision | null;
  aprobada: boolean;
}

export interface RevisionRegistro {
  requerimientoId: string;
  validaciones: ValidacionRevision[];
  confirmacionServicio: ConfirmacionServicio | null;
}

export type CaminoRevision = 'EXISTENCIA' | 'HOMOLOGO' | 'COTIZACION';

/** Actores de Compras que validan (el lado del área) y el que contrasta con Planeación. */
const LADO_COMPRAS: readonly ActorId[] = ['ACT-05', 'ACT-10'];
const COORDINACION: ActorId = 'ACT-11';

/**
 * Aprobado → Verificado (D-014): Compras valida existencias con la Coord. de Planeación e Insumos Médicos, confirma con el
 * servicio y decide la salida: existencias (Recibido), homólogo (Enviado) o cotización.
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
    return this._registros().find((x) => x.requerimientoId === id) ?? { requerimientoId: id, validaciones: [], confirmacionServicio: null };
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

  /** Registra la confirmación del servicio (p. ej. por WhatsApp). La nota es obligatoria como evidencia. */
  confirmarServicio(id: string, medio: ConfirmacionServicio['medio'], nota: string): RevisionRegistro {
    this.exigirCompras();
    this.exigirEnRevision(id);
    if (!nota.trim()) {
      throw new ServicioError('OBSERVACION_REQUERIDA', 'Registra la nota de la confirmación del servicio.');
    }
    const c: ConfirmacionServicio = { medio, nota: nota.trim(), usuario: this.usuarios.actual().usuario, fecha: new Date().toISOString() };
    return this.actualizar(id, (r) => ({ ...r, confirmacionServicio: c }));
  }

  /**
   * Cierra la revisión por una de las tres salidas. Existencias → Recibido; homólogo → Enviado (orden de compra);
   * cotización → Verificado (exige validación de Compras y de Coordinación, y el tipo de compra asignado).
   */
  cerrar(id: string, camino: CaminoRevision): Requerimiento {
    this.exigirCompras();
    this.exigirEnRevision(id);
    if (camino === 'COTIZACION') {
      const reg = this.registroDe(id);
      const falta: string[] = [];
      const n = this.reqs.obtener(id).items.length;
      const cubre = (ok: (a: ActorId) => boolean) =>
        Array.from({ length: n }, (_, i) => reg.validaciones.some((v) => ok(v.actor) && (v.linea === undefined || v.linea === i))).every(Boolean);
      if (!cubre((a) => LADO_COMPRAS.includes(a))) falta.push('la validación de Compras en cada insumo');
      if (!cubre((a) => a === COORDINACION)) falta.push('la validación de la Coord. de Planeación e Insumos Médicos en cada insumo');
      if (this.reqs.obtener(id).tipoCompraId == null) falta.push('el tipo de compra (Requisiciones › Tipo de Compra)');
      if (falta.length) throw new ServicioError('VALIDACION', `Para verificar la solicitud falta: ${falta.join('; ')}.`);
      const lado = (ok: (a: ActorId) => boolean) => reg.validaciones.some((v) => ok(v.actor));
      return this.reqs.aplicar(
        id,
        'verificar',
        {
          verificadoCompras: lado((a) => LADO_COMPRAS.includes(a)),
          verificadoCoordinacion: lado((a) => a === COORDINACION),
          tipoCompraId: this.reqs.obtener(id).tipoCompraId ?? null
        },
        undefined,
        { camino }
      );
    }
    if (camino === 'HOMOLOGO' && esMultiItem(this.reqs.obtener(id))) {
      throw new ServicioError('ESTADO_INVALIDO', 'La OC por homólogo de solicitudes con varios insumos se habilita en el WI-023.');
    }
    const tipo: TipoValidacion = camino;
    const reg = this.registroDe(id);
    const aprobada = this.estado(id, tipo).aprobada;
    const evento = camino === 'EXISTENCIA' ? 'confirmarExistencia' : 'confirmarHomologo';
    const nota = reg.confirmacionServicio?.nota ?? null;
    return this.reqs.aplicar(
      id,
      evento,
      {
        existenciaValidada: tipo === 'EXISTENCIA' && aprobada,
        homologoValidado: tipo === 'HOMOLOGO' && aprobada,
        servicioConfirmo: !!reg.confirmacionServicio
      },
      undefined,
      { camino, confirmacionServicio: reg.confirmacionServicio ? { medio: reg.confirmacionServicio.medio, nota } : null }
    );
  }

  restablecer(): void {
    this._registros.set([]);
    borrarClave(CLAVE);
  }

  // ---- internos ----
  private actualizar(id: string, fn: (r: RevisionRegistro) => RevisionRegistro): RevisionRegistro {
    const nuevo = fn(this.registroDe(id));
    const lista = [...this._registros().filter((x) => x.requerimientoId !== id), nuevo];
    this._registros.set(lista);
    escribirJson(CLAVE, lista);
    return nuevo;
  }

  private exigirCompras(): void {
    if (!LADO_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Auxiliar o el Profesional Junior de Compras pueden realizar esta acción.');
    }
  }

  private exigirEnRevision(id: string): void {
    if (this.reqs.obtener(id).etapa !== 'APROBADO' || this.reqs.obtener(id).cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', 'La solicitud no está Aprobada por verificar.');
    }
  }
}
