import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, effect, input, output, signal } from '@angular/core';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { EstadoFlujo, ESTADO_FLUJO_ETIQUETA } from '../../domain/flujo-compras';
import { ESTADO_CHIP } from './estado-chip';
import { OrdenGrilla, flechaOrden, ordenarFilas, siguienteOrden } from './orden-grilla';
import { SeleccionGrilla } from './seleccion-grilla';

/** Columna de la grilla (WI-031): la configura cada pantalla (Requerimientos, Aprobación, Asignación, Cotizaciones). */
export interface ColumnaGrilla<T> {
  clave: string;
  /** Un salto de línea («Id\nReq.») se muestra en dos renglones. */
  titulo: string;
  tipo?: 'texto' | 'enlace' | 'estado' | 'chip';
  /** Colores del chip en `tipo: 'chip'` (p. ej. Soportes «3 de 4»). */
  chip?: (fila: T) => { fondo: string; texto: string };
  /** Texto de la celda; en `estado` es el `EstadoFlujo`. */
  valor: (fila: T) => string;
  /** Valor para ordenar si difiere del texto mostrado (p. ej. nivel de prioridad). */
  orden?: (fila: T) => string | number;
  ordenable?: boolean;
  /** Fecha ya pasada (p. ej. vencimiento): el texto va en rojo, sin más marca (D-15). */
  vencida?: (fila: T) => boolean;
}

/** Acción de la fila: icono + texto. `null` en la configuración = sin acción para ese rol y estado. */
export interface AccionFila {
  texto: string;
  /** Trazo SVG (viewBox 24) del icono; sin él, solo texto. */
  icono?: string;
}

export interface EventoAccion<T> { fila: T; accion: AccionFila }

