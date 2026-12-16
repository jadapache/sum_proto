import { AlertaComponent } from '@sahi/ui';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ETAPAS_EXPEDIENTE, etapaExpediente, guiaExpediente } from '../../../domain/guia-etapa';
import { EtapasRequerimiento } from '../../../domain/etapas-requerimiento';
import { cargarLogo } from '../../../domain/logo-fcv';
import { FirmaSolicitud, generarPdfRdcs10101 } from '../../../domain/pdf-solicitud';
import { NIVELES_PRIORIDAD, TIPOS_PRODUCTO } from '../../../domain/models/enums';
import { Requerimiento } from '../../../domain/models/requerimiento.model';
import { AprobacionFlujoService } from '../../../data-access/services/aprobacion-flujo.service';
import { AprobacionService } from '../../../data-access/services/aprobacion.service';
import { CatalogoService } from '../../../data-access/services/catalogo.service';
import { ExpedienteService } from '../../../data-access/services/expediente.service';
import { RequerimientoContextService } from '../../../data-access/services/requerimiento-context.service';
import { RequerimientoService } from '../../../data-access/services/requerimiento.service';
import { ServicioError } from '../../../data-access/services/servicio-error';
import { TrazabilidadService } from '../../../data-access/services/trazabilidad.service';
import { UsuarioService } from '../../../data-access/services/usuario.service';
import { EstadoFlujoPipe } from '../../../ui/estado-flujo.pipe';
import { ESTADO_CHIP } from '../../../domain/estado-chip';
import { tiempoEnEtapa } from '@sahi/ui';
import { FIRMANTE_NIVEL, bitacora } from './bitacora';
import { ValidacionPlaneacionComponent } from './validacion-planeacion.component';

/**
 * Expediente del requerimiento (panel lateral, tablero Detalle; D-13 de WI-043). Cabecera con estado y tiempo en la
 * etapa, línea de 6 etapas con su guía, «Detalles Solicitud», «Insumos solicitados» con la validación de Planeación,
 * y Firmas / Bitácora. Se abre con `RequerimientoContextService.abrirExpediente`. Todo es de solo lectura salvo la
 * validación de Planeación (solo Planeación, en Aprobado) y la cancelación del Servicio (D-011).
 * Los documentos del expediente siguen en `ExpedienteService`; el panel solo los usa para «Ver PDF».
 */
