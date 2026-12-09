import { Injectable, inject, signal } from '@angular/core';
import { DocumentoStorage } from '../../../core/storage/documento-storage';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { ArchivoEntrada, generarPdfSimple, validarPdf } from '../domain/pdf';
import { EtapasRequerimiento } from '../domain/etapas-requerimiento';
import { ACTOR_NOMBRE, ActorId } from '../models/enums';
import { DocumentoExpediente, Expediente, Requerimiento, VersionDocumento } from '../models/requerimiento.model';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const CLAVE_DOCS = 'sum.expediente.documentos.v1';
const CLAVE_VERS = 'sum.expediente.versiones.v1';

export interface NuevoDocumento {
  tipo: string;
  titulo: string;
  origen?: 'MANUAL' | 'SISTEMA';
  entidadOrigen?: string | null;
}

export interface EncabezadoExpediente extends Expediente {
  actorPendienteNombre: string | null;
  /** Milisegundos en la etapa actual (RULE-028). */
  tiempoEnEtapaMs: number;
}

/**
 * Expediente documental por requerimiento (D-006, FEATURE-026). Metadatos en localStorage,
 * binarios en IndexedDB. No existe operación de borrado ni de sobrescritura (RULE-026).
 */
@Injectable({ providedIn: 'root' })
export class ExpedienteService {
  private readonly storage = inject(DocumentoStorage);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _docs = signal<DocumentoExpediente[]>(leerJson(CLAVE_DOCS, []));
  private readonly _vers = signal<VersionDocumento[]>(leerJson(CLAVE_VERS, []));
  readonly documentos = this._docs.asReadonly();
  readonly versiones = this._vers.asReadonly();

  /** RULE-025: actores internos ven cualquier expediente; el servicio solicitante solo el de su ubicación (A14). */
  puedeVer(req: Requerimiento, actor: ActorId = this.usuarios.actor()): boolean {
    if (actor !== 'ACT-01' && actor !== 'ACT-13') return true; // Servicio y su Jefe solo ven su ubicación
    const u = this.usuarios.actual();
    return u.ubicacionId === null || u.ubicacionId === req.ubicacionId;
  }

  documentosDe(requerimientoId: string): DocumentoExpediente[] {
    return this._docs().filter((d) => d.expedienteId === requerimientoId);
  }

  versionesDe(documentoId: string): VersionDocumento[] {
    return this._vers().filter((v) => v.documentoId === documentoId).sort((a, b) => a.version - b.version);
  }

  vigente(documentoId: string): VersionDocumento | undefined {
    return this.versionesDe(documentoId).at(-1);
  }

  /** RULE-028: etapa, actor pendiente y tiempo en etapa (desde el último evento de trazabilidad). */
  encabezado(req: Requerimiento, ahora = Date.now()): EncabezadoExpediente {
    const eventos = this.traza.porRequerimiento(req.id);
    const desde = eventos.at(-1)?.fecha ?? req.fechaRegistro;
    const actores = req.cancelacion ? [] : EtapasRequerimiento.actorPendiente(req.etapa, req.nivelAprobacionActual);
    return {
      requerimientoId: req.id,
      etapaActual: req.etapa,
      actorPendienteRol: actores.length ? actores.join(' / ') : null,
      actorPendienteNombre: actores.length ? actores.map((a) => ACTOR_NOMBRE[a]).join(' / ') : null,
      actorPendienteUsuario: null,
      desde,
      tiempoEnEtapaMs: Math.max(0, ahora - new Date(desde).getTime())
    };
  }

