import { ACTORES_COMPRAS } from '../models/enums';
import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ArchivoEntrada } from '../domain/pdf';
import { Requerimiento } from '../models/requerimiento.model';
import { AvalTecnico, DocumentacionSanitaria, NivelRiesgo, NIVELES_RIESGO, udiObligatorio } from '../models/validacion-tecnica.model';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const CLAVE_DOCS = 'sum.validacion.docs.v1';
const CLAVE_AVAL = 'sum.validacion.aval.v1';

export interface DatosDocumentacion {
  nivelRiesgo: NivelRiesgo;
  invimaNumero: string;
  invimaVigencia: string;
  invimaVerificado: boolean;
  udi?: string | null;
  fichaTecnica: ArchivoEntrada;
}

/**
 * Validación técnica de insumo nuevo (A24 API-012/013; RULE-007..009; TR-13).
 * Carga de documentación: Auxiliar de Compras (ACT-05). Aval: Servicio solicitante (ACT-01, Q-018 abierta).
 * La consulta al portal INVIMA queda fuera de alcance: se registra la verificación manual.
 */
@Injectable({ providedIn: 'root' })
export class ValidacionTecnicaService {
  private readonly reqs = inject(RequerimientoService);
  private readonly expediente = inject(ExpedienteService);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _docs = signal<DocumentacionSanitaria[]>(leerJson<DocumentacionSanitaria[]>(CLAVE_DOCS, []));
  private readonly _avales = signal<AvalTecnico[]>(leerJson<AvalTecnico[]>(CLAVE_AVAL, []));
  readonly documentaciones = this._docs.asReadonly();
  readonly avales = this._avales.asReadonly();

  documentacionDe(requerimientoId: string): DocumentacionSanitaria | undefined {
    return this._docs().find((d) => d.requerimientoId === requerimientoId);
  }

  avalesDe(requerimientoId: string): AvalTecnico[] {
    return this._avales().filter((a) => a.requerimientoId === requerimientoId);
  }

