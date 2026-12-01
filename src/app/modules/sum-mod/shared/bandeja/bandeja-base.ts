import { Directive, WritableSignal, computed, inject, linkedSignal, signal } from '@angular/core';
import { FILTROS_VACIOS, FiltrosBandeja, aplicarFiltros, diasEnEtapa, esMia, pendienteDeMiAccion } from '../../domain/bandeja';
import { RequerimientoStateMachine } from '../../domain/requerimiento-state-machine';
import { ACTOR_NOMBRE, ESTADOS_REQUERIMIENTO, EstadoRequerimiento } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';

export interface FilaBandeja {
  req: Requerimiento;
  insumo: string;
  servicio: string;
  actorPendiente: string;
  dias: number;
  pendienteDeMi: boolean;
}

/**
 * Lógica común de las bandejas de solicitudes (UI-L-01 y Mis Solicitudes). Las variantes son
 * subclases delgadas con su propio @Component porque el outlet del shell no pasa inputs (A22).
 */
@Directive()
export abstract class BandejaBase {
  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  protected readonly reqs = inject(RequerimientoService);
  protected readonly traza = inject(TrazabilidadService);
  protected readonly exp = inject(ExpedienteService);
  protected readonly catalogo = inject(CatalogoService);
  protected readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  abstract readonly titulo: string;
  abstract readonly breadcrumb: string;
  /** Solo "Mis Solicitudes" restringe a las propias. */
  protected readonly soloMias: boolean = false;
  protected abstract filtrosSignal(): WritableSignal<FiltrosBandeja>;

  readonly estados: readonly EstadoRequerimiento[] = ESTADOS_REQUERIMIENTO;
  readonly error = signal<string | null>(null);
  private readonly ahora = signal(Date.now());

  get filtros(): FiltrosBandeja {
    return this.filtrosSignal()();
  }

  readonly filas = computed<FilaBandeja[]>(() => {
    const f = this.filtrosSignal()();
    const u = this.usuarios.actual();
    const eventos = this.traza.eventos();
    const ahora = this.ahora();
    const visibles = this.reqs
      .lista()
      .filter((r) => this.exp.puedeVer(r, u.actor))
      .filter((r) => !this.soloMias || esMia(r, u.usuario, eventos));
    const pendiente = (r: Requerimiento) => pendienteDeMiAccion(r, u.actor, u.ubicacionId);
    return aplicarFiltros(visibles, f, pendiente, (r) => this.nombreInsumo(r))
      .map((r) => {
        const enc = this.exp.encabezado(r, ahora);
        const actores = RequerimientoStateMachine.actorPendiente(r.estado, r.nivelAprobacionActual);
        return {
          req: r,
          insumo: this.nombreInsumo(r),
          servicio: this.catalogo.ubicaciones().find((x) => x.id === r.ubicacionId)?.nombre ?? '',
          actorPendiente: actores.map((a) => ACTOR_NOMBRE[a]).join(' / ') || '—',
          dias: diasEnEtapa(enc.desde, ahora),
          pendienteDeMi: pendiente(r)
        };
      })
      .sort((a, b) => b.req.fechaRegistro.localeCompare(a.req.fechaRegistro));
  });

  readonly hayFiltros = computed(() => {
    const f = this.filtrosSignal()();
    return !!(f.q || f.estado || f.desde || f.hasta || f.pendientes);
  });

  protected nombreInsumo(r: Requerimiento): string {
    return r.item.productoId ? this.catalogo.producto(r.item.productoId)?.nombre ?? '' : r.item.descripcionNuevo ?? '';
  }

  /** Filtros en edición: se aplican a la lista al pulsar Buscar (o Enter), como en appqas. Siguen a los aplicados. */
  readonly borrador = linkedSignal<FiltrosBandeja>(() => this.filtrosSignal()());
  readonly pagina = signal(1);
  readonly porPagina = signal(20);

  readonly filasPagina = computed<FilaBandeja[]>(() => {
    const n = this.porPagina();
    const total = this.filas().length;
    const p = Math.min(this.pagina(), Math.max(1, Math.ceil(total / n)));
    return this.filas().slice((p - 1) * n, p * n);
  });

  /** Cantidad de filtros aplicados (se muestra con el panel plegado). */
  readonly activos = computed(() => {
    const f = this.filtrosSignal()();
    return [f.q, f.estado, f.desde, f.hasta, f.pendientes].filter(Boolean).length;
  });

  /** Aplica de inmediato (uso programático: atajos, pruebas). */
  setFiltro(parcial: Partial<FiltrosBandeja>): void {
    this.filtrosSignal().update((f) => ({ ...f, ...parcial }));
    this.pagina.set(1);
  }

  editar(parcial: Partial<FiltrosBandeja>): void {
    this.borrador.update((f) => ({ ...f, ...parcial }));
  }

  onInput(campo: 'q' | 'desde' | 'hasta', e: Event): void {
    this.editar({ [campo]: (e.target as HTMLInputElement).value });
  }

  onEstado(e: Event): void {
    this.editar({ estado: (e.target as HTMLSelectElement).value as EstadoRequerimiento | '' });
  }

  onPendientes(e: Event): void {
    this.editar({ pendientes: (e.target as HTMLInputElement).checked });
  }

  /** Botón «Buscar» / Enter: aplica los filtros editados. */
  buscar(): void {
    this.filtrosSignal().set({ ...this.borrador() });
    this.pagina.set(1);
  }

  limpiar(): void {
    this.filtrosSignal().set({ ...FILTROS_VACIOS });
    this.pagina.set(1);
  }

  /** Botón "Actualizar" (reemplaza F5). */
  actualizar(): void {
    try {
      this.error.set(null);
      this.reqs.recargar();
      this.traza.recargar();
      this.ahora.set(Date.now());
    } catch {
      this.error.set('No se pudo actualizar desde el almacenamiento local.');
    }
  }

  abrir(id: string): void {
    this.ctx.abrirExpediente(id);
  }
}