  /** Crea un documento con su versión 1. Valida PDF ≤ 10 MB antes de guardar (RULE-031). */
  async agregarDocumento(
    requerimientoId: string,
    doc: NuevoDocumento,
    archivo: ArchivoEntrada,
    comentario: string | null = null
  ): Promise<{ documento: DocumentoExpediente; version: VersionDocumento }> {
    validarPdf(archivo);
    const documento: DocumentoExpediente = {
      id: crypto.randomUUID(),
      expedienteId: requerimientoId,
      tipo: doc.tipo,
      titulo: doc.titulo,
      origen: doc.origen ?? 'MANUAL',
      entidadOrigen: doc.entidadOrigen ?? null
    };
    const version = await this.guardarVersion(documento.id, 1, archivo, comentario);
    this._docs.update((l) => [...l, documento]);
    escribirJson(CLAVE_DOCS, this._docs());
    return { documento, version };
  }

  /** Reemplazar = versión n+1; la anterior queda consultable (RULE-026). */
  async nuevaVersion(documentoId: string, archivo: ArchivoEntrada, comentario: string | null = null): Promise<VersionDocumento> {
    if (!this._docs().some((d) => d.id === documentoId)) {
      throw new ServicioError('NO_ENCONTRADO', `Documento ${documentoId} no existe.`);
    }
    validarPdf(archivo);
    const n = (this.vigente(documentoId)?.version ?? 0) + 1;
    return this.guardarVersion(documentoId, n, archivo, comentario);
  }

  /** RULE-027: registra un documento/registro generado por el sistema, emitido como PDF. */
  registrarDocumentoSistema(
    requerimientoId: string,
    doc: Omit<NuevoDocumento, 'origen'>,
    contenido: string[] | Uint8Array
  ): Promise<{ documento: DocumentoExpediente; version: VersionDocumento }> {
    const bytes = contenido instanceof Uint8Array ? contenido : generarPdfSimple(doc.titulo, contenido);
    return this.agregarDocumento(
      requerimientoId,
      { ...doc, origen: 'SISTEMA' },
      { nombre: `${doc.tipo}.pdf`, mime: 'application/pdf', bytes },
      'Generado automáticamente'
    );
  }

  /** Documento del sistema con versiones: la primera vez lo crea; después agrega la versión n+1 (RULE-026/027). */
  async registrarVersionSistema(
    requerimientoId: string,
    doc: Omit<NuevoDocumento, 'origen'>,
    contenido: string[] | Uint8Array,
    comentario: string
  ): Promise<VersionDocumento> {
    const existente = this.documentosDe(requerimientoId).find((d) => d.tipo === doc.tipo && d.entidadOrigen === doc.entidadOrigen);
    if (!existente) return (await this.registrarDocumentoSistema(requerimientoId, doc, contenido)).version;
    const bytes = contenido instanceof Uint8Array ? contenido : generarPdfSimple(doc.titulo, contenido);
    return this.nuevaVersion(existente.id, { nombre: `${doc.tipo}.pdf`, mime: 'application/pdf', bytes }, comentario);
  }

  async leerBinario(v: VersionDocumento): Promise<ArrayBuffer | null> {
    return this.storage.leer(v.blobRef);
  }

  async restablecer(): Promise<void> {
    this._docs.set([]);
    this._vers.set([]);
    borrarClave(CLAVE_DOCS);
    borrarClave(CLAVE_VERS);
    await this.storage.borrarTodo();
  }

  private async guardarVersion(
    documentoId: string,
    version: number,
    a: ArchivoEntrada,
    comentario: string | null
  ): Promise<VersionDocumento> {
    const copia = a.bytes.slice().buffer as ArrayBuffer;
    const hash = await sha256(copia);
    const blobRef = `${documentoId}:v${version}`;
    await this.storage.guardar(blobRef, copia);
    const v: VersionDocumento = {
      documentoId, version, nombreArchivo: a.nombre, mime: 'application/pdf', tamano: a.bytes.byteLength,
      hashSha256: hash, blobRef, autor: this.usuarios.actual().usuario, fecha: new Date().toISOString(), comentario
    };
    this._vers.update((l) => [...l, v]);
    escribirJson(CLAVE_VERS, this._vers());
    return v;
  }
}

async function sha256(buf: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
