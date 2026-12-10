import { AlertaComponent } from '../../../../shared/ui/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { DatosCodigo } from '../../models/catalogacion.model';
import { SOPORTES_CODIGO, SolicitudCodigo, soportesCargados, soportesCompletos } from '../../models/solicitud-codigo.model';
import { CatalogacionService } from '../../services/catalogacion.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { SolicitudCodigoService } from '../../services/solicitud-codigo.service';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { AccionFila, ColumnaGrilla, GrillaComponent } from '../../../../shared/ui/grilla/grilla.component';
import { RevisarSolicitudCodigoComponent } from './revisar-solicitud-codigo.component';

const ICONO_REVISAR = 'M9 4h6l1 2h3v14H5V6h3z M9 14l2 2 4-4';
const ICONO_VER = 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0';
const VERDE = { fondo: '#d4edda', texto: '#166534' };
const ROJO = { fondo: '#f8d7da', texto: '#b91c1c' };

/**
 * Solicitudes de código (WI-039, tablero Codigo): Tablas Básicas revisa las solicitudes de creación de código, crea y
 * activa el código en las sedes marcadas o la devuelve al auxiliar con una observación (Devuelta, solo consulta).
 */
@Component({
  selector: 'app-solicitudes-codigo',
  standalone: true,
  imports: [AlertaComponent, GrillaComponent, RevisarSolicitudCodigoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Solicitudes de código</h2>
          <div class="breadcrumbs">Suministros / Insumos / <span class="active-crumb">Solicitudes de código</span></div>
        </div>
        <button type="button" class="btn-sec sc-actualizar" data-testid="btn-actualizar" (click)="actualizar()">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
          Actualizar
        </button>
      </div>
      <div class="content-body">
        @if (resultado()) { <app-alerta tipo="ok" data-testid="sc-resultado">{{ resultado() }}</app-alerta> }
        @if (abierta(); as s) {
          <div #card>
            <app-revisar-solicitud-codigo [solicitud]="s" [soloConsulta]="s.estado !== 'PENDIENTE' || !esTablas()" [codigoSugerido]="catalogacion.codigoSugerido()" [error]="error()"
              (cancelar)="cerrar()" (devolver)="abrirDevolver()" (crear)="crear($event)" />
          </div>
        }
        <app-grilla titulo="Solicitudes de creación de código" [columnas]="columnas" [filas]="filas()" [idDe]="idDe"
          [accionDe]="accionDe" [ordenPorDefecto]="porDefecto" [resaltadoId]="abiertaId()"
          vacio="No hay solicitudes de creación de código." (accion)="revisar($event.fila)" />
      </div>
    </div>
    @if (devolviendo()) {
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Devolver al auxiliar" data-testid="devolver-modal">
        <div class="modal">
          <h3>Devolver al auxiliar</h3>
          <label><span>Observación <span class="req" aria-hidden="true">*</span></span>
            <textarea rows="3" maxlength="500" data-testid="devolver-observacion" [class.sc-mal]="intento() && !observacion().trim()"
              (input)="observacion.set($any($event.target).value)"></textarea>
            @if (intento() && !observacion().trim()) { <span class="sc-error" data-testid="devolver-error">La observación es obligatoria para devolver al auxiliar.</span> }
          </label>
          <div class="acciones">
            <button type="button" class="sec" data-testid="devolver-cancelar" (click)="devolviendo.set(false)">Cancelar</button>
            <button type="button" class="pri" data-testid="devolver-confirmar" (click)="devolver()">Devolver al auxiliar</button>
          </div>
        </div>
      </div>
    }
  `,
  styleUrls: ['../../shared/estilos/pantalla.css'],
  styles: `
    :host .content-body { display: flex; flex-direction: column; gap: 16px; }
    .sc-actualizar { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; }
    .sc-mal { border-color: #dc2626 !important; background: #fef2f2; }
    .sc-error { color: #b91c1c; font-size: 12px; font-weight: 400; }
  `
})
export class SolicitudesCodigoComponent {
  private readonly solicitudes = inject(SolicitudCodigoService);
  readonly catalogacion = inject(CatalogacionService);
  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');

  readonly abiertaId = signal<string | null>(null);
  readonly error = signal('');
  readonly resultado = signal('');
  readonly devolviendo = signal(false);
  readonly observacion = signal('');
  readonly intento = signal(false);

  readonly esTablas = computed(() => this.usuarios.actor() === 'ACT-16');
  /** En la grilla: Pendientes (por revisar) y Devueltas (solo consulta). Las Creadas salen de la lista. */
  readonly filas = computed(() => this.solicitudes.lista().filter((s) => s.estado !== 'CREADA'));
  readonly abierta = computed(() => this.filas().find((s) => s.id === this.abiertaId()) ?? null);

  readonly idDe = (s: SolicitudCodigo) => s.id;
  readonly columnas: ColumnaGrilla<SolicitudCodigo>[] = [
    { clave: 'id', titulo: 'ID', valor: (s) => s.numero, orden: (s) => Number(s.numero) || s.numero },
    { clave: 'producto', titulo: 'Producto nuevo', valor: (s) => s.producto },
    { clave: 'tipo', titulo: 'Tipo', valor: (s) => s.tipo },
    { clave: 'proveedor', titulo: 'Proveedor adjudicado', valor: (s) => s.proveedor },
    { clave: 'solicitado', titulo: 'Solicitado por', valor: (s) => s.solicitadoPor },
    { clave: 'fecha', titulo: 'Fecha', valor: (s) => s.fecha },
    {
      clave: 'soportes', titulo: 'Soportes', tipo: 'chip', valor: (s) => `${soportesCargados(s)} de ${SOPORTES_CODIGO.length}`,
      orden: (s) => soportesCargados(s), chip: (s) => (soportesCompletos(s) ? VERDE : ROJO)
    }
  ];
  /** Más recientes primero (como el tablero: 21, 20, 18). */
  readonly porDefecto = (a: SolicitudCodigo, b: SolicitudCodigo) => b.fecha.localeCompare(a.fecha) || (Number(b.numero) - Number(a.numero));

  /** Pendiente → «Revisar» (Tablas Básicas); Devuelta → «Ver» (solo consulta). */
  readonly accionDe = (s: SolicitudCodigo): AccionFila =>
    s.estado === 'PENDIENTE' && this.esTablas() ? { texto: 'Revisar', icono: ICONO_REVISAR } : { texto: 'Ver', icono: ICONO_VER };

  constructor() {
    injectAccionActualizar(() => this.actualizar());
  }

  actualizar(): void {
    this.solicitudes.recargar();
    this.reqs.recargar();
    this.traza.recargar();
  }

  revisar(s: SolicitudCodigo): void {
    this.error.set('');
    this.resultado.set('');
    this.abiertaId.set(s.id);
    // La card aparece encima de la grilla: se lleva a la vista.
    setTimeout(() => this.card()?.nativeElement.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  }

  cerrar(): void {
    this.abiertaId.set(null);
    this.error.set('');
  }

  abrirDevolver(): void {
    this.observacion.set('');
    this.intento.set(false);
    this.devolviendo.set(true);
  }

  devolver(): void {
    this.intento.set(true);
    const id = this.abiertaId();
    if (!id || !this.observacion().trim()) return;
    try {
      this.solicitudes.devolver(id, this.observacion());
      this.devolviendo.set(false);
      this.cerrar();
    } catch (e) {
      this.devolviendo.set(false);
      this.error.set(e instanceof Error ? e.message : 'No se pudo devolver la solicitud.');
    }
  }

  async crear(datos: DatosCodigo): Promise<void> {
    const id = this.abiertaId();
    if (!id) return;
    try {
      const p = await this.catalogacion.crearCodigo(id, datos);
      this.cerrar();
      this.resultado.set(`Código ${p.codigo} creado y activado.`);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo crear el código.');
    }
  }
}