@Component({
  selector: 'app-expediente-drawer',
  standalone: true,
  imports: [AlertaComponent, DatePipe, EstadoFlujoPipe, ValidacionPlaneacionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './expediente-drawer.component.html',
  styleUrl: './expediente-drawer.component.css'
})
export class ExpedienteDrawerComponent {
  private readonly ctx = inject(RequerimientoContextService);
  private readonly reqs = inject(RequerimientoService);
  private readonly exp = inject(ExpedienteService);
  private readonly traza = inject(TrazabilidadService);
  private readonly flujo = inject(AprobacionFlujoService);
  private readonly aprobacion = inject(AprobacionService);
  private readonly catalogo = inject(CatalogoService);
  private readonly usuarios = inject(UsuarioService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly etapas = ETAPAS_EXPEDIENTE;
  readonly pestana = signal<'firmas' | 'bitacora'>('firmas');
  readonly error = signal<string | null>(null);
  readonly visor = signal<{ titulo: string; url: SafeResourceUrl; crudo: string } | null>(null);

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
  readonly chip = computed(() => {
    const r = this.req();
    return r && !r.cancelacion ? ESTADO_CHIP[r.estado] : { fondo: '#e3e8ee', texto: '#334155' };
  });
  /** «1 día y 8 horas en esta etapa». */
  readonly tiempoEtapa = computed(() => {
    const r = this.req();
    if (!r) return '';
    const ms = this.exp.encabezado(r).tiempoEnEtapaMs;
    return tiempoEnEtapa(new Date(Date.now() - ms).toISOString());
  });

  /** Línea de 6 etapas: hechas (incluida la actual) y la actual en negrita. */
  readonly linea = computed(() => {
    const r = this.req();
    if (!r) return { actual: -1, pasos: [] as { nombre: string; hecho: boolean; actual: boolean }[] };
    const actual = this.etapas.indexOf(etapaExpediente(r.estado));
    return { actual, pasos: this.etapas.map((nombre, i) => ({ nombre, hecho: i <= actual, actual: i === actual })) };
  });
  /** Ancho de la barra de progreso: de la primera etapa a la actual. */
  readonly progreso = computed(() => Math.max(0, this.linea().actual) / (this.etapas.length - 1));
  readonly guia = computed(() => {
    const r = this.req();
    return r ? guiaExpediente(r.estado, !!r.cancelacion) : null;
  });

  readonly detalles = computed(() => {
    const r = this.req();
    if (!r) return null;
    const prioridad = this.catalogo.prioridades().find((p) => p.id === r.prioridadId);
    const c = r.contactos;
    const linea = (ext?: string, correo?: string) => [ext ? `Ext. ${ext}` : '', correo ?? ''].filter(Boolean).join(' · ');
    return {
      servicio: `${this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? ''} (${r.sedeId})`,
      registrada: r.fechaRegistro,
      impacto: r.impactoClinico,
      tipo: TIPOS_PRODUCTO.find((t) => t.id === (r.tipoProducto ?? 'INSUMO'))?.nombre ?? '',
      prioridad: NIVELES_PRIORIDAD.find((n) => n.id === prioridad?.nivel)?.nombre ?? prioridad?.nombre ?? '',
      solicitante: c?.solicitanteNombre || r.solicitanteUsuario,
      solicitanteContacto: linea(c?.solicitanteCelular, c?.solicitanteCorreo),
      jefe: c?.jefeNombre || '—',
      jefeContacto: linea(c?.jefeCelular, c?.jefeCorreo)
    };
  });

  /** Firmas por nivel (la última decisión de cada nivel); los niveles sin firma quedan «Pendiente». */
  readonly firmas = computed(() => {
    const id = this.id();
    const hist = id ? this.flujo.historial(id).filter((a) => a.tipo === 'REQUERIMIENTO' && a.decision) : [];
    return [1, 2, 3].map((nivel) => {
      const a = hist.filter((x) => x.nivel === nivel).sort((x, y) => (y.fecha ?? '').localeCompare(x.fecha ?? ''))[0];
      return {
        nivel, titulo: `Nivel ${nivel} · ${FIRMANTE_NIVEL[nivel]}`, usuario: a?.usuario ?? '', fecha: a?.fecha ?? null,
        decision: a?.decision ?? null, observacion: a?.observacion ?? ''
      };
    });
  });

  /** Bitácora en lenguaje natural, más reciente primero. */
  readonly bitacora = computed(() => {
    const id = this.id();
    this.traza.eventos();
    return id ? bitacora(this.traza.porRequerimiento(id)) : [];
  });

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
      this.error.set(e.message);
    }
  }

  cerrar(): void {
    this.cerrarVisor();
    this.error.set(null);
    this.pestana.set('firmas');
    this.ctx.cerrarExpediente();
  }

  /**
   * «Ver PDF»: la última versión del formato R-DCS 101-01 guardada en el expediente; si aún no existe (p. ej. datos de
   * demo), se genera al vuelo con los datos y firmas actuales.
   */
  async verPdf(): Promise<void> {
    const r = this.req();
    if (!r) return;
    this.error.set(null);
    const doc = this.exp.documentosDe(r.id).filter((d) => d.tipo === 'FORMULARIO_REQUERIMIENTO').at(-1);
    const vigente = doc ? this.exp.vigente(doc.id) : undefined;
    let bytes: ArrayBuffer | Uint8Array | null = vigente ? await this.exp.leerBinario(vigente) : null;
    if (!bytes) bytes = await this.generarFormato(r);
    this.cerrarVisor();
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    this.visor.set({ titulo: `Solicitud Nro. ${r.numero}`, url: this.sanitizer.bypassSecurityTrustResourceUrl(url), crudo: url });
  }

  cerrarVisor(): void {
    const v = this.visor();
    if (v) URL.revokeObjectURL(v.crudo);
    this.visor.set(null);
  }

  private async generarFormato(r: Requerimiento): Promise<Uint8Array> {
    const firmas: FirmaSolicitud[] = this.firmas()
      .filter((f) => f.decision === 'APROBADO' && f.fecha)
      .map((f) => ({ nivel: f.nivel, cargo: FIRMANTE_NIVEL[f.nivel], usuario: f.usuario, fecha: f.fecha! }));
    return generarPdfRdcs10101({
      req: r,
      servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? '',
      prioridad: this.catalogo.prioridades().find((p) => p.id === r.prioridadId)?.nombre ?? String(r.prioridadId),
      producto: (id) => this.catalogo.producto(id)?.nombre ?? String(id),
      presentacion: (id) => this.catalogo.presentaciones().find((p) => p.id === id)?.nombre ?? '',
      firmas,
      cargosFirma: this.aprobacion.niveles().filter((c) => c.activo).map((c) => ({ nivel: c.nivel, cargo: c.nombre.replace(/^Aprobación (del |de )?/, '') }))
    }, await cargarLogo('requerimiento'));
  }
}
