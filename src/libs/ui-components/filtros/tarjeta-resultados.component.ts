import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input, model } from '@angular/core';

/**
 * Tarjeta de resultados (patrón de appqas, WI-014): cabecera con título y conteo, pista a la derecha,
 * cuerpo (tabla proyectada) o estado vacío con ícono, y pie con «Mostrando a–b de n» y paginación.
 * El padre pagina los datos con `pagina` y `porPagina`; este componente solo muestra y cambia esos valores.
 */
@Component({
  selector: 'app-tarjeta-resultados',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="tr-card" data-testid="tarjeta-resultados">
      <div class="tr-head">
        <svg class="tr-head__icono" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>
        </svg>
        <span>{{ titulo() }} — <strong data-testid="resultados-total">{{ total() }}</strong> resultado(s)</span>
        <span class="tr-head__pista">{{ pista() }}</span>
      </div>

      @if (total() > 0) {
        <div class="tr-cuerpo"><ng-content /></div>
      } @else {
        <div class="tr-vacio" data-testid="resultados-vacio">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>
          </svg>
          <p [attr.data-testid]="vacioTestid() || null">{{ vacio() }}</p>
        </div>
      }

      <div class="tr-pie">
        <span data-testid="resultados-rango">Mostrando {{ desde() }}–{{ hasta() }} de {{ total() }}</span>
        <div class="tr-pie__nav">
          <button type="button" class="tr-nav" data-testid="pag-anterior" aria-label="Página anterior"
            [disabled]="pagina() <= 1" (click)="pagina.set(pagina() - 1)">‹</button>
          @if (numerada()) {
            @for (p of numeros(); track $index) {
              @if (p === 0) { <span class="tr-pie__elipsis">…</span> }
              @else { <button type="button" class="tr-nav tr-num" [class.tr-num--activa]="p === pagina()" [attr.data-testid]="'pag-' + p" (click)="pagina.set(p)">{{ p }}</button> }
            }
          }
          <button type="button" class="tr-nav" data-testid="pag-siguiente" aria-label="Página siguiente"
            [disabled]="pagina() >= paginas()" (click)="pagina.set(pagina() + 1)">›</button>
          <span class="tr-pie__sep"></span>
          <select class="tr-select" data-testid="por-pagina" aria-label="Filas por página" (change)="cambiarTamano($event)">
            @for (n of tamanos; track n) { <option [value]="n" [selected]="n === porPagina()">{{ n }}</option> }
          </select>
          <span>por página</span>
        </div>
      </div>
    </section>
  `,
  styles: `
    app-tarjeta-resultados { display: block; }
    .tr-card { background: #fff; border: 1px solid #dee1e4; border-radius: 12px; font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; font-size: 12px; }
    .tr-head { display: flex; align-items: center; gap: 8px; padding: 12px 20px; border-bottom: 1px solid #dee1e4; }
    .tr-head__icono { color: #5e5e5e; }
    .tr-head__pista { margin-left: auto; color: #5e5e5e; }
    .tr-cuerpo { overflow-x: auto; }
    .tr-vacio { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px 20px; color: #5e5e5e; }
    .tr-vacio p { margin: 0; font-size: 14px; }
    .tr-pie { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; border-top: 1px solid #dee1e4; flex-wrap: wrap; }
    .tr-pie__nav { display: flex; align-items: center; gap: 6px; }
    .tr-pie__sep { width: 1px; height: 20px; background: #dee1e4; margin: 0 6px; }
    .tr-nav { width: 28px; height: 28px; border: 1px solid #dee1e4; border-radius: 8px; background: #fff; color: #24354e; cursor: pointer; font-size: 14px; line-height: 1; }
    .tr-nav:hover:not(:disabled) { background: #f4f5f7; }
    .tr-num { width: auto; min-width: 28px; padding: 0 6px; }
    .tr-num--activa { background: #226cb6; border-color: #226cb6; color: #fff; }
    .tr-pie__elipsis { color: #5e5e5e; padding: 0 2px; }
    .tr-nav:disabled { opacity: 0.4; cursor: default; }
    .tr-select { height: 28px; padding: 0 8px; border: 1px solid #dee1e4; border-radius: 8px; background: #fff; font: inherit; font-size: 12px; color: #24354e; }
  `
})
export class TarjetaResultadosComponent {
  readonly tamanos = [10, 20, 50, 100] as const;

  readonly titulo = input('Resultados');
  readonly pista = input('');
  readonly vacio = input('No hay resultados para los filtros indicados.');
  /** data-testid del mensaje de vacío (cada pantalla conserva el suyo). */
  readonly vacioTestid = input('');
  /** Paginación con números de página (1 2 3 … 5) en lugar de solo anterior/siguiente. */
  readonly numerada = input(false);
  readonly total = input(0);
  readonly pagina = model(1);
  readonly porPagina = model(20);

  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / this.porPagina())));
  /** Números de página visibles; 0 representa los puntos suspensivos. */
  readonly numeros = computed(() => {
    const n = this.paginas(), p = this.pagina();
    if (n <= 5) return Array.from({ length: n }, (_, i) => i + 1);
    const base = new Set([1, n, p - 1, p, p + 1].filter((x) => x >= 1 && x <= n));
    const orden = [...base].sort((a, b) => a - b);
    return orden.flatMap((x, i) => (i > 0 && x - orden[i - 1] > 1 ? [0, x] : [x]));
  });
  readonly desde = computed(() => (this.total() === 0 ? 0 : (this.pagina() - 1) * this.porPagina() + 1));
  readonly hasta = computed(() => Math.min(this.total(), this.pagina() * this.porPagina()));

  cambiarTamano(e: Event): void {
    this.porPagina.set(Number((e.target as HTMLSelectElement).value));
    this.pagina.set(1);
  }
}
