import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { carrilDe, progresoCarriles } from '../../domain/carril';
import { tiempoEnEtapa } from '../grilla/tiempo-en-etapa';
import { EtapasRequerimiento } from '../../domain/etapas-requerimiento';
import { desdeFile } from '../../domain/pdf';
import { DocumentoExpediente, Requerimiento, VersionDocumento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ServicioError } from '../../services/servicio-error';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { ItemsSolicitudComponent } from '../items-solicitud/items-solicitud.component';
import { GuiaEtapaComponent } from '../guia-etapa/guia-etapa.component';
import { ValidacionPlaneacionComponent } from './validacion-planeacion.component';

type Pestana = 'timeline' | 'documentos' | 'relacionados';
const ENTIDADES_RELACIONADAS = ['RFQ', 'COTIZACION', 'OC', 'RECEPCION'];

/**
 * UI-L-13 Expediente documental (FEATURE-025/026, D-006). Drawer lateral que cada pantalla del
 * proceso incluye con `<app-expediente-drawer />`; se abre con `RequerimientoContextService.abrirExpediente`.
 * Solo lectura salvo para el actor con acción vigente; nunca elimina documentos (RULE-026).
 */
import { EstadoFlujoPipe } from '../estado-flujo.pipe';
import { resumenItems } from '../../domain/items-requerimiento';

