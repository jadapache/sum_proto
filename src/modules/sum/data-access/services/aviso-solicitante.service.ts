import { Injectable, inject } from '@angular/core';
import { CorreoOutbox } from '../../domain/models/correo.model';
import { Requerimiento } from '../../domain/models/requerimiento.model';
import { CorreoOutboxService } from './correo-outbox.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

/** Roles que pueden avisar al solicitante: Compras (Auxiliar y Junior), Coord. de Planeación y Especialista. */
const ROLES_AVISO = ['ACT-05', 'ACT-11', 'ACT-12', 'ACT-15'];

/**
 * Aviso manual por correo al solicitante de la requisición (correo del formato R-DCS 101-01). Reemplaza la confirmación
 * por WhatsApp: todo se decide en el sistema y el correo solo informa, cuando el usuario lo decide (sin envíos automáticos).
 */
@Injectable({ providedIn: 'root' })
export class AvisoSolicitanteService {
  private readonly outbox = inject(CorreoOutboxService);
  private readonly usuarios = inject(UsuarioService);
  private readonly traza = inject(TrazabilidadService);

  /** Correo registrado del solicitante, o null si la requisición no lo trae. */
  destinatario(r: Pick<Requerimiento, 'contactos'>): string | null {
    return r.contactos?.solicitanteCorreo?.trim() || null;
  }

  puedeEnviar(): boolean {
    return ROLES_AVISO.includes(this.usuarios.actor());
  }

  enviar(r: Requerimiento, asunto: string, cuerpo: string): CorreoOutbox {
    if (!this.puedeEnviar()) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Compras, la Coord. de Planeación o el Especialista pueden enviar el aviso al solicitante.');
    }
    const destinatario = this.destinatario(r);
    if (!destinatario) {
      throw new ServicioError('VALIDACION', 'La requisición no tiene correo del solicitante registrado.');
    }
    const c = this.outbox.encolar({ requerimientoId: r.id, destinatario, asunto, cuerpo });
    this.traza.registrar({
      requerimientoId: r.id, estadoAnterior: r.etapa, estadoNuevo: r.etapa, evento: 'avisoSolicitante',
      usuario: this.usuarios.actual().usuario, detalle: { destinatario, asunto }
    });
    return c;
  }
}
