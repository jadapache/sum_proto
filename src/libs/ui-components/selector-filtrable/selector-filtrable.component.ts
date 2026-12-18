import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';

export interface OpcionFiltrable {
  id: number;
  etiqueta: string;
  /** Segunda línea opcional en la lista (cargo, estado…); también participa en el filtrado. */
  detalle?: string;
}

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Lista desplegable con filtro: se escribe parte del código o del nombre y solo quedan las opciones que coinciden. */
@Component({
  selector: 'app-selector-filtrable',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sf">
      <input type="text" class="sf-input" role="combobox" autocomplete="off" data-testid="sf-input" [class.sf-mal]="invalido()"
        [attr.aria-expanded]="abierto()" [placeholder]="placeholder()" [value]="abierto() ? texto() : etiquetaActual()"
        (focus)="abrir()" (input)="escribir($event)" (keydown)="teclas($event)" (blur)="cerrar()" />
      @if (abierto()) {
        <ul class="sf-lista" role="listbox" data-testid="sf-lista" [style.top.px]="pos().top" [style.left.px]="pos().left" [style.width.px]="pos().width">
          @for (o of filtradas(); track o.id; let i = $index) {
            <li role="option" class="sf-op" data-testid="sf-opcion" [class.sf-op--on]="i === activa()" [class.sf-op--sel]="o.id === valor()"
              (mousedown)="elegir(o, $event)">{{ o.etiqueta }}@if (o.detalle) { <small class="sf-det" data-testid="sf-detalle">{{ o.detalle }}</small> }</li>
          } @empty { <li class="sf-vacio" data-testid="sf-vacio">Sin coincidencias</li> }
        </ul>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .sf { position: relative; }
    .sf-input { width: 100%; box-sizing: border-box; height: 37px; padding: 0 12px; border: 1px solid #dee1e4; border-radius: 12px; background: #fff; font: inherit; font-size: 13px; color: #24354e; }
    .sf-input:focus { outline: 2px solid #226cb6; outline-offset: -1px; }
    .sf-mal { border-color: #b91c1c; background: #fef2f2; }
    .sf-lista { position: fixed; z-index: 1000; margin: 0; padding: 4px; list-style: none; max-height: 240px; overflow-y: auto; background: #fff; border: 1px solid #dee1e4; border-radius: 12px; box-shadow: 0 8px 24px rgba(0, 0, 0, .12); }
    .sf-op, .sf-vacio { padding: 8px 10px; border-radius: 8px; font-size: 13px; color: #24354e; }
    .sf-op { cursor: pointer; }
    .sf-op--on { background: #e8f1fb; }
    .sf-det { display: block; margin-top: 1px; font-size: 11.5px; font-weight: 400; color: #5e5e5e; }
    .sf-op--sel { font-weight: 600; color: #094e95; }
    .sf-vacio { color: #5e5e5e; }
  `
})
export class SelectorFiltrableComponent {
  readonly opciones = input.required<readonly OpcionFiltrable[]>();
  readonly valor = input<number | null>(null);
  readonly placeholder = input('Escribe para buscar…');
  readonly invalido = input(false);
  readonly seleccionar = output<number | null>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Fija respecto a la ventana: la tabla que lo aloja recorta lo que se sale de ella. */
  readonly pos = signal({ top: 0, left: 0, width: 0 });
  readonly abierto = signal(false);
  readonly texto = signal('');
  readonly activa = signal(0);

  readonly etiquetaActual = computed(() => this.opciones().find((o) => o.id === this.valor())?.etiqueta ?? '');
  readonly filtradas = computed(() => {
    const t = normalizar(this.texto().trim());
    return t ? this.opciones().filter((o) => t.split(/\s+/).every((p) => normalizar(o.etiqueta + ' ' + (o.detalle ?? '')).includes(p))) : this.opciones();
  });

  private ubicar(): void { const r = this.el.nativeElement.getBoundingClientRect(); this.pos.set({ top: r.bottom + 4, left: r.left, width: r.width }); }
  abrir(): void { this.texto.set(''); this.activa.set(0); this.ubicar(); this.abierto.set(true); }
  cerrar(): void { this.abierto.set(false); }
  escribir(e: Event): void {
    this.texto.set((e.target as HTMLInputElement).value);
    this.activa.set(0);
    this.abierto.set(true);
  }
  elegir(o: OpcionFiltrable, e?: Event): void {
    e?.preventDefault(); // no pierde el foco antes de registrar la selección
    this.seleccionar.emit(o.id);
    this.abierto.set(false);
  }
  teclas(e: KeyboardEvent): void {
    const n = this.filtradas().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.abierto.set(true); this.activa.update((i) => Math.min(i + 1, Math.max(n - 1, 0))); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.activa.update((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && this.abierto()) { e.preventDefault(); const o = this.filtradas()[this.activa()]; if (o) this.elegir(o); }
    else if (e.key === 'Escape') { this.abierto.set(false); }
  }
}
