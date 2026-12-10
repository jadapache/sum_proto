import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { FiltroEstado, OPCIONES_ESTADO } from '../../domain/bandeja';
import { FILTROS_REQ_VACIOS, FiltrosRequerimientos, OPCIONES_PERIODO, aplicarFiltrosRequerimientos } from '../../domain/filtros-requerimientos';
import { resumenItems } from '../../domain/items-requerimiento';
import { NIVELES_PRIORIDAD, NivelPrioridad, TIPOS_PRODUCTO, ordenNivelPrioridad } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { CotizacionService } from '../../services/cotizacion.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { BarraFiltrosComponent } from '../../../../shared/ui/barra-filtros/barra-filtros.component';
import { FiltroAccionComponent } from '../../../../shared/ui/barra-filtros/filtro-accion.component';
import { AccionFila, ColumnaGrilla, GrillaComponent } from '../../../../shared/ui/grilla/grilla.component';
import { CotizacionRequerimientoComponent } from './cotizacion-requerimiento.component';
import { fechaConHora } from '../../../../shared/utils/formato';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { FiltroTextoComponent } from '../../../../shared/ui/campos/filtro-texto.component';
import { aOpciones } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

interface FilaCot { req: Requerimiento; nivel: NivelPrioridad; prioridad: string; servicio: string; asignada: string; vence: string; vencida: boolean; estado: string }

const ICONO_GESTIONAR = 'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M12 2v3 M12 19v3 M2 12h3 M19 12h3';
/** Etapas en las que el requerimiento está en manos de Compras para cotizar. */
const POR_COTIZAR = ['VERIFICADO', 'EN_COTIZACION', 'EN_COMPARATIVO'];

/**
 * Cotizaciones (WI-038, tableros CotizacionLista y Cotizacion): lista «Requerimientos por cotizar» con «Mis asignadas» y,
 * al gestionar uno, su espacio con el seguimiento de las solicitudes de cotización.
 */
