import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { descargarCsv } from '../../domain/csv-export';
import { FiltroEstado, OPCIONES_ESTADO } from '../../domain/bandeja';
import { SedeId } from '../../models/enums';
import { CatalogoService } from '../../services/catalogo.service';
import {
  FILTROS_INFORME_VACIOS, FiltrosInforme, InformesRequisicionesService, TipoInforme, TITULOS_INFORME
} from '../../services/informes-requisiciones.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { CampoFechaComponent } from '../../../../shared/components/filtros/campo-fecha.component';
import { PanelFiltrosComponent } from '../../../../shared/components/filtros/panel-filtros.component';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';

/**
 * FEATURE-030 Informes de Requisiciones (mnu_req_info_*): consolidado por producto y por ubicación,
 * listado y listado ampliado, con filtros y exportación CSV en el cliente. El tipo lo fija cada variante.
 */
@Component({
  selector: 'app-informes-requisiciones',
  standalone: true,
  imports: [ExpedienteDrawerComponent, PanelFiltrosComponent, TarjetaResultadosComponent, CampoFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css', '../cotizaciones/cotizaciones.css'],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title" data-testid="titulo-informe">{{ titulo() }}</h2>
          <div class="breadcrumbs">Requisiciones / Informes / <span class="active-crumb">{{ titulo() }}</span></div>
        </div>
        <div class="fila-acc">
          <button type="button" class="btn-sec" data-testid="btn-actualizar" (click)="actualizar()">Actualizar</button>
          <button type="button" class="pri" data-testid="btn-csv" [disabled]="!informe().filas.length" (click)="exportar()">Exportar CSV</button>
        </div>
      </div>
      <div class="content-body">
        <app-panel-filtros textoBuscar="Generar informe" [activos]="activos()" (buscar)="buscar()" (limpiar)="limpiar()" data-testid="filtros">
          <div class="pf-campo">
            <label for="f-q">REQ-ID o insumo</label>
            <input id="f-q" type="text" placeholder="Ej: REQ-2026-00701" maxlength="80" data-testid="f-q" [value]="borrador().q" (input)="set('q', $event)" />
            <div class="pf-campo__pie"><span>Número de requerimiento o insumo</span><span>{{ borrador().q.length }}/80</span></div>
          </div>
          <div class="pf-campo">
            <label for="f-estado">Estado</label>
            <select id="f-estado" data-testid="f-estado" (change)="set('estado', $event)">
              <option value="">Todos</option>
              @for (e of estados; track e.valor) { <option [value]="e.valor" [selected]="e.valor === borrador().estado">{{ e.etiqueta }}</option> }
            </select>
            <div class="pf-campo__pie"></div>
          </div>
          <div class="pf-campo">
            <label for="f-sede">Sede</label>
            <select id="f-sede" data-testid="f-sede" (change)="set('sedeId', $event)">
              <option value="">Todas</option>
              @for (s of sedes; track s) { <option [value]="s" [selected]="s === borrador().sedeId">{{ s }}</option> }
            </select>
            <div class="pf-campo__pie"></div>
          </div>
          <div class="pf-campo">
            <label for="f-ubicacion">Ubicación</label>
            <select id="f-ubicacion" data-testid="f-ubicacion" (change)="set('ubicacionId', $event)">
              <option value="">Todas</option>
              @for (u of ubicaciones; track u.id) { <option [value]="u.id" [selected]="u.id === borrador().ubicacionId">{{ u.nombre }}</option> }
            </select>
            <div class="pf-campo__pie"></div>
          </div>
          <app-campo-fecha etiqueta="Fecha inicial" testid="f-desde" [value]="borrador().desde" (valueChange)="editar({ desde: $event })" />
          <app-campo-fecha etiqueta="Fecha final" testid="f-hasta" [value]="borrador().hasta" (valueChange)="editar({ hasta: $event })" />
        </app-panel-filtros>

        <app-tarjeta-resultados [titulo]="titulo()" pista="Exporta el resultado en CSV" vacio="No hay requerimientos que coincidan con los filtros." vacioTestid="sin-datos"
          [total]="informe().filas.length" [(pagina)]="pagina" [(porPagina)]="porPagina">
          <table class="data-table" data-testid="tabla-informe">
            <thead><tr>@for (c of informe().columnas; track c.clave) { <th [class.n-num]="c.numerica">{{ c.titulo }}</th> }</tr></thead>
            <tbody>
              @for (f of filasPagina(); track $index) {
                <tr data-testid="fila-informe">@for (c of informe().columnas; track c.clave) { <td [class.n-num]="c.numerica">{{ f[c.clave] }}</td> }</tr>
              }
              @if (informe().totales; as t) {
                <tr data-testid="fila-totales" style="font-weight:600;background:#f4f5f7">@for (c of informe().columnas; track c.clave) { <td [class.n-num]="c.numerica">{{ t[c.clave] }}</td> }</tr>
              }
            </tbody>
          </table>
        </app-tarjeta-resultados>
      </div>
    </div>
    <app-expediente-drawer />
  `
})
export class InformesRequisicionesComponent {
  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  private readonly svc = inject(InformesRequisicionesService);
  private readonly reqs = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);

  readonly tipo = input<TipoInforme>('listado');
  readonly estados = OPCIONES_ESTADO;
  readonly sedes: SedeId[] = ['HIC', 'ICV', 'IMAP', 'COM'];
  readonly ubicaciones = this.catalogo.ubicaciones();
  /** Filtros aplicados al informe; lo escrito queda en el borrador hasta pulsar «Generar informe» (o Enter). */
  readonly filtros = signal<FiltrosInforme>({ ...FILTROS_INFORME_VACIOS });
  readonly borrador = signal<FiltrosInforme>({ ...FILTROS_INFORME_VACIOS });
  readonly pagina = signal(1);
  readonly porPagina = signal(20);

  readonly titulo = computed(() => TITULOS_INFORME[this.tipo()]);
  readonly informe = computed(() => { this.reqs.lista(); return this.svc.generar(this.tipo(), this.filtros()); });

  readonly filasPagina = computed(() => {
    const n = this.porPagina();
    const filas = this.informe().filas;
    const p = Math.min(this.pagina(), Math.max(1, Math.ceil(filas.length / n)));
    return filas.slice((p - 1) * n, p * n);
  });

  readonly activos = computed(() => {
    const f = this.filtros();
    return [f.q, f.estado, f.sedeId, f.ubicacionId, f.desde, f.hasta].filter((v) => v !== '' && v !== null && v !== undefined).length;
  });

  set(campo: keyof FiltrosInforme, e: Event): void {
    const v = (e.target as HTMLInputElement | HTMLSelectElement).value;
    this.editar({ [campo]: campo === 'ubicacionId' ? (v === '' ? null : Number(v)) : campo === 'estado' ? (v as FiltroEstado) : v });
  }

  editar(parcial: Partial<FiltrosInforme>): void {
    this.borrador.update((f) => ({ ...f, ...parcial }));
  }

  buscar(): void {
    this.filtros.set({ ...this.borrador() });
    this.pagina.set(1);
  }

  limpiar(): void {
    this.borrador.set({ ...FILTROS_INFORME_VACIOS });
    this.filtros.set({ ...FILTROS_INFORME_VACIOS });
    this.pagina.set(1);
  }
  actualizar(): void { this.reqs.recargar(); }

  exportar(): void {
    descargarCsv(`informe-${this.tipo()}-${new Date().toISOString().slice(0, 10)}`, this.svc.csv(this.informe()));
  }
}
