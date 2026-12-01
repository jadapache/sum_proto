import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { descargarCsv } from '../../domain/csv-export';
import { ESTADOS_REQUERIMIENTO, EstadoRequerimiento, SedeId } from '../../models/enums';
import { CatalogoService } from '../../services/catalogo.service';
import {
  FILTROS_INFORME_VACIOS, FiltrosInforme, InformesRequisicionesService, TipoInforme, TITULOS_INFORME
} from '../../services/informes-requisiciones.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';

/**
 * FEATURE-030 Informes de Requisiciones (mnu_req_info_*): consolidado por producto y por ubicación,
 * listado y listado ampliado, con filtros y exportación CSV en el cliente. El tipo lo fija cada variante.
 */
@Component({
  selector: 'app-informes-requisiciones',
  standalone: true,
  imports: [ExpedienteDrawerComponent],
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
        <div class="content-card">
          <div class="form-oferta" style="margin-top:0;padding-top:0;border-top:0" data-testid="filtros">
            <label class="campo ancho2">Buscar (REQ-ID o insumo)<input data-testid="f-q" [value]="filtros().q" (input)="set('q', $event)" /></label>
            <label class="campo">Estado
              <select data-testid="f-estado" (change)="set('estado', $event)">
                <option value="">Todos</option>
                @for (e of estados; track e) { <option [value]="e" [selected]="e === filtros().estado">{{ e }}</option> }
              </select>
            </label>
            <label class="campo">Sede
              <select data-testid="f-sede" (change)="set('sedeId', $event)">
                <option value="">Todas</option>
                @for (s of sedes; track s) { <option [value]="s" [selected]="s === filtros().sedeId">{{ s }}</option> }
              </select>
            </label>
            <label class="campo ancho2">Ubicación
              <select data-testid="f-ubicacion" (change)="set('ubicacionId', $event)">
                <option value="">Todas</option>
                @for (u of ubicaciones; track u.id) { <option [value]="u.id" [selected]="u.id === filtros().ubicacionId">{{ u.nombre }}</option> }
              </select>
            </label>
            <label class="campo">Desde<input data-testid="f-desde" type="date" [value]="filtros().desde" (input)="set('desde', $event)" /></label>
            <label class="campo">Hasta<input data-testid="f-hasta" type="date" [value]="filtros().hasta" (input)="set('hasta', $event)" /></label>
            <div class="acciones-form"><button type="button" class="btn-sec" data-testid="btn-limpiar" (click)="limpiar()">Limpiar filtros</button></div>
          </div>
        </div>

        <div class="content-card">
          @if (informe().filas.length) {
            <table class="data-table" data-testid="tabla-informe">
              <thead><tr>@for (c of informe().columnas; track c.clave) { <th [class.n-num]="c.numerica">{{ c.titulo }}</th> }</tr></thead>
              <tbody>
                @for (f of informe().filas; track $index) {
                  <tr data-testid="fila-informe">@for (c of informe().columnas; track c.clave) { <td [class.n-num]="c.numerica">{{ f[c.clave] }}</td> }</tr>
                }
                @if (informe().totales; as t) {
                  <tr data-testid="fila-totales" style="font-weight:700;background:#f8fafc">@for (c of informe().columnas; track c.clave) { <td [class.n-num]="c.numerica">{{ t[c.clave] }}</td> }</tr>
                }
              </tbody>
            </table>
            <p class="vacio" data-testid="resumen">{{ informe().filas.length }} fila(s)</p>
          } @else {
            <p class="vacio vacio-card" data-testid="sin-datos">No hay requerimientos que coincidan con los filtros.</p>
          }
        </div>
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
  readonly estados = ESTADOS_REQUERIMIENTO;
  readonly sedes: SedeId[] = ['HIC', 'ICV', 'IMAP', 'COM'];
  readonly ubicaciones = this.catalogo.ubicaciones();
  readonly filtros = signal<FiltrosInforme>({ ...FILTROS_INFORME_VACIOS });

  readonly titulo = computed(() => TITULOS_INFORME[this.tipo()]);
  readonly informe = computed(() => { this.reqs.lista(); return this.svc.generar(this.tipo(), this.filtros()); });

  set(campo: keyof FiltrosInforme, e: Event): void {
    const v = (e.target as HTMLInputElement | HTMLSelectElement).value;
    const valor = campo === 'ubicacionId' ? (v === '' ? null : Number(v)) : campo === 'estado' ? (v as EstadoRequerimiento | '') : v;
    this.filtros.update((f) => ({ ...f, [campo]: valor }));
  }

  limpiar(): void { this.filtros.set({ ...FILTROS_INFORME_VACIOS }); }
  actualizar(): void { this.reqs.recargar(); }

  exportar(): void {
    descargarCsv(`informe-${this.tipo()}-${new Date().toISOString().slice(0, 10)}`, this.svc.csv(this.informe()));
  }
}