@Component({
  selector: 'app-expediente-drawer',
  standalone: true,
  imports: [DatePipe, DecimalPipe, GuiaEtapaComponent, EstadoFlujoPipe, ItemsSolicitudComponent, ValidacionPlaneacionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './expediente-drawer.component.html',
  styleUrl: './expediente-drawer.component.css'
})
export class ExpedienteDrawerComponent {
  private readonly ctx = inject(RequerimientoContextService);
  private readonly reqs = inject(RequerimientoService);
  private readonly exp = inject(ExpedienteService);
  private readonly traza = inject(TrazabilidadService);
  private readonly catalogo = inject(CatalogoService);
  private readonly usuarios = inject(UsuarioService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly pestana = signal<Pestana>('timeline');
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly visor = signal<{ titulo: string; url: SafeResourceUrl; crudo: string } | null>(null);
  readonly historialDe = signal<string | null>(null);
  readonly tituloNuevo = signal('');

  readonly id = this.ctx.expedienteAbiertoId;

  readonly req = computed<Requerimiento | null>(() => {
    const id = this.id();
    if (!id) return null;
    return this.reqs.lista().find((r) => r.id === id) ?? null;
  });
  readonly permitido = computed(() => {
    const r = this.req();
    return !!r && this.exp.puedeVer(r, this.usuarios.actor());
  });
  readonly encabezado = computed(() => {
    const r = this.req();
    return r ? this.exp.encabezado(r) : null;
  });
  readonly insumo = computed(() => {
    const r = this.req();
    if (!r) return '';
    return resumenItems(r, (id) => this.catalogo.producto(id)?.nombre);
  });
  readonly servicio = computed(() => {
    const r = this.req();
    return r ? `${this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? ''} (${r.sedeId})` : '';
  });
  /** Desde la revisión de Planeación el panel de insumos incluye existencia, homólogo y «¿cubre?». */
  readonly conValidacion = computed(() => ['APROBADO', 'VERIFICADO', 'ATENDIDO'].includes(this.req()?.etapa ?? ''));
  /** «1 día y 8 horas en esta etapa». */
  readonly tiempoEtapa = computed(() => {
    const e = this.encabezado();
    return e ? tiempoEnEtapa(new Date(Date.now() - e.tiempoEnEtapaMs).toISOString()) : '';
  });
  readonly carriles = computed(() => (this.req() ? progresoCarriles(this.req()!.etapa) : []));
  readonly carril = computed(() => (this.req() ? carrilDe(this.req()!.etapa) : ''));
  readonly eventos = computed(() => {
    const id = this.id();
    // depende de la señal para refrescar al registrar eventos
    this.traza.eventos();
    return id ? this.traza.porRequerimiento(id) : [];
  });
  readonly firmas = computed(() =>
    this.eventos().filter((e) => ['aprobar', 'rechazar', 'devolver', 'aprobarSobrecosto', 'rechazarSobrecosto'].includes(e.evento))
  );
  readonly documentos = computed(() => {
    this.exp.documentos();
    this.exp.versiones();
    const id = this.id();
    return id
      ? this.exp.documentosDe(id).map((d) => ({ doc: d, vigente: this.exp.vigente(d.id)!, versiones: this.exp.versionesDe(d.id).length }))
      : [];
  });
  readonly relacionados = computed(() =>
    this.documentos().filter((x) => ENTIDADES_RELACIONADAS.some((e) => (x.doc.tipo + (x.doc.entidadOrigen ?? '')).toUpperCase().includes(e)))
  );
  readonly historial = computed(() => {
    this.exp.versiones();
    const d = this.historialDe();
    return d ? this.exp.versionesDe(d) : [];
  });

  /** Solo el actor con acción vigente carga documentos/versiones; los terminales son solo lectura. */
  readonly puedeCargar = computed(() => {
    const r = this.req();
    if (!r) return false;
    return EtapasRequerimiento.actorPendiente(r.etapa, r.nivelAprobacionActual).includes(this.usuarios.actor());
  });
  readonly esTerminal = computed(() => !!this.req() && (!!this.req()!.cancelacion || EtapasRequerimiento.actorPendiente(this.req()!.etapa).length === 0));

  /** D-011: solo el Servicio cancela, mientras no se haya emitido la OC; fuera de Borrador exige motivo. */
  readonly puedeCancelar = computed(() => {
    const r = this.req();
    return !!r && !r.cancelacion && this.usuarios.actor() === 'ACT-01' && EtapasRequerimiento.eventosDisponibles(r.etapa).includes('cancelar');
  });
  readonly motivoCancelacion = signal('');

  cancelarSolicitud(): void {
    const id = this.id();
    if (!id) return;
    this.error.set(null);
    try {
      this.reqs.cancelar(id, this.motivoCancelacion());
      this.motivoCancelacion.set('');
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.error.set(`${e.code}: ${e.message}`);
    }
  }

  cerrar(): void {
    this.cerrarVisor();
    this.historialDe.set(null);
    this.error.set(null);
    this.ctx.cerrarExpediente();
  }

  setPestana(p: Pestana): void {
    this.pestana.set(p);
  }

  async ver(v: VersionDocumento, titulo: string): Promise<void> {
    this.error.set(null);
    this.cargando.set(true);
    try {
      const buf = await this.exp.leerBinario(v);
      if (!buf) {
        this.error.set('No se encontró el archivo en el almacenamiento local.');
        return;
      }
      this.cerrarVisor();
      const url = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' }));
      this.visor.set({ titulo: `${titulo} (v${v.version})`, url: this.sanitizer.bypassSecurityTrustResourceUrl(url), crudo: url });
    } finally {
      this.cargando.set(false);
    }
  }

  async descargar(v: VersionDocumento): Promise<void> {
    const buf = await this.exp.leerBinario(v);
    if (!buf) {
      this.error.set('No se encontró el archivo en el almacenamiento local.');
      return;
    }
    const url = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = v.nombreArchivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }

  cerrarVisor(): void {
    const v = this.visor();
    if (v) URL.revokeObjectURL(v.crudo);
    this.visor.set(null);
  }

  toggleHistorial(docId: string): void {
    this.historialDe.update((d) => (d === docId ? null : docId));
  }

  onTitulo(e: Event): void {
    this.tituloNuevo.set((e.target as HTMLInputElement).value);
  }

  async cargarVersion(doc: DocumentoExpediente, e: Event): Promise<void> {
    await this.subir(e, (a) => this.exp.nuevaVersion(doc.id, a, 'Nueva versión cargada'));
  }

  async cargarDocumento(e: Event): Promise<void> {
    const r = this.req();
    const titulo = this.tituloNuevo().trim();
    if (!r) return;
    if (!titulo) {
      this.error.set('Indica el título del documento antes de elegir el archivo.');
      (e.target as HTMLInputElement).value = '';
      return;
    }
    await this.subir(e, async (a) => {
      await this.exp.agregarDocumento(r.id, { tipo: 'ADJUNTO', titulo }, a);
      this.tituloNuevo.set('');
    });
  }

  private async subir(e: Event, op: (a: Awaited<ReturnType<typeof desdeFile>>) => Promise<unknown>): Promise<void> {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.error.set(null);
    this.cargando.set(true);
    try {
      await op(await desdeFile(file));
    } catch (err) {
      this.error.set(
        err instanceof ServicioError ? err.message : 'Espacio local insuficiente o almacenamiento no disponible. Restablece la demo e inténtalo de nuevo.'
      );
    } finally {
      input.value = '';
      this.cargando.set(false);
    }
  }
}
