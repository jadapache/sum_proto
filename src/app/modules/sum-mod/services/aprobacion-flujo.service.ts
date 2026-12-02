import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ACTOR_NOMBRE, DecisionAprobacion } from '../models/enums';
import { FirmaSolicitud } from '../domain/pdf-solicitud';
import { Aprobacion, Requerimiento } from '../models/requerimiento.model';
import { AprobacionService } from './aprobacion.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.aprobaciones.v1';

/** Firma de requerimiento: solo aprobar (D-011: nunca se rechaza ni se devuelve). El sobrecosto sí admite rechazo. */
export type AccionAprobacion = 'APROBAR' | 'RECHAZAR';

/**
 * Decisiones de firma (A24 API-007/008, RULE-004, RULE-012, RULE-029). Valida rol, estado y nivel
 * en el servicio: la UI no es el único control (TEST-008).
 */
@Injectable({ providedIn: 'root' })
export class AprobacionFlujoService {
  private readonly reqs = inject(RequerimientoService);
  private readonly config = inject(AprobacionService);
  private readonly usuarios = inject(UsuarioService);
  private readonly expediente = inject(ExpedienteService);
  private readonly outbox = inject(CorreoOutboxService);

  private readonly _registros = signal<Aprobacion[]>(leerJson<Aprobacion[]>(CLAVE, []));
  readonly registros = this._registros.asReadonly();

  /** Requerimientos esperando la firma del nivel indicado (API-007); sin nivel, todos los que esperan alguna firma. */
  pendientes(nivel: number | null): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'PENDIENTE_APROBACION' && (nivel === null || r.nivelAprobacionActual === nivel));
  }

  pendientesSobrecosto(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'PENDIENTE_APROB_SOBRECOSTO');
  }

  historial(requerimientoId: string): Aprobacion[] {
    return this._registros().filter((a) => a.requerimientoId === requerimientoId);
  }

  /** ¿El usuario actual es el firmante requerido para el nivel? */
  puedeFirmar(nivel: number): boolean {
    const cfg = this.config.configDe(nivel);
    return !!cfg && cfg.activo && cfg.rol === this.usuarios.actor();
  }

  /** API-008: decide la firma del nivel `nivel` del requerimiento. */
  async decidir(requerimientoId: string, nivel: number, accion: 'APROBAR', observacion = ''): Promise<Requerimiento> {
    if (accion !== 'APROBAR') {
      throw new ServicioError('ESTADO_INVALIDO', 'Una solicitud no se rechaza ni se devuelve: solo se firma o la cancela el Servicio.');
    }
    const cfg = this.config.configDe(nivel);
    if (!cfg || !cfg.activo) {
      throw new ServicioError('ESTADO_INVALIDO', 'El nivel de aprobación no está activo para insumos médicos.');
    }
    if (cfg.rol !== this.usuarios.actor()) {
      throw new ServicioError('ROL_NO_AUTORIZADO', `Solo ${ACTOR_NOMBRE[cfg.rol as keyof typeof ACTOR_NOMBRE] ?? cfg.rol} puede firmar el nivel ${nivel}.`);
    }
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'PENDIENTE_APROBACION' || r.nivelAprobacionActual !== nivel) {
      throw new ServicioError('ESTADO_INVALIDO', 'La solicitud ya no está pendiente de este nivel (puede haberse decidido en otra bandeja).');
    }
    const obs = observacion.trim();
    const nuevo = this.reqs.aplicar(
      requerimientoId,
      'aprobar',
      { nivelActual: nivel, nivelesActivos: this.config.nivelesActivos(), motivo: obs },
      undefined,
      { nivel, observacion: obs || null, motivo: obs || null }
    );
    await this.registrar(r, 'REQUERIMIENTO', nivel, cfg.rol, accion, obs, nuevo.estado);
    await this.reqs.documentarFormato(nuevo, this.firmasDe(nuevo.id), `Firma nivel ${nivel}: ${cfg.nombre}`);
    // La última firma (Analista Junior de Calidad) pasa la solicitud a Aprobado y avisa a Compras (D-014).
    if (nuevo.etapa === 'APROBADO') this.notificarCompras(nuevo);
    return nuevo;
  }

  /** Aprobación de sobrecosto por Gerencia (RULE-012): aprobar → ADJUDICADO; rechazar → EN_COMPARATIVO. */
  async decidirSobrecosto(requerimientoId: string, accion: AccionAprobacion, observacion = ''): Promise<Requerimiento> {
    if (this.usuarios.actor() !== 'ACT-04') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Gerencia puede decidir el sobrecosto.');
    }
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'PENDIENTE_APROB_SOBRECOSTO' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', 'La solicitud no está pendiente de aprobación de sobrecosto.');
    }
    const obs = observacion.trim();
    const nuevo = this.reqs.aplicar(
      requerimientoId,
      accion === 'APROBAR' ? 'aprobarSobrecosto' : 'rechazarSobrecosto',
      { motivo: obs },
      undefined,
      { observacion: obs || null, motivo: obs || null }
    );
    await this.registrar(r, 'SOBRECOSTO', 3, 'ACT-04', accion, obs, nuevo.estado);
    return nuevo;
  }

  /** Correo simulado al Profesional Junior / Auxiliar de Compras: la solicitud ya está firmada. */
  private notificarCompras(r: Requerimiento): void {
    this.outbox.encolar({
      requerimientoId: r.id,
      destinatario: 'compras@fcv.org',
      asunto: `Solicitud ${r.numero} firmada: queda Aprobada`,
      cuerpo: `La solicitud ${r.numero} completó las firmas electrónicas y está lista para validar existencias u homólogo.`
    });
  }

  private firmasDe(requerimientoId: string): FirmaSolicitud[] {
    return this._registros()
      .filter((a) => a.requerimientoId === requerimientoId && a.tipo === 'REQUERIMIENTO' && a.decision === 'APROBADO')
      .map((a) => ({ nivel: a.nivel, cargo: '', usuario: a.usuario ?? '', fecha: a.fecha ?? '' }));
  }

  restablecer(): void {
    this._registros.set([]);
    borrarClave(CLAVE);
  }

  private async registrar(
    r: Requerimiento, tipo: Aprobacion['tipo'], nivel: number, rol: string,
    accion: AccionAprobacion, obs: string, estadoResultante: string
  ): Promise<void> {
    const decision: DecisionAprobacion = accion === 'APROBAR' ? 'APROBADO' : 'RECHAZADO';
    const u = this.usuarios.actual();
    const a: Aprobacion = {
      requerimientoId: r.id, tipo, nivel, rolRequerido: rol, decision, observacion: obs || null,
      usuario: u.usuario, fecha: new Date().toISOString()
    };
    this._registros.update((l) => [...l, a]);
    escribirJson(CLAVE, this._registros());
    // RULE-027: la decisión queda como documento del expediente.
    await this.expediente.registrarDocumentoSistema(
      r.id,
      { tipo: tipo === 'SOBRECOSTO' ? 'APROBACION_SOBRECOSTO' : 'APROBACION_NIVEL', titulo: `${tipo === 'SOBRECOSTO' ? 'Sobrecosto' : 'Aprobación nivel ' + nivel} — ${decision}`, entidadOrigen: `${r.id}:N${nivel}` },
      [`REQ-ID: ${r.numero}`, `Tipo: ${tipo}`, `Nivel: ${nivel}`, `Decision: ${decision}`, `Usuario: ${u.usuario}`, `Observacion: ${obs || '-'}`, `Estado resultante: ${estadoResultante}`]
    );
  }
}