  /** Requerimientos esperando validación técnica (RULE-007: insumo nuevo). */
  pendientes(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'EN_VALIDACION_TECNICA');
  }

  /** RULE-008: ficha técnica (PDF) + INVIMA vigente + UDI si IIB/III. Reemplaza la carga previa (nueva versión). */
  async cargarDocumentacion(requerimientoId: string, datos: DatosDocumentacion, hoy = new Date()): Promise<DocumentacionSanitaria> {
    if (!ACTORES_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Auxiliar de Compras carga la documentación sanitaria.');
    }
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'EN_VALIDACION_TECNICA' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `La documentación se carga en EN_VALIDACION_TECNICA (actual: ${r.estado}).`);
    }
    this.validar(datos, hoy);
    const previa = this.documentacionDe(requerimientoId);
    let fichaDocumentoId: string;
    if (previa) {
      await this.expediente.nuevaVersion(previa.fichaDocumentoId, datos.fichaTecnica, 'Ficha técnica actualizada');
      fichaDocumentoId = previa.fichaDocumentoId;
    } else {
      const { documento } = await this.expediente.agregarDocumento(
        requerimientoId,
        { tipo: 'FICHA_TECNICA', titulo: `Ficha técnica ${r.numero}`, entidadOrigen: requerimientoId },
        datos.fichaTecnica
      );
      fichaDocumentoId = documento.id;
    }
    const usuario = this.usuarios.actual().usuario;
    const doc: DocumentacionSanitaria = {
      requerimientoId, nivelRiesgo: datos.nivelRiesgo, invimaNumero: datos.invimaNumero.trim(),
      invimaVigencia: datos.invimaVigencia, invimaVerificado: datos.invimaVerificado,
      udi: datos.udi?.trim() || null, fichaDocumentoId, usuario, fecha: new Date().toISOString()
    };
    this._docs.set([...this._docs().filter((d) => d.requerimientoId !== requerimientoId), doc]);
    escribirJson(CLAVE_DOCS, this._docs());
    this.traza.registrar({
      requerimientoId, estadoAnterior: r.etapa, estadoNuevo: r.etapa, evento: 'cargarDocumentacionSanitaria', usuario,
      detalle: { nivelRiesgo: doc.nivelRiesgo, invimaNumero: doc.invimaNumero }
    });
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'REGISTRO_INVIMA', titulo: `Registro INVIMA ${doc.invimaNumero} - ${r.numero}`, entidadOrigen: requerimientoId },
      [`REQ-ID: ${r.numero}`, `Registro INVIMA: ${doc.invimaNumero}`, `Vigencia: ${doc.invimaVigencia}`,
        `Verificado manualmente: ${doc.invimaVerificado ? 'Si' : 'No'}`, `Nivel de riesgo: ${doc.nivelRiesgo}`,
        `UDI: ${doc.udi ?? 'No aplica'}`, `Cargado por: ${usuario}`]
    );
    return doc;
  }

  /** ¿La documentación cumple RULE-008? (ficha + INVIMA vigente y verificado + UDI si aplica). */
  estaCompleta(requerimientoId: string, hoy = new Date()): boolean {
    const d = this.documentacionDe(requerimientoId);
    if (!d || !d.invimaVerificado || !d.invimaNumero) return false;
    if (new Date(d.invimaVigencia + 'T23:59:59') <= hoy) return false;
    return !(udiObligatorio(d.nivelRiesgo) && !d.udi);
  }

  /** API-013 / RULE-009: el Servicio solicitante otorga (TR-13) o niega el aval con observación. */
  async decidirAval(requerimientoId: string, decision: 'OTORGAR' | 'NEGAR', observacion: string): Promise<Requerimiento> {
    if (this.usuarios.actor() !== 'ACT-01') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Servicio solicitante otorga o niega el aval técnico.');
    }
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'EN_VALIDACION_TECNICA' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `El aval se decide en EN_VALIDACION_TECNICA (actual: ${r.estado}).`);
    }
    if (!observacion?.trim()) {
      throw new ServicioError('OBSERVACION_REQUERIDA', 'La observación del aval es obligatoria.', ['observacion']);
    }
    const completa = this.estaCompleta(requerimientoId);
    if (decision === 'OTORGAR' && !completa) {
      throw new ServicioError('DOCUMENTACION_INCOMPLETA', 'No se puede otorgar el aval con documentación sanitaria incompleta.');
    }
    const usuario = this.usuarios.actual().usuario;
    const aval: AvalTecnico = {
      requerimientoId, decision: decision === 'OTORGAR' ? 'OTORGADO' : 'NEGADO',
      observacion: observacion.trim(), usuario, fecha: new Date().toISOString()
    };
    let nuevo = r;
    if (decision === 'OTORGAR') {
      nuevo = this.reqs.aplicar(requerimientoId, 'otorgarAval', { documentosSanitariosCompletos: true }, usuario, { observacion: aval.observacion });
    } else {
      this.traza.registrar({
        requerimientoId, estadoAnterior: r.etapa, estadoNuevo: r.etapa, evento: 'negarAval', usuario,
        detalle: { observacion: aval.observacion }
      });
    }
    this._avales.update((l) => [...l, aval]);
    escribirJson(CLAVE_AVAL, this._avales());
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'AVAL_TECNICO', titulo: `Aval técnico (${aval.decision}) - ${r.numero}`, entidadOrigen: requerimientoId },
      [`REQ-ID: ${r.numero}`, `Decision: ${aval.decision}`, `Observacion: ${aval.observacion}`, `Usuario: ${usuario}`, `Fecha: ${aval.fecha}`]
    );
    return nuevo;
  }

  restablecer(): void {
    this._docs.set([]);
    this._avales.set([]);
    borrarClave(CLAVE_DOCS);
    borrarClave(CLAVE_AVAL);
  }

  private validar(d: DatosDocumentacion, hoy: Date): void {
    const mal: string[] = [];
    if (!NIVELES_RIESGO.includes(d.nivelRiesgo)) mal.push('nivelRiesgo');
    if (!d.invimaNumero?.trim()) mal.push('invimaNumero');
    if (!d.invimaVigencia || Number.isNaN(Date.parse(d.invimaVigencia))) mal.push('invimaVigencia');
    if (!d.fichaTecnica) mal.push('fichaTecnica');
    if (mal.length) throw new ServicioError('VALIDACION', `Datos obligatorios incompletos: ${mal.join(', ')}.`, mal);
    if (new Date(d.invimaVigencia + 'T23:59:59') <= hoy) {
      throw new ServicioError('INVIMA_VENCIDO', 'El registro INVIMA está vencido (vigencia anterior a hoy).', ['invimaVigencia']);
    }
    if (udiObligatorio(d.nivelRiesgo) && !d.udi?.trim()) {
      throw new ServicioError('UDI_REQUERIDO', `El UDI es obligatorio para riesgo ${d.nivelRiesgo} (RULE-008).`, ['udi']);
    }
  }
}
