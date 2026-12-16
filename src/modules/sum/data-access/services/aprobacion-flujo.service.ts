import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '@sahi/common';
import { ACTOR_NOMBRE, DecisionAprobacion } from '../../domain/models/enums';
import { FirmaSolicitud } from '../../domain/pdf-solicitud';
import { Aprobacion, Requerimiento } from '../../domain/models/requerimiento.model';
import { AprobacionService } from './aprobacion.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.aprobaciones.v1';

/** Firma de requerimiento (WI-030): aprobar, o rechazar con observación obligatoria (Especialista/Jefe devuelven; Gerencia rechaza). */
export type AccionAprobacion = 'APROBAR' | 'RECHAZAR';

/**
 * Decisiones de firma (A24 API-007/008, RULE-004, RULE-029). Valida rol, estado y nivel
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

  historial(requerimientoId: string): Aprobacion[] {
    return this._registros().filter((a) => a.requerimientoId === requerimientoId);
  }

  /** ¿El usuario actual es el firmante requerido para el nivel? */
  puedeFirmar(nivel: number): boolean {
    const cfg = this.config.configDe(nivel);
    return !!cfg && cfg.activo && cfg.rol === this.usuarios.actor();
  }

  /** API-008: decide la firma del nivel `nivel` del requerimiento. */
  async decidir(requerimientoId: string, nivel: number, accion: AccionAprobacion, observacion = ''): Promise<Requerimiento> {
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
    if (accion === 'RECHAZAR' && !obs) {
      throw new ServicioError('OBSERVACION_REQUERIDA', 'La observación es obligatoria para rechazar.');
    }
    const nuevo = this.reqs.aplicar(
      requerimientoId,
      accion === 'APROBAR' ? 'aprobar' : 'rechazar',
      { nivelActual: nivel, nivelesActivos: this.config.nivelesActivos(), motivo: obs },
      undefined,
      { nivel, observacion: obs || null, motivo: obs || null }
    );
    const decision: DecisionAprobacion = accion === 'APROBAR' ? 'APROBADO' : nuevo.etapa === 'DEVUELTO' ? 'DEVUELTO' : 'RECHAZADO';
    await this.registrar(r, nivel, cfg.rol, decision, obs, nuevo.estado);
    await this.reqs.documentarFormato(nuevo, this.firmasDe(nuevo.id), `Firma nivel ${nivel}: ${cfg.nombre}`);
    // La última firma (Gerencia) pasa la solicitud a Aprobado y avisa a Planeación (WI-030).
    if (nuevo.etapa === 'APROBADO') this.notificarCompras(nuevo);
    return nuevo;
  }

  /** Correo simulado a la Coord. de Planeación e Insumos Médicos: el requerimiento ya está firmado. */
  private notificarCompras(r: Requerimiento): void {
    this.outbox.encolar({
      requerimientoId: r.id,
      destinatario: 'planeacion@fcv.org',
      asunto: `Solicitud ${r.numero} firmada: queda Aprobada`,
      cuerpo: `La solicitud ${r.numero} completó las tres firmas electrónicas y está lista para la validación de Planeación.`
    });
  }

  private firmasDe(requerimientoId: string): FirmaSolicitud[] {
    return this._registros()
      .filter((a) => a.requerimientoId === requerimientoId && a.decision === 'APROBADO')
      .map((a) => ({ nivel: a.nivel, cargo: '', usuario: a.usuario ?? '', fecha: a.fecha ?? '' }));
  }

  restablecer(): void {
    this._registros.set([]);
    borrarClave(CLAVE);
  }

  /** Carga las firmas de los casos de demo (WI-042). */
  cargarDemo(registros: Aprobacion[]): void {
    this._registros.set(registros);
    escribirJson(CLAVE, registros);
  }

  private async registrar(
    r: Requerimiento, nivel: number, rol: string,
    decision: DecisionAprobacion, obs: string, estadoResultante: string
  ): Promise<void> {
    const u = this.usuarios.actual();
    const a: Aprobacion = {
      requerimientoId: r.id, tipo: 'REQUERIMIENTO', nivel, rolRequerido: rol, decision, observacion: obs || null,
      usuario: u.usuario, fecha: new Date().toISOString()
    };
    this._registros.update((l) => [...l, a]);
    escribirJson(CLAVE, this._registros());
    // RULE-027: la decisión queda como documento del expediente.
    await this.expediente.registrarDocumentoSistema(
      r.id,
      { tipo: 'APROBACION_NIVEL', titulo: `Aprobación nivel ${nivel} — ${decision}`, entidadOrigen: `${r.id}:N${nivel}` },
      [`REQ-ID: ${r.numero}`, `Nivel: ${nivel}`, `Decision: ${decision}`, `Usuario: ${u.usuario}`, `Observacion: ${obs || '-'}`, `Estado resultante: ${estadoResultante}`]
    );
  }
}
