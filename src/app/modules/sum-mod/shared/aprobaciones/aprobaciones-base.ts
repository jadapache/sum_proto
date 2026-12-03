import { Directive, computed, inject, signal } from '@angular/core';
import { ACTOR_NOMBRE } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { AccionAprobacion, AprobacionFlujoService } from '../../services/aprobacion-flujo.service';
import { AprobacionService } from '../../services/aprobacion.service';
import { ComparativoService } from '../../services/comparativo.service';
import { CatalogoService } from '../../services/catalogo.service';
import { VistaLista } from '../lista/vista-lista';
import { ExpedienteService } from '../../services/expediente.service';
import { InventarioService } from '../../services/inventario.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ServicioError } from '../../services/servicio-error';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { etiquetaEstado } from '../../domain/migracion-estados';
import { cantidadTotal, resumenItems } from '../../domain/items-requerimiento';

export interface FilaAprobacion {
  req: Requerimiento;
  insumo: string;
  servicio: string;
  existencia: number;
  /** Cantidad total de las líneas. */
  cantidad: number;
}

interface ModalAccion {
  accion: AccionAprobacion;
  id: string;
  sobrecosto: boolean;
  /** Aprobación masiva: ids de las solicitudes marcadas. */
  ids?: string[];
}

const VERBO: Record<AccionAprobacion, string> = { APROBAR: 'Aprobar', RECHAZAR: 'Rechazar' };

/**
 * UI-L-05 Bandeja de aprobaciones. Las variantes por menú (A23) son subclases delgadas que solo
 * fijan `nivel`, título y migas (el outlet del shell no pasa inputs).
 */