@Component({
  selector: 'app-cotizaciones',
  standalone: true,
  imports: [PageHeaderComponent, BarraFiltrosComponent, DropdownComponent, FiltroTextoComponent, GrillaComponent, FiltroAccionComponent, CotizacionRequerimientoComponent, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-container">
      <app-page-header titulo="Cotizaciones" [migas]="['Suministros', 'Procesos', 'Compras']">
        @if (!ctx.cotizacionAbiertaId()) {
          <button type="button" class="btn-sec btn-actualizar" data-testid="btn-actualizar" (click)="actualizar()">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            Actualizar
          </button>
        }
      </app-page-header>
      <div class="content-body">
        <!-- Como en Consultar Orden: los filtros siguen visibles y el espacio del requerimiento se abre debajo. -->
        <app-barra-filtros (buscar)="buscar()" (limpiar)="limpiar()">
          <app-filtro-texto etiqueta="Buscar" [ancho]="true" placeholder="ID o insumo" testid="f-q" [valor]="borrador().q" (valorChange)="editar({ q: $event })" />
          <app-dropdown [filtro]="true" etiqueta="Estado" todos="Todos" testid="f-estado" [opciones]="estados" [valor]="borrador().estado" (valorChange)="editar({ estado: $any($event) })" />
          <app-dropdown [filtro]="true" etiqueta="Prioridad" todos="Todas" testid="f-prioridad" [opciones]="niveles" [valor]="prioridad()" (valorChange)="prioridad.set($event)" />
          <app-dropdown [filtro]="true" etiqueta="Tipo de producto" todos="Todos" testid="f-tipo" [opciones]="tipos" [valor]="borrador().tipo" (valorChange)="editar({ tipo: $event })" />
          <app-dropdown [filtro]="true" etiqueta="Servicio" todos="Todos" testid="f-servicio" [opciones]="servicios" [valor]="borrador().servicioId"
            (valorChange)="editar({ servicioId: $event ? +$event : null })" />
          <app-dropdown [filtro]="true" etiqueta="Período" testid="f-periodo" [opciones]="periodos" [valor]="borrador().periodo" (valorChange)="editar({ periodo: $any($event) })" />
          <app-filtro-accion bf-extra etiqueta="Mis asignadas" [contador]="contadorMias()" [activo]="filtros().requierenAccion"
            (activoChange)="aplicar({ requierenAccion: $event })" />
        </app-barra-filtros>

        @if (ctx.cotizacionAbiertaId()) {
          <app-cotizacion-requerimiento />
        } @else {
        <app-grilla titulo="Requerimientos por cotizar" [columnas]="columnas" [filas]="filas()" [idDe]="idDe"
          [accionDe]="accionDe" [ordenPorDefecto]="porDefecto" columnaPorDefecto="prioridad" vacio="No hay requerimientos por cotizar para los filtros indicados."
          (abrir)="abrirExpediente($event)" (accion)="gestionar($event.fila)" />
        }
      </div>
    </div>
    <app-expediente-drawer />
  `,
  styleUrls: ['../../shared/estilos/pantalla.css', './cotizaciones.css'],
  styles: `
    :host .content-body { display: flex; flex-direction: column; gap: 16px; }
    :host .btn-actualizar { display: inline-flex; white-space: nowrap; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; }
  `
})
export class CotizacionesComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly exp = inject(ExpedienteService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly estados: { valor: FiltroEstado; etiqueta: string }[] = OPCIONES_ESTADO.filter((e) => ['VERIFICADO', 'COTIZADO'].includes(e.valor as string));
  readonly niveles = aOpciones(NIVELES_PRIORIDAD, (n) => n.id, (n) => n.nombre);
  readonly tipos = aOpciones(TIPOS_PRODUCTO, (t) => t.id, (t) => t.nombre);
  readonly periodos = OPCIONES_PERIODO;
  readonly serviciosCatalogo = this.catalogo.ubicaciones();
  readonly servicios = aOpciones(this.serviciosCatalogo, (u) => u.id, (u) => u.nombre);

  readonly filtros = signal<FiltrosRequerimientos>({ ...FILTROS_REQ_VACIOS });
  readonly borrador = linkedSignal<FiltrosRequerimientos>(() => this.filtros());
  readonly prioridad = signal('');
  readonly idDe = (f: FilaCot) => f.req.id;

  readonly columnas: ColumnaGrilla<FilaCot>[] = [
    { clave: 'id', titulo: 'Id\nReq.', tipo: 'enlace', valor: (f) => f.req.numero, orden: (f) => Number(f.req.numero) || f.req.numero },
    { clave: 'prioridad', titulo: 'Prioridad', valor: (f) => f.prioridad, orden: (f) => ordenNivelPrioridad(f.nivel) },
    { clave: 'servicio', titulo: 'Servicio', valor: (f) => f.servicio },
    { clave: 'asignada', titulo: 'Fecha\nAsignada', valor: (f) => f.asignada },
    { clave: 'vence', titulo: 'Fecha\nVencimiento', valor: (f) => f.vence, vencida: (f) => f.vencida },
    { clave: 'estado', titulo: 'Estado', valor: (f) => f.estado }
  ];
  readonly porDefecto = (a: FilaCot, b: FilaCot) => ordenNivelPrioridad(a.nivel) - ordenNivelPrioridad(b.nivel) || a.asignada.localeCompare(b.asignada);

  /** Requerimientos por cotizar visibles: el Auxiliar ve los suyos; el resto, los que tienen responsable. */
  private readonly visibles = computed(() => {
    this.ctx.reloj();
    const actor = this.usuarios.actor();
    const usuario = this.usuarios.actual().usuario;
    return this.reqs.lista().filter((r) => POR_COTIZAR.includes(r.etapa) && !r.cancelacion && !!r.auxiliarId && this.exp.puedeVer(r, actor)
      && (actor !== 'ACT-05' || r.auxiliarId === usuario));
  });
  readonly contadorMias = computed(() => this.visibles().filter((r) => r.auxiliarId === this.usuarios.actual().usuario).length);

  readonly filas = computed<FilaCot[]>(() => {
    this.cot.rfqs(); this.cot.ofertas();
    const f = this.filtros();
    const usuario = this.usuarios.actual().usuario;
    const lista = aplicarFiltrosRequerimientos(
      this.visibles(), f, this.ctx.reloj(), (r) => resumenItems(r, (id) => this.catalogo.producto(id)?.nombre), (r) => r.auxiliarId === usuario
    ).filter((r) => !this.prioridad() || this.nivelDe(r) === this.prioridad());
    return lista.map((r) => {
      const rfq = this.cot.rfqDe(r.id);
      const total = rfq?.proveedorIds.length ?? 0;
      const recibidas = this.cot.ofertasDe(r.id).length;
      const venc = this.cot.vencimiento(r.id);
      const nivel = this.nivelDe(r);
      return {
        req: r, nivel, prioridad: NIVELES_PRIORIDAD.find((n) => n.id === nivel)!.nombre,
        servicio: this.serviciosCatalogo.find((x) => x.id === r.ubicacionId)?.nombre ?? '',
        asignada: r.fechaAsignacion ? fechaConHora(r.fechaAsignacion) : '—',
        vence: venc ? fechaConHora(venc) : '—',
        vencida: !!venc && Date.parse(venc) < this.ctx.reloj(),
        estado: rfq ? `${recibidas} de ${total} recibidas` : 'RFQ sin enviar'
      };
    });
  });

  readonly accionDe = (f: FilaCot): AccionFila => (this.puedeGestionar(f.req) ? { texto: 'Gestionar cotización', icono: ICONO_GESTIONAR } : { texto: 'Ver expediente' });

  private nivelDe(r: Requerimiento): NivelPrioridad {
    return this.catalogo.prioridades().find((x) => x.id === r.prioridadId)?.nivel ?? 'BAJO';
  }
  private puedeGestionar(r: Requerimiento): boolean {
    return this.usuarios.actor() === 'ACT-05' && r.auxiliarId === this.usuarios.actual().usuario;
  }

  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  /** Botón «Actualizar» (tablero CotizacionLista, D-14): relee lo guardado y recalcula vencimientos. */
  actualizar(): void {
    this.reqs.recargar();
    this.ctx.reloj.set(Date.now());
  }

  editar(parcial: Partial<FiltrosRequerimientos>): void { this.borrador.update((f) => ({ ...f, ...parcial })); }
  buscar(): void { this.ctx.cotizacionAbiertaId.set(null); this.filtros.update((f) => ({ ...this.borrador(), requierenAccion: f.requierenAccion })); }
  aplicar(parcial: Partial<FiltrosRequerimientos>): void { this.ctx.cotizacionAbiertaId.set(null); this.filtros.update((f) => ({ ...f, ...parcial })); }
  limpiar(): void { this.ctx.cotizacionAbiertaId.set(null); this.filtros.set({ ...FILTROS_REQ_VACIOS }); this.prioridad.set(''); }
  abrirExpediente(f: FilaCot): void { this.ctx.abrirExpediente(f.req.id); }
  gestionar(f: FilaCot): void {
    if (this.puedeGestionar(f.req)) this.ctx.cotizacionAbiertaId.set(f.req.id);
    else this.ctx.abrirExpediente(f.req.id);
  }
}
