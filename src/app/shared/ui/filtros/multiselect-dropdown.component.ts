import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';

export interface OpcionMulti {
  id: string;
  nombre: string;
}

/** Lista desplegable de selección múltiple (casillas dentro de un panel). Sin selección = todos. */
@Component({
  selector: 'app-multiselect-dropdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pf-campo ms">
      <label [attr.for]="'ms-' + testid()">{{ etiqueta() }}</label>
      <button type="button" class="ms-btn" [id]="'ms-' + testid()" [attr.data-testid]="testid()" aria-haspopup="listbox"
        [attr.aria-expanded]="abierto()" (click)="abierto.set(!abierto())">
        <span class="ms-texto" data-testid="ms-resumen">{{ resumen() }}</span><span class="ms-flecha" aria-hidden="true">▾</span>
      </button>
      @if (abierto()) {
        <div class="ms-panel" role="listbox" aria-multiselectable="true" [attr.data-testid]="testid() + '-panel'">
          @for (o of opciones(); track o.id) {
            <label class="ms-op"><input type="checkbox" [attr.data-testid]="'f-tipo-' + o.id" [checked]="seleccion().includes(o.id)"
              (change)="alternar.emit(o.id)" /> {{ o.nombre }}</label>
          }
        </div>
      }
      <div class="pf-campo__pie"></div>
    </div>
  `,
  styles: [`
    .ms { position: relative; }
    .ms-btn { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left; font: inherit; font-size: 13px;
      padding: 6px 8px; border: 1px solid #c6d0de; border-radius: 4px; background: #fff; cursor: pointer; }
    .ms-btn:focus-visible { outline: 2px solid #226cb6; }
    .ms-texto { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ms-panel { position: absolute; z-index: 20; left: 0; right: 0; top: 100%; margin-top: 2px; background: #fff; border: 1px solid #c6d0de;
      border-radius: 4px; box-shadow: 0 4px 12px rgba(0,0,0,.12); padding: 6px 8px; display: flex; flex-direction: column; gap: 4px; }
    .ms-op { display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
  `]
})
export class MultiselectDropdownComponent {
  readonly etiqueta = input.required<string>();
  readonly testid = input.required<string>();
  readonly opciones = input.required<readonly OpcionMulti[]>();
  readonly seleccion = input.required<readonly string[]>();
  readonly alternar = output<string>();

  readonly abierto = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly resumen = computed(() => {
    const ids = this.seleccion();
    if (!ids.length) return 'Todos';
    const nombres = this.opciones().filter((o) => ids.includes(o.id)).map((o) => o.nombre);
    return nombres.length <= 2 ? nombres.join(', ') : `${nombres.length} seleccionados`;
  });

  @HostListener('document:click', ['$event'])
  fuera(e: Event): void {
    if (this.abierto() && !this.host.nativeElement.contains(e.target)) this.abierto.set(false);
  }

  @HostListener('keydown.escape')
  cerrar(): void {
    this.abierto.set(false);
  }
}