@Directive()
export abstract class AprobacionesBase {
  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  private readonly flujo = inject(AprobacionFlujoService);
  private readonly config = inject(AprobacionService);
  private readonly reqs = inject(RequerimientoService);
  private readonly exp = inject(ExpedienteService);
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);
  private readonly traza = inject(TrazabilidadService);
  private readonly comparativo = inject(ComparativoService);
  readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  /** Nivel de firma del rol actual (D-014); sin nivel, el rol solo consulta. */
  get nivel(): number | null {
    return this.config.niveles().find((n) => n.activo && n.rol === this.usuarios.actor())?.nivel ?? null;
  }
  abstract readonly titulo: string;
  abstract readonly breadcrumb: string;

  readonly pestana = signal<'solicitudes' | 'sobrecosto'>('solicitudes');
  readonly seleccionId = signal<string | null>(null);
  readonly modal = signal<ModalAccion | null>(null);
  readonly observacion = signal('');
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly procesando = signal(false);
  /** Solicitudes marcadas con casilla para la aprobación masiva. */
  readonly marcadas = signal<string[]>([]);

  readonly activo = computed(() => this.config.niveles().some((n) => n.activo));
  /** Firmantes en orden (D-014), para el aviso de solo lectura. */
  readonly rolRequerido = computed(() =>
    this.config.niveles().filter((n) => n.activo).sort((a, b) => a.nivel - b.nivel)
      .map((n) => ACTOR_NOMBRE[n.rol as keyof typeof ACTOR_NOMBRE] ?? n.rol).join(', ')
  );
  readonly puedeFirmar = computed(() => this.nivel !== null);
  /** Gerencia también atiende la pestaña Sobrecosto; el resto la ve en solo lectura. */
  readonly tieneSobrecosto = computed(() => true);

  readonly pendientes = computed<FilaAprobacion[]>(() => this.filas(this.flujo.pendientes(this.nivel)));
  readonly sobrecostos = computed<FilaAprobacion[]>(() => this.filas(this.flujo.pendientesSobrecosto()));
  readonly lista = computed(() => (this.pestana() === 'sobrecosto' ? this.sobrecostos() : this.pendientes()));
  /** Filtros y paginación de la lista (patrón de appqas). */
  readonly vista = new VistaLista(() => this.lista());
  /** Marcadas que siguen visibles en la lista actual. */
  readonly marcadasVigentes = computed(() => {
    const ids = new Set(this.lista().map((f) => f.req.id));
    return this.marcadas().filter((id) => ids.has(id));
  });
  readonly todasMarcadas = computed(() => {
    const v = this.vista.visibles();
    return v.length > 0 && v.every((f) => this.marcadas().includes(f.req.id));
  });
  readonly seleccionada = computed(() => this.lista().find((f) => f.req.id === this.seleccionId()) ?? null);
  readonly justificacionSobrecosto = computed(() => {
    const id = this.seleccionId();
    if (!id) return null;
    const e = this.traza.eventos().filter((x) => x.requerimientoId === id && x.evento === 'solicitarSobrecosto').at(-1);
    return (e?.detalle?.['justificacion'] as string | undefined) ?? null;
  });
  /** Comparativo real del requerimiento seleccionado (WI-004): ofertas y la selección de Compras. */
  readonly detalleComparativo = computed(() => {
    const id = this.seleccionId();
    if (!id || this.pestana() !== 'sobrecosto') return null;
    this.comparativo.selecciones();
    const filas = this.comparativo.filas(id);
    return filas.length ? { filas, seleccion: this.comparativo.seleccionDe(id) ?? null } : null;
  });
  readonly historial = computed(() => {
    const id = this.seleccionId();
    return id ? this.flujo.registros().filter((a) => a.requerimientoId === id) : [];
  });

  private filas(lista: Requerimiento[]): FilaAprobacion[] {
    const actor = this.usuarios.actor();
    return lista
      .filter((r) => this.exp.puedeVer(r, actor))
      .map((r) => ({
        req: r,
        insumo: resumenItems(r, (id) => this.catalogo.producto(id)?.nombre),
        servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? '',
        cantidad: cantidadTotal(r),
        existencia: r.items.reduce((a, i) => a + (i.productoId ? this.inventario.existenciaTotal(i.productoId, r.sedeId) : 0), 0)
      }));
  }

  /** Pestaña Sobrecosto: solo Gerencia decide (RULE-012). */
  readonly puedeDecidirSobrecosto = computed(() => this.usuarios.actor() === 'ACT-04');
  readonly puedeActuar = computed(() => (this.pestana() === 'sobrecosto' ? this.puedeDecidirSobrecosto() : this.puedeFirmar()));

  setPestana(p: 'solicitudes' | 'sobrecosto'): void {
    this.pestana.set(p);
    this.seleccionId.set(null);
    this.marcadas.set([]);
    this.mensaje.set(null);
  }

  alternarMarca(id: string): void {
    this.marcadas.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  /** Marca o desmarca todas las filas de la página visible. */
  marcarVisibles(marcar: boolean): void {
    const ids = this.vista.visibles().map((f) => f.req.id);
    this.marcadas.update((l) => (marcar ? [...new Set([...l, ...ids])] : l.filter((x) => !ids.includes(x))));
  }

  abrirModalMasivo(): void {
    const ids = this.marcadasVigentes();
    if (!ids.length || !this.puedeActuar()) return;
    this.observacion.set('');
    this.mensaje.set(null);
    this.modal.set({ accion: 'APROBAR', id: ids[0], ids, sobrecosto: this.pestana() === 'sobrecosto' });
  }

  cerrarDetalle(): void {
    this.seleccionId.set(null);
  }

  seleccionar(id: string): void {
    this.seleccionId.set(id);
    this.mensaje.set(null);
  }

  abrirExpediente(id: string): void {
    this.ctx.abrirExpediente(id);
  }

  abrirModal(accion: AccionAprobacion): void {
    const id = this.seleccionId();
    if (!id) return;
    this.observacion.set('');
    this.mensaje.set(null);
    this.modal.set({ accion, id, sobrecosto: this.pestana() === 'sobrecosto' });
  }

  cerrarModal(): void {
    this.modal.set(null);
  }

  onObservacion(e: Event): void {
    this.observacion.set((e.target as HTMLTextAreaElement).value);
  }

  get verboModal(): string {
    return VERBO[this.modal()?.accion ?? 'APROBAR'];
  }

  get observacionObligatoria(): boolean {
    const a = this.modal()?.accion;
    return a === 'RECHAZAR';
  }

  /** Confirmación modal: ejecuta la decisión en el servicio (que revalida rol/estado/nivel). */
  async confirmar(): Promise<void> {
    const m = this.modal();
    if (!m) return;
    if (this.observacionObligatoria && !this.observacion().trim()) {
      this.mensaje.set({ tipo: 'error', texto: 'La observación es obligatoria para rechazar el sobrecosto.' });
      return;
    }
    this.procesando.set(true);
    if (m.ids) {
      await this.aprobarMasivo(m.ids, m.sobrecosto);
      this.procesando.set(false);
      return;
    }
    try {
      const num = this.reqs.obtener(m.id).numero;
      const r = m.sobrecosto
        ? await this.flujo.decidirSobrecosto(m.id, m.accion as 'APROBAR' | 'RECHAZAR', this.observacion())
        : await this.flujo.decidir(m.id, this.nivel ?? 0, 'APROBAR', this.observacion());
      this.mensaje.set({ tipo: 'ok', texto: `${num}: ${VERBO[m.accion]} registrado. Estado: ${etiquetaEstado(r.estado, !!r.cancelacion)}.` });
      this.seleccionId.set(null);
      this.modal.set(null);
    } catch (e) {
      if (e instanceof ServicioError) {
        this.mensaje.set({ tipo: 'error', texto: e.message });
        if (e.code === 'ESTADO_INVALIDO') this.modal.set(null);
      } else {
        throw e;
      }
    } finally {
      this.procesando.set(false);
    }
  }

  /** Aprueba una por una; cada firma se revalida en el servicio. Informa aprobadas y las que fallaron. */
  private async aprobarMasivo(ids: string[], sobrecosto: boolean): Promise<void> {
    const obs = this.observacion();
    let ok = 0;
    const fallos: string[] = [];
    for (const id of ids) {
      try {
        if (sobrecosto) await this.flujo.decidirSobrecosto(id, 'APROBAR', obs);
        else await this.flujo.decidir(id, this.nivel ?? 0, 'APROBAR', obs);
        ok++;
      } catch (e) {
        if (!(e instanceof ServicioError)) throw e;
        fallos.push(`${this.reqs.obtener(id).numero}: ${e.message}`);
      }
    }
    this.marcadas.set([]);
    this.seleccionId.set(null);
    this.modal.set(null);
    this.mensaje.set({
      tipo: fallos.length ? 'error' : 'ok',
      texto: `${ok} de ${ids.length} solicitudes aprobadas.${fallos.length ? ' No se pudo aprobar: ' + fallos.join(' · ') : ''}`
    });
  }

  /** Botón "Actualizar". */
  actualizar(): void {
    this.reqs.recargar();
    this.traza.recargar();
    this.mensaje.set(null);
  }
}