@Component({
  selector: 'app-grilla',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TarjetaResultadosComponent],
  template: `
    @if (seleccionable() && seleccion.cantidad() > 0) {
      <div class="gr-barra" data-testid="gr-barra"><ng-content select="[grilla-barra]" /></div>
    }
    <app-tarjeta-resultados [titulo]="titulo()" [pista]="pistaSeleccion()" [vacio]="vacio()" [total]="filasOrdenadas().length"
      [numerada]="true" [(pagina)]="pagina" [(porPagina)]="porPagina">
      @if (seleccionable()) {
        <label class="gr-todos">
          <input type="checkbox" data-testid="gr-seleccionar-todos" [checked]="todos()" [indeterminate]="parcial()" (change)="alternarTodos()" />
          Seleccionar todos
        </label>
      }
      <table class="gr-tabla" data-testid="gr-tabla">
        <thead>
          <tr>
            @if (seleccionable()) { <th class="gr-c">Seleccionar</th> }
            @for (c of columnas(); track c.clave) {
              <th [attr.aria-sort]="ariaSort(c)">
                @if (c.ordenable !== false) {
                  <button type="button" class="gr-th" [attr.data-testid]="'gr-ord-' + c.clave" (click)="ordenar(c.clave)">
                    {{ primeraLinea(c.titulo) }}@if (segundaLinea(c.titulo); as l2) {<br />{{ l2 }}}<span class="gr-flecha" [class.gr-flecha--on]="flecha(c.clave) !== '↕'">{{ flecha(c.clave) }}</span>
                  </button>
                } @else {
                  {{ primeraLinea(c.titulo) }}@if (segundaLinea(c.titulo); as l2) {<br />{{ l2 }}}
                }
              </th>
            }
            @if (conAccion()) { <th class="gr-c gr-accion">Acción</th> }
          </tr>
        </thead>
        <tbody>
          @for (f of filasPagina(); track idDe()(f)) {
            <tr [class.gr-sel]="seleccion.estaSeleccionado(idDe()(f))" [class.gr-resaltada]="resaltadoId() === idDe()(f)" data-testid="gr-fila">
              @if (seleccionable()) {
                <td class="gr-c"><input type="checkbox" data-testid="gr-seleccionar" [checked]="seleccion.estaSeleccionado(idDe()(f))" [disabled]="!seleccionableDe()(f)" [attr.title]="seleccionableDe()(f) ? null : 'Sin acción masiva disponible'" (change)="seleccion.alternar(idDe()(f)); emitirSeleccion()" /></td>
              }
              @for (c of columnas(); track c.clave) {
                <td [class.gr-vencida]="c.vencida?.(f)">
                  @switch (c.tipo ?? 'texto') {
                    @case ('enlace') { <button type="button" class="gr-enlace" data-testid="gr-abrir" (click)="abrir.emit(f)">{{ c.valor(f) }}</button> }
                    @case ('estado') { <span class="gr-chip" data-testid="gr-estado" [style.background]="chip(c.valor(f)).fondo" [style.color]="chip(c.valor(f)).texto">{{ etiquetaEstado(c.valor(f)) }}</span> }
                    @case ('chip') { <span class="gr-chip" data-testid="gr-chip" [style.background]="c.chip?.(f)?.fondo" [style.color]="c.chip?.(f)?.texto">{{ c.valor(f) }}</span> }
                    @default { {{ c.valor(f) }} }
                  }
                </td>
              }
              @if (conAccion()) {
                <td class="gr-c gr-accion">
                  @if (accionDe()(f); as a) {
                    <button type="button" class="gr-btn-accion" data-testid="gr-accion" [disabled]="seleccion.cantidad() > 0" (click)="accion.emit({ fila: f, accion: a })">
                      @if (a.icono) { <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="a.icono" /></svg> }
                      {{ a.texto }}
                    </button>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </app-tarjeta-resultados>
  `,
  styles: `
    app-grilla { display: block; }
    app-grilla .tr-card { border-radius: 20px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); overflow: hidden; }
    app-grilla .tr-head { font-size: 15px; font-weight: 400; }
    .gr-todos { display: flex; align-items: center; gap: 12px; padding: 14px 20px; font-size: 14px; color: #24354e; }
    .gr-barra { margin-bottom: 12px; padding: 12px 18px; background: #eaf2fb; border: 1px solid #a8c8e4; border-radius: 14px; }
    .gr-tabla { width: 100%; border-collapse: separate; border-spacing: 0; }
    .gr-tabla th { text-align: left; padding: 10px 12px; font-size: 13px; font-weight: 700; color: #14304f; background: #d7e5f2; border-bottom: 1px solid #dee1e4; line-height: 1.25; white-space: nowrap; }
    .gr-tabla td { padding: 12px 10px; font-size: 12.5px; color: #24354e; border-bottom: 1px solid #dee1e4; vertical-align: middle; }
    .gr-c { text-align: center !important; }
    .gr-accion { position: sticky; right: 0; min-width: 170px; background: #fff; }
    .gr-tabla th.gr-accion { background: #d7e5f2; }
    .gr-sel td { background: #eef4fa; }
    .gr-tabla td.gr-vencida { color: #b91c1c; }
    .gr-resaltada td { background: #e9eef4; }
    .gr-th { all: unset; cursor: pointer; font: inherit; font-weight: 700; color: inherit; }
    .gr-flecha { margin-left: 4px; color: #5e5e5e; font-size: 11px; }
    .gr-flecha--on { color: #226cb6; }
    .gr-enlace { all: unset; cursor: pointer; font-weight: 700; color: #14304f; }
    .gr-chip { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; white-space: nowrap; }
    .gr-btn-accion { display: inline-flex; align-items: center; gap: 6px; padding: 6px 4px; border: 0; background: transparent; font: inherit; font-size: 13px; color: #5e5e5e; white-space: nowrap; cursor: pointer; }
    .gr-btn-accion svg { color: #226cb6; }
    .gr-btn-accion:disabled { opacity: 0.4; cursor: default; }
  `
})
export class GrillaComponent<T> {
  readonly titulo = input('Resultados');
  readonly vacio = input('No hay resultados para los filtros indicados.');
  readonly columnas = input.required<readonly ColumnaGrilla<T>[]>();
  readonly filas = input.required<readonly T[]>();
  readonly idDe = input.required<(fila: T) => string>();
  readonly seleccionable = input(false);
  /** Filas que pueden marcarse en la selección múltiple (por defecto todas); las demás quedan deshabilitadas. */
  readonly seleccionableDe = input<(fila: T) => boolean>(() => true);
  /** Acción por fila según estado y rol; sin función no hay columna «Acción». */
  readonly accionDe = input<(fila: T) => AccionFila | null>(() => null);
  readonly conAccionColumna = input(true);
  /** Fila resaltada en gris (p. ej. la que se revisa en la card superior). */
  readonly resaltadoId = input<string | null>(null);
  /** Orden cuando ninguna columna está activa (p. ej. prioridad y antigüedad). */
  readonly ordenPorDefecto = input<(a: T, b: T) => number>(() => 0);
  /** Columna que encabeza el orden por defecto: muestra ↑ mientras ninguna otra está activa (tableros, D-02). */
  readonly columnaPorDefecto = input<string | null>(null);

