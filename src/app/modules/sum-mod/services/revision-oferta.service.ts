import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ACTORES_COMPRAS, ActorId } from '../models/enums';
import { ConfirmacionServicio } from './revision.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.revision-oferta.v1';

/** Concepto de la Coord. de Planeación e Insumos Médicos o del Especialista sobre una oferta. */
export interface ConceptoOferta {
  actor: ActorId;
  aprobada: boolean;
  nota: string | null;
  usuario: string;
  fecha: string;
}

export interface RevisionOfertaRegistro {
  requerimientoId: string;
  ofertaId: string;
  conceptos: ConceptoOferta[];
  confirmacionServicio: ConfirmacionServicio | null;
}

export interface EstadoRevisionOferta {
  coordinacion: ConceptoOferta | null;
  especialista: ConceptoOferta | null;
  confirmacionServicio: ConfirmacionServicio | null;
  /** Coordinación y Especialista aprueban y el servicio confirma (D-011, Cotización). */
  aprobada: boolean;
}

const COORDINACION: ActorId = 'ACT-11';
const ESPECIALISTA: ActorId = 'ACT-12';

/**
 * Revisión de una oferta en Cotización (D-011): la Coord. de Planeación e Insumos Médicos y el Especialista
 * emiten su concepto y el servicio confirma (p. ej. por WhatsApp, con nota). Compras no puede seleccionar la
 * oferta en el comparativo hasta que la revisión esté completa.
 */
@Injectable({ providedIn: 'root' })
export class RevisionOfertaService {
  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);
  private readonly _registros = signal<RevisionOfertaRegistro[]>(leerJson<RevisionOfertaRegistro[]>(CLAVE, []));
  readonly registros = this._registros.asReadonly();

  registroDe(requerimientoId: string, ofertaId: string): RevisionOfertaRegistro {
    return (
      this._registros().find((x) => x.requerimientoId === requerimientoId && x.ofertaId === ofertaId) ?? {
        requerimientoId, ofertaId, conceptos: [], confirmacionServicio: null
      }
    );
  }

  estado(requerimientoId: string, ofertaId: string): EstadoRevisionOferta {
    const reg = this.registroDe(requerimientoId, ofertaId);
    const ultimo = (actor: ActorId) => [...reg.conceptos].reverse().find((c) => c.actor === actor) ?? null;
    const coordinacion = ultimo(COORDINACION);
    const especialista = ultimo(ESPECIALISTA);
    return {
      coordinacion,
      especialista,
      confirmacionServicio: reg.confirmacionServicio,
      aprobada: !!coordinacion?.aprobada && !!especialista?.aprobada && !!reg.confirmacionServicio
    };
  }

  /** Concepto del actor actual (Coordinación o Especialista) sobre la oferta. */
  emitirConcepto(requerimientoId: string, ofertaId: string, aprobada: boolean, nota = ''): RevisionOfertaRegistro {
    const actor = this.usuarios.actor();
    if (actor !== COORDINACION && actor !== ESPECIALISTA) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo la Coord. de Planeación e Insumos Médicos y el Especialista emiten concepto sobre la oferta.');
    }
    this.exigirComparativo(requerimientoId);
    if (!aprobada && !nota.trim()) {
      throw new ServicioError('OBSERVACION_REQUERIDA', 'Indica el motivo cuando el concepto sobre la oferta no es favorable.');
    }
    const usuario = this.usuarios.actual().usuario;
    const c: ConceptoOferta = { actor, aprobada, nota: nota.trim() || null, usuario, fecha: new Date().toISOString() };
    const reg = this.guardar(requerimientoId, ofertaId, (r) => ({ ...r, conceptos: [...r.conceptos, c] }));
    this.bitacora(requerimientoId, 'conceptoOferta', { ofertaId, actor, aprobada });
    return reg;
  }

  /** Confirmación del servicio sobre la oferta (WhatsApp, correo o teléfono); la registra Compras con nota. */
  confirmarServicio(requerimientoId: string, ofertaId: string, medio: ConfirmacionServicio['medio'], nota: string): RevisionOfertaRegistro {
    if (!ACTORES_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Auxiliar o el Profesional Junior de Compras registran la confirmación del servicio.');
    }
    this.exigirComparativo(requerimientoId);
    if (!nota.trim()) {
      throw new ServicioError('OBSERVACION_REQUERIDA', 'Registra la nota de la confirmación del servicio.');
    }
    const c: ConfirmacionServicio = { medio, nota: nota.trim(), usuario: this.usuarios.actual().usuario, fecha: new Date().toISOString() };
    const reg = this.guardar(requerimientoId, ofertaId, (r) => ({ ...r, confirmacionServicio: c }));
    this.bitacora(requerimientoId, 'confirmacionServicioOferta', { ofertaId, medio });
    return reg;
  }

  restablecer(): void {
    this._registros.set([]);
    borrarClave(CLAVE);
  }

  // ---- internos ----
  private exigirComparativo(requerimientoId: string): void {
    const estado = this.reqs.obtener(requerimientoId).estado;
    if (estado !== 'EN_COMPARATIVO') {
      throw new ServicioError('ESTADO_INVALIDO', `La revisión de ofertas se hace con las ofertas cerradas (actual: ${estado}).`);
    }
  }

  private guardar(requerimientoId: string, ofertaId: string, fn: (r: RevisionOfertaRegistro) => RevisionOfertaRegistro): RevisionOfertaRegistro {
    const nuevo = fn(this.registroDe(requerimientoId, ofertaId));
    const lista = [...this._registros().filter((x) => !(x.requerimientoId === requerimientoId && x.ofertaId === ofertaId)), nuevo];
    this._registros.set(lista);
    escribirJson(CLAVE, lista);
    return nuevo;
  }

  private bitacora(requerimientoId: string, evento: string, detalle: Record<string, unknown>): void {
    const estado = this.reqs.obtener(requerimientoId).estado;
    this.traza.registrar({
      requerimientoId, estadoAnterior: estado, estadoNuevo: estado, evento,
      usuario: this.usuarios.actual().usuario, detalle
    });
  }
}
