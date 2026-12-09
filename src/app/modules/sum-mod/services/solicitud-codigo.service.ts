import { Injectable, inject, signal } from '@angular/core';
import { escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { SOLICITUDES_CODIGO_DEMO } from '../data/seed.mock';
import { SolicitudCodigo } from '../models/solicitud-codigo.model';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.solicitudes-codigo.v1';

/**
 * Solicitudes de creación de código (WI-039). Tres estados: Pendiente, Devuelta y Creada. Tablas Básicas la devuelve al
 * auxiliar con una observación obligatoria (Devuelta) y la observación queda en la bitácora del requerimiento.
 * La creación del código vive en `CatalogacionService.crearCodigo`.
 */
@Injectable({ providedIn: 'root' })
export class SolicitudCodigoService {
  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _lista = signal<SolicitudCodigo[]>(leerJson<SolicitudCodigo[]>(CLAVE, SOLICITUDES_CODIGO_DEMO));
  readonly lista = this._lista.asReadonly();

  pendientes(): SolicitudCodigo[] { return this._lista().filter((s) => s.estado === 'PENDIENTE'); }

  obtener(id: string): SolicitudCodigo {
    const s = this._lista().find((x) => x.id === id);
    if (!s) throw new ServicioError('NO_ENCONTRADO', 'La solicitud de código no existe.');
    return s;
  }

  /** Solicitud de código de una línea (insumo) del requerimiento; por omisión la primera. */
  deRequerimiento(requerimientoId: string, linea = 0): SolicitudCodigo | undefined {
    return this._lista().find((s) => s.requerimientoId === requerimientoId && (s.lineaIndex ?? 0) === linea);
  }

  /** Todas las solicitudes de código del requerimiento (una por insumo sin código). */
  delRequerimiento(requerimientoId: string): SolicitudCodigo[] {
    return this._lista().filter((s) => s.requerimientoId === requerimientoId);
  }

  /** Alguna solicitud del requerimiento espera que el auxiliar complete soportes y la reenvíe. */
  devueltaAlAuxiliar(requerimientoId: string): boolean {
    return this.delRequerimiento(requerimientoId).some((s) => s.estado === 'DEVUELTA');
  }

  /** Crea o reemplaza la solicitud (uso interno de Catalogación). */
  guardar(s: SolicitudCodigo): SolicitudCodigo {
    this._lista.update((l) => [...l.filter((x) => x.id !== s.id), s]);
    escribirJson(CLAVE, this._lista());
    return s;
  }

  /** «Devolver al auxiliar»: exige observación; la solicitud pasa a Devuelta. */
  devolver(id: string, observacion: string): SolicitudCodigo {
    if (this.usuarios.actor() !== 'ACT-16') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Tablas Básicas devuelve solicitudes de código.');
    }
    const obs = observacion?.trim() ?? '';
    if (!obs) throw new ServicioError('OBSERVACION_REQUERIDA', 'La observación es obligatoria para devolver al auxiliar.', ['observacion']);
    const s = this.obtener(id);
    if (s.estado !== 'PENDIENTE') throw new ServicioError('ESTADO_INVALIDO', 'Solo se devuelve una solicitud pendiente.');
    const usuario = this.usuarios.actual().usuario;
    const nueva = this.guardar({ ...s, estado: 'DEVUELTA', devolucion: { observacion: obs, usuario, fecha: new Date().toISOString() } });
    if (s.requerimientoId) {
      const r = this.reqs.obtener(s.requerimientoId);
      this.traza.registrar({
        requerimientoId: r.id, estadoAnterior: r.etapa, estadoNuevo: r.etapa, evento: 'devolverSolicitudCodigo', usuario,
        detalle: { motivo: obs }
      });
    }
    return nueva;
  }

  recargar(): void { this._lista.set(leerJson<SolicitudCodigo[]>(CLAVE, SOLICITUDES_CODIGO_DEMO)); }

  /** Vuelve a los datos demo. */
  restablecer(): void {
    this._lista.set(structuredClone(SOLICITUDES_CODIGO_DEMO));
    escribirJson(CLAVE, this._lista());
  }
}