  readonly abrir = output<T>();
  readonly accion = output<EventoAccion<T>>();
  readonly seleccionCambia = output<readonly string[]>();

  readonly seleccion = new SeleccionGrilla();
  readonly orden = signal<OrdenGrilla>(null);
  readonly pagina = signal(1);
  readonly porPagina = signal(10);

  readonly conAccion = computed(() => this.conAccionColumna());
  readonly filasOrdenadas = computed(() => {
    const cols = new Map(this.columnas().map((c) => [c.clave, c]));
    return ordenarFilas(this.filas(), this.orden(), (f, k) => {
      const c = cols.get(k);
      return c ? (c.orden ? c.orden(f) : c.valor(f)) : '';
    }, this.ordenPorDefecto());
  });
  readonly filasPagina = computed(() => {
    const ini = (this.pagina() - 1) * this.porPagina();
    return this.filasOrdenadas().slice(ini, ini + this.porPagina());
  });
  readonly todosLosIds = computed(() => this.filasOrdenadas().filter((f) => this.seleccionableDe()(f)).map((f) => this.idDe()(f)));
  readonly todos = computed(() => this.seleccion.todosSeleccionados(this.todosLosIds()));
  readonly parcial = computed(() => this.seleccion.cantidad() > 0 && !this.todos());
  readonly pistaSeleccion = computed(() => (this.seleccionable() ? `${this.seleccion.cantidad()} de ${this.todosLosIds().length} seleccionadas` : ''));

  constructor() {
    // Un cambio de filtro o de datos descarta lo que ya no está en el resultado y vuelve a la primera página.
    effect(() => {
      const ids = this.todosLosIds();
      this.seleccion.conservar(ids);
      if (this.pagina() > Math.max(1, Math.ceil(ids.length / this.porPagina()))) this.pagina.set(1);
    });
  }

  ordenar(clave: string): void { this.orden.update((o) => siguienteOrden(o, clave)); }
  flecha(clave: string): string { return flechaOrden(this.orden(), clave, this.columnaPorDefecto()); }
  ariaSort(c: ColumnaGrilla<T>): string | null {
    const o = this.orden();
    return o && o.clave === c.clave ? (o.dir === 'asc' ? 'ascending' : 'descending') : null;
  }
  alternarTodos(): void { this.seleccion.alternarTodos(this.todosLosIds()); this.emitirSeleccion(); }
  emitirSeleccion(): void { this.seleccionCambia.emit([...this.seleccion.ids()]); }

  chip(estado: string): { fondo: string; texto: string } { return ESTADO_CHIP[estado as EstadoFlujo] ?? { fondo: '#e3e8ee', texto: '#334155' }; }
  etiquetaEstado(estado: string): string { return ESTADO_FLUJO_ETIQUETA[estado as EstadoFlujo] ?? estado; }
  primeraLinea(t: string): string { return t.split('\n')[0]; }
  segundaLinea(t: string): string { return t.split('\n')[1] ?? ''; }
}
