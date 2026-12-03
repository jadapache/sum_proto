import { Directive, WritableSignal, computed, inject, linkedSignal, signal } from '@angular/core';
import { FILTROS_VACIOS, FiltroEstado, FiltrosBandeja, OPCIONES_ESTADO, aplicarFiltros, diasEnEtapa, esMia, pendienteDeMiAccion } from '../../domain/bandeja';
import { EtapasRequerimiento } from '../../domain/etapas-requerimiento';
import { ACTOR_NOMBRE, NIVELES_PRIORIDAD, NivelPrioridad, TIPOS_PRODUCTO, ordenNivelPrioridad } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { resumenItems } from '../../domain/items-requerimiento';

export interface FilaBandeja {
  req: Requerimiento;
  insumo: string;
  servicio: string;
  actorPendiente: string;
  dias: number;
  pendienteDeMi: boolean;
  prioridad: { nivel: NivelPrioridad; etiqueta: string };
  tipo: string;
}

export type ClaveOrdenBandeja = 'req' | 'insumo' | 'servicio' | 'prioridad' | 'tipo' | 'estado' | 'actor' | 'dias';

const COMPARADORES: Record<ClaveOrdenBandeja, (a: FilaBandeja, b: FilaBandeja) => number> = {
  req: (a, b) => a.req.numero.localeCompare(b.req.numero),
  insumo: (a, b) => a.insumo.localeCompare(b.insumo),
  servicio: (a, b) => a.servicio.localeCompare(b.servicio),
  prioridad: (a, b) => ordenNivelPrioridad(a.prioridad.nivel) - ordenNivelPrioridad(b.prioridad.nivel),
  tipo: (a, b) => a.tipo.localeCompare(b.tipo),
  estado: (a, b) => a.req.estado.localeCompare(b.req.estado),
  actor: (a, b) => a.actorPendiente.localeCompare(b.actorPendiente),
  dias: (a, b) => a.dias - b.dias
};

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

  readonly estados = OPCIONES_ESTADO;
  readonly tiposProducto = TIPOS_PRODUCTO;
  /** Orden por encabezado; sin orden elegido, las más recientes primero. */
  readonly orden = signal<{ clave: ClaveOrdenBandeja; dir: 'asc' | 'desc' } | null>(null);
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
    const filas = aplicarFiltros(visibles, f, pendiente, (r) => this.nombreInsumo(r))
      .map((r) => {
        const enc = this.exp.encabezado(r, ahora);
        const actores = EtapasRequerimiento.actorPendiente(r.etapa, r.nivelAprobacionActual);
        return {
          req: r,
          insumo: this.nombreInsumo(r),
          servicio: this.catalogo.ubicaciones().find((x) => x.id === r.ubicacionId)?.nombre ?? '',
          actorPendiente: actores.map((a) => ACTOR_NOMBRE[a]).join(' / ') || '—',
          dias: diasEnEtapa(enc.desde, ahora),
          pendienteDeMi: pendiente(r),
          prioridad: this.prioridadDe(r),
          tipo: TIPOS_PRODUCTO.find((t) => t.id === (r.tipoProducto ?? 'INSUMO'))?.nombre ?? ''
        };
      })
      .sort((a, b) => b.req.fechaRegistro.localeCompare(a.req.fechaRegistro));
    const o = this.orden();
    if (!o) return filas;
    const signo = o.dir === 'asc' ? 1 : -1;
    return [...filas].sort((a, b) => signo * COMPARADORES[o.clave](a, b) || b.req.fechaRegistro.localeCompare(a.req.fechaRegistro));
  });

  readonly hayFiltros = computed(() => {
    const f = this.filtrosSignal()();
    return !!(f.q || f.estado || f.desde || f.hasta || f.pendientes || f.tipos.length);
  });

  private prioridadDe(r: Requerimiento): { nivel: NivelPrioridad; etiqueta: string } {
    const nivel = this.catalogo.prioridades().find((x) => x.id === r.prioridadId)?.nivel ?? 'BAJO';
    return { nivel, etiqueta: NIVELES_PRIORIDAD.find((n) => n.id === nivel)!.nombre };
  }

  /** Clic en el encabezado: asc → desc → vuelve al orden por defecto. */
  ordenar(clave: ClaveOrdenBandeja): void {
    const o = this.orden();
    this.orden.set(!o || o.clave !== clave ? { clave, dir: 'asc' } : o.dir === 'asc' ? { clave, dir: 'desc' } : null);
    this.pagina.set(1);
  }

  flecha(clave: ClaveOrdenBandeja): string {
    const o = this.orden();
    return o?.clave === clave ? (o.dir === 'asc' ? ' ▲' : ' ▼') : '';
  }

  ariaSort(clave: ClaveOrdenBandeja): 'ascending' | 'descending' | 'none' {
    const o = this.orden();
    return o?.clave !== clave ? 'none' : o.dir === 'asc' ? 'ascending' : 'descending';
  }

  alternarTipo(id: string, marcado: boolean): void {
    const t = this.borrador().tipos;
    this.editar({ tipos: marcado ? [...t.filter((x) => x !== id), id] : t.filter((x) => x !== id) });
  }

  protected nombreInsumo(r: Requerimiento): string {
    return resumenItems(r, (id) => this.catalogo.producto(id)?.nombre);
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
    return [f.q, f.estado, f.desde, f.hasta, f.pendientes, f.tipos.length].filter(Boolean).length;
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
    this.editar({ estado: (e.target as HTMLSelectElement).value as FiltroEstado });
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
