import { Component, computed, effect, input, output, signal } from '@angular/core';
import { MenuItem } from '../../models/menu.model';
import { tieneFormulario } from '../../form-registry';

@Component({
  selector: 'app-menu-node',
  standalone: true,
  template: `
    @if (item().children && item().children!.length > 0) {
      <div class="menu-group" [class.level-0]="level() === 0" [class.is-open]="isOpen()">
        <button
          type="button"
          class="menu-group-btn"
          [class.level-0-btn]="level() === 0"
          [class.level-1-btn]="level() === 1"
          [class.level-gt1-btn]="level() > 1"
          [class.group-off]="!conPantalla()"
          (click)="toggleOpen()"
          [title]="conPantalla() ? item().name : item().name + ' (sin pantallas en el prototipo)'"
        >
          @if (level() === 0 && (item().name.toLowerCase().includes('configuraci') || item().id.toLowerCase().includes('conf'))) {
            <!-- Gear Icon for Configuration Group -->
            <svg class="node-icon gear-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          } @else {
            <!-- Window Grid Icon identical to screenshot -->
            <svg class="node-icon grid-icon" viewBox="0 0 16 16" width="18" height="18" fill="none">
              <path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M9.25 3.5h-2.5v2h2.5zM4 3.5h1.25v2H2.5V5A1.5 1.5 0 0 1 4 3.5M2.5 7h2.75v2H2.5zm0 3.5v.5A1.5 1.5 0 0 0 4 12.5h1.25v-2zm4.25 0v2h2.5v-2zm4 0v2H12a1.5 1.5 0 0 0 1.5-1.5v-.5zM13.5 9h-2.75V7h2.75zM9.25 9h-2.5V7h2.5zm1.5-5.5v2h2.75V5A1.5 1.5 0 0 0 12 3.5zM4 2a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3z"/>
            </svg>
          }
          <span class="node-label">{{ item().name }}</span>
          <svg class="node-chevron" [class.open]="isOpen()" viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
            @if (isOpen()) {
              <path fill-rule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clip-rule="evenodd"/>
            } @else {
              <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"/>
            }
          </svg>
        </button>

        @if (isOpen()) {
          <div class="menu-children-container">
            @for (child of item().children; track child.id) {
              <app-menu-node
                [item]="child"
                [level]="level() + 1"
                [activeId]="activeId()"
                (itemSelect)="itemSelect.emit($event)"
              />
            }
          </div>
        }
      </div>
    } @else {
      <!-- Leaf Menu Item -->
      <button
        type="button"
        class="leaf-item-btn"
        [class.leaf-off]="!habilitado()"
        [disabled]="!habilitado()"
        [class.leaf-active]="item().id === activeId()"
        [attr.aria-current]="item().id === activeId() ? 'page' : null"
        [style.padding-left.px]="14 + (level() * 22)"
        (click)="itemSelect.emit(item())"
        [title]="habilitado() ? item().name : item().name + ' (sin pantalla en el prototipo)'"
      >
        @if (item().icon === 'globe') {
          <svg class="node-icon globe-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="12" cy="12" r="10"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
        } @else {
          <svg class="node-icon grid-icon" viewBox="0 0 16 16" width="16" height="16" fill="none">
            <path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M9.25 3.5h-2.5v2h2.5zM4 3.5h1.25v2H2.5V5A1.5 1.5 0 0 1 4 3.5M2.5 7h2.75v2H2.5zm0 3.5v.5A1.5 1.5 0 0 0 4 12.5h1.25v-2zm4.25 0v2h2.5v-2zm4 0v2H12a1.5 1.5 0 0 0 1.5-1.5v-.5zM13.5 9h-2.75V7h2.75zM9.25 9h-2.5V7h2.5zm1.5-5.5v2h2.75V5A1.5 1.5 0 0 0 12 3.5zM4 2a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V5a3 3 0 0 0-3-3z"/>
          </svg>
        }
        <span class="leaf-label">{{ item().name }}</span>
        @if (item().shortcut) {
          <span class="leaf-shortcut">{{ item().shortcut }}</span>
        }
      </button>
    }
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .menu-group {
      display: flex;
      flex-direction: column;
      width: 100%;
      margin: 2px 0;
    }

    .menu-group-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      border: none;
      background: transparent;
      padding: 8px 12px;
      cursor: pointer;
      text-align: left;
      font-family: inherit;
      border-radius: 6px;
      transition: all 0.15s ease;
      color: #5e5e5e;
    }

    .menu-group-btn:hover {
      background: #f4f5f7;
      color: #094e95;
    }

    /* Active open level 0 card badge effect matching screenshot */
    .menu-group.level-0.is-open > .level-0-btn {
      background: #f6faff;
      color: #226cb6;
      font-weight: 500;
      border-radius: 8px;
    }

    .menu-group.level-0.is-open > .level-0-btn .node-icon {
      color: #226cb6;
    }

    .menu-group.level-0.is-open > .level-0-btn .node-chevron {
      color: #226cb6;
    }

    /* Grupo sin ninguna opción con pantalla: texto tenue, pero se puede abrir para ver lo que contiene */
    .menu-group-btn.group-off,
    .menu-group-btn.group-off:hover,
    .menu-group.level-0.is-open > .level-0-btn.group-off {
      color: #97a0b0;
      font-weight: inherit;
    }

    .menu-group.level-0.is-open > .level-0-btn.group-off {
      background: transparent;
    }

    .group-off .node-icon,
    .group-off .node-chevron,
    .menu-group.level-0.is-open > .level-0-btn.group-off .node-icon,
    .menu-group.level-0.is-open > .level-0-btn.group-off .node-chevron {
      color: #c3c8d0;
    }

    .level-1-btn {
      padding-left: 36px;
      font-size: 12px;
      font-weight: 500;
      color: #5e5e5e;
    }

    .level-gt1-btn {
      padding-left: 58px;
      font-size: 12px;
      color: #5e5e5e;
    }

    .node-icon {
      flex-shrink: 0;
      color: #5e5e5e;
    }

    .node-label {
      flex: 1;
      font-size: 12px;
      font-weight: 500;
      white-space: normal;
      line-height: 1.35;
      word-break: break-word;
    }

    .level-1-btn .node-label,
    .level-gt1-btn .node-label {
      font-size: 11px;
      font-weight: 400;
    }


    .leaf-item-btn .grid-icon,
    .level-1-btn .grid-icon,
    .level-gt1-btn .grid-icon {
      width: 14px;
      height: 14px;
    }


    .node-chevron {
      flex-shrink: 0;
      color: #5e5e5e;
      transition: transform 0.2s;
    }

    .menu-children-container {
      display: flex;
      flex-direction: column;
      width: 100%;
      padding-top: 2px;
      padding-bottom: 4px;
    }

    .leaf-item-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      border: none;
      background: transparent;
      padding-top: 7px;
      padding-bottom: 7px;
      padding-right: 12px;
      cursor: pointer;
      text-align: left;
      font-family: inherit;
      border-radius: 6px;
      transition: all 0.12s ease;
      color: #5e5e5e;
    }

    .leaf-item-btn:hover {
      background: #f6faff;
      color: #094e95;
      font-weight: 500;
    }

    .leaf-item-btn:hover .node-icon {
      color: #226cb6;
    }

    /* Opción abierta en el área de trabajo (como «Impresión de Manillas» en appqas) */
    .leaf-item-btn.leaf-active {
      background: #d7e5f2;
      color: #094e95;
      font-weight: 500;
    }

    .leaf-item-btn.leaf-active .node-icon {
      color: #226cb6;
    }

    /* Opción sin pantalla en el prototipo: texto tenue e inhabilitado */
    .leaf-item-btn.leaf-off {
      color: #97a0b0;
      cursor: not-allowed;
    }

    .leaf-item-btn.leaf-off:hover {
      background: transparent;
      font-weight: inherit;
    }

    .leaf-item-btn.leaf-off .node-icon,
    .leaf-item-btn.leaf-off:hover .node-icon {
      color: #c3c8d0;
    }

    .leaf-label {
      flex: 1;
      font-size: 11px;
      line-height: 1.35;
      min-width: 0;
      overflow-wrap: break-word;
    }

    .leaf-shortcut {
      flex-shrink: 0;
      margin-left: auto;
      font-size: 11px;
      font-weight: 600;
      color: #5e5e5e;
      background: #f4f5f7;
      padding: 0 5px;
      white-space: nowrap;
      font-size: 10px;
      border-radius: 4px;
      border: 1px solid #dee1e4;
    }
  `]
})
export class MenuNodeComponent {
  item = input.required<MenuItem>();
  level = input<number>(0);
  /** Id de la pantalla abierta: se resalta y sus grupos ancestros se abren. */
  activeId = input<string | null>(null);

  itemSelect = output<MenuItem>();

  isOpen = signal<boolean>(false);
  /** Solo las opciones con pantalla registrada se pueden abrir. */
  readonly habilitado = computed(() => tieneFormulario(this.item().id));
  /** Un grupo solo se ve normal si al menos una opción descendiente tiene pantalla. */
  readonly conPantalla = computed(() => this.hayPantalla(this.item()));

  constructor() {
    effect(() => {
      const id = this.activeId();
      if (id && this.contiene(this.item(), id)) this.isOpen.set(true);
    });
  }

  private hayPantalla(nodo: MenuItem): boolean {
    return nodo.children?.length ? nodo.children.some((h) => this.hayPantalla(h)) : tieneFormulario(nodo.id);
  }

  private contiene(nodo: MenuItem, id: string): boolean {
    return (nodo.children ?? []).some((h) => h.id === id || this.contiene(h, id));
  }

  toggleOpen(): void {
    this.isOpen.update(v => !v);
  }
}
