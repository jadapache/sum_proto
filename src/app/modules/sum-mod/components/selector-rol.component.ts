import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { DemoService } from '../services/demo.service';
import { UsuarioService } from '../services/usuario.service';

/**
 * Selector de usuario/rol SIMULADO para la demo multi-actor (TASK-006, A14). No es autenticación.
 * WI-014: combobox visual (lista con iniciales, nombre y actor) que vive en el menú del usuario.
 * El resto de pantallas leen `UsuarioService.actual()` para decidir bandejas y acciones.
 */
@Component({
  selector: 'app-selector-rol',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rol" title="Rol simulado de la demo (no es autenticación)">
      <div class="rol__actual">
        <span class="rol__avatar">{{ iniciales(usuarios.actual().nombre) }}</span>
        <span class="rol__texto"><span class="rol__nombre">{{ usuarios.actual().nombre }}</span><span class="rol__actor">{{ usuarios.actual().actor }}</span></span>
        <span class="rol__estado">Activo</span>
      </div>
      <button type="button" class="rol__cambiar" data-testid="cambiar-rol" [attr.aria-expanded]="editando()" (click)="alternarEdicion()">
        <span>Cambiar de rol</span>
        <svg class="rol__chevron" [class.rol__chevron--arriba]="editando()" viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 8l5 5 5-5z"/></svg>
      </button>
      @if (editando()) {
      <div class="rol__form">
      <label class="rol__label" for="rol-combobox">Rol <span class="rol__req">*</span></label>
      <button type="button" id="rol-combobox" class="rol__trigger" role="combobox" data-testid="selector-rol"
        aria-haspopup="listbox" aria-controls="rol-lista" [attr.aria-expanded]="abierto()"
        aria-label="Cambiar de rol (demo)"
        (click)="alternar()" (keydown)="teclaTrigger($event)">
        <span class="rol__avatar">{{ iniciales(seleccionado().nombre) }}</span>
        <span class="rol__texto">
          <span class="rol__nombre">{{ seleccionado().nombre }}</span>
          <span class="rol__actor">{{ seleccionado().actor }}</span>
        </span>
        <svg class="rol__chevron" [class.rol__chevron--arriba]="abierto()" viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"/>
        </svg>
      </button>

      @if (abierto()) {
        <ul class="rol__lista" id="rol-lista" role="listbox" aria-label="Roles de la demo" tabindex="-1" (keydown)="teclaLista($event)">
          @for (u of usuarios.usuarios; track u.usuario; let i = $index) {
            <li role="option" class="rol__opcion" data-testid="rol-opcion"
              [attr.aria-selected]="u.usuario === pendiente()"
              [class.rol__opcion--activa]="i === indice()"
              [class.rol__opcion--elegida]="u.usuario === pendiente()"
              (mouseenter)="indice.set(i)" (click)="elegir(u.usuario)">
              <span class="rol__avatar rol__avatar--sm">{{ iniciales(u.nombre) }}</span>
              <span class="rol__texto">
                <span class="rol__nombre">{{ u.nombre }}</span>
                <span class="rol__actor">{{ u.actor }}</span>
              </span>
              @if (u.usuario === pendiente()) {
                <svg class="rol__check" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path fill-rule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clip-rule="evenodd"/>
                </svg>
              }
            </li>
          }
        </ul>
      }

      <div class="rol__acciones">
        <button type="button" class="rol__btn rol__btn--pri" data-testid="confirmar-rol" [disabled]="pendiente() === usuarios.actual().usuario" (click)="confirmar()">Cambiarse</button>
        <button type="button" class="rol__btn" data-testid="cancelar-rol" (click)="cancelar()">Cancelar</button>
      </div>
      </div>
      }

      <button type="button" class="rol__reset" data-testid="restablecer-demo" (click)="restablecer()" title="Restablecer datos de demo">
        Restablecer datos de demo
      </button>
    </div>
  `,
  styles: `
    :host { display: block; font-family: var(--font-family-primary, 'Poppins', sans-serif); }
    .rol { position: relative; display: flex; flex-direction: column; gap: 8px; }
    .rol__trigger {
      display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 12px; cursor: pointer; text-align: left;
      background: #f6faff; border: 1px solid #a8c8e4; border-radius: 12px; color: #226cb6; font: inherit;
    }
    .rol__trigger:hover { background: #d7e5f2; }
    .rol__trigger:focus-visible, .rol__opcion:focus-visible { outline: 2px solid #226cb6; outline-offset: 1px; }
    .rol__avatar {
      width: 32px; height: 32px; border-radius: 50%; background: #d7e5f2; color: #094e95; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600;
    }
    .rol__avatar--sm { width: 28px; height: 28px; font-size: 10px; }
    .rol__texto { display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: 1.25; }
    .rol__nombre { font-size: 12px; font-weight: 500; color: #24354e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rol__actor { font-size: 10px; color: #6b7280; }
    .rol__chevron { flex-shrink: 0; color: #226cb6; transition: transform 0.15s; }
    .rol__chevron--arriba { transform: rotate(180deg); }
    .rol__lista {
      list-style: none; margin: 0; padding: 4px; display: flex; flex-direction: column; gap: 2px;
      background: #fff; border: 1px solid #dee1e4; border-radius: 12px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      max-height: 232px; overflow-y: auto;
    }
    .rol__opcion { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 8px; cursor: pointer; }
    .rol__opcion--activa { background: #f4f5f7; }
    .rol__opcion--elegida .rol__nombre { color: #094e95; font-weight: 600; }
    .rol__check { color: #226cb6; flex-shrink: 0; }
    .rol__actual { display: flex; align-items: center; gap: 10px; padding: 12px; background: #f4f5f7; border: 1px solid #dee1e4; border-radius: 12px; }
    .rol__estado { padding: 2px 10px; border-radius: 8px; background: #d4edda; color: #166534; font-size: 12px; font-weight: 500; }
    .rol__cambiar { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 8px 12px; background: #f6faff; border: 1px solid #a8c8e4; border-radius: 12px; color: #226cb6; font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; }
    .rol__cambiar:hover { background: #d7e5f2; }
    .rol__form { display: flex; flex-direction: column; gap: 8px; }
    .rol__label { font-size: 12px; font-weight: 500; }
    .rol__req { color: #b20000; }
    .rol__acciones { display: flex; gap: 8px; }
    .rol__btn { flex: 1; height: 33px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; color: #24354e; font: inherit; font-size: 12px; cursor: pointer; }
    .rol__btn:hover:not(:disabled) { background: #f4f5f7; }
    .rol__btn--pri { background: #226cb6; border-color: transparent; color: #fff; }
    .rol__btn--pri:hover:not(:disabled) { background: #094e95; }
    .rol__btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .rol__reset {
      align-self: flex-start; padding: 4px 8px; background: none; border: 0; border-radius: 8px; cursor: pointer;
      color: #6b7280; font: inherit; font-size: 11px; text-decoration: underline;
    }
    .rol__reset:hover { color: #24354e; }
  `
})
export class SelectorRolComponent {
  readonly usuarios = inject(UsuarioService);
  private readonly demo = inject(DemoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly abierto = signal(false);
  /** Formulario «Cambiar de rol» desplegado; el rol elegido queda pendiente hasta «Cambiarse». */
  readonly editando = signal(false);
  readonly pendiente = signal(this.usuarios.actual().usuario);
  readonly seleccionado = computed(() => this.usuarios.usuarios.find((u) => u.usuario === this.pendiente()) ?? this.usuarios.actual());
  /** Opción resaltada con el teclado o el ratón. */
  readonly indice = signal(0);
  private readonly total = computed(() => this.usuarios.usuarios.length);

  @HostListener('document:click', ['$event'])
  cerrarAlClicFuera(e: Event): void {
    if (this.abierto() && !this.host.nativeElement.contains(e.target as Node)) this.abierto.set(false);
  }

  alternar(): void {
    if (this.abierto()) {
      this.abierto.set(false);
      return;
    }
    this.indice.set(Math.max(0, this.usuarios.usuarios.findIndex((u) => u.usuario === this.pendiente())));
    this.abierto.set(true);
  }

  teclaTrigger(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.abierto()) this.alternar();
      else this.mover(e.key === 'ArrowDown' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && this.abierto()) {
      e.preventDefault();
      this.elegir(this.usuarios.usuarios[this.indice()].usuario);
    } else if (e.key === 'Escape' && this.abierto()) {
      e.stopPropagation();
      this.abierto.set(false);
    }
  }

  teclaLista(e: KeyboardEvent): void {
    this.teclaTrigger(e);
  }

  alternarEdicion(): void {
    if (this.editando()) this.cancelar();
    else {
      this.pendiente.set(this.usuarios.actual().usuario);
      this.editando.set(true);
    }
  }

  /** Elegir en la lista solo deja el rol pendiente. */
  elegir(usuario: string): void {
    this.pendiente.set(usuario);
    this.abierto.set(false);
  }

  confirmar(): void {
    this.usuarios.cambiar(this.pendiente());
    this.editando.set(false);
    this.abierto.set(false);
  }

  cancelar(): void {
    this.pendiente.set(this.usuarios.actual().usuario);
    this.editando.set(false);
    this.abierto.set(false);
  }

  iniciales(nombre: string): string {
    const palabras = nombre.replace(/\(.*?\)/g, '').split(/[\s/]+/).filter(Boolean);
    return (palabras[0]?.[0] ?? '?').toUpperCase() + (palabras[1]?.[0] ?? '').toUpperCase();
  }

  async restablecer(): Promise<void> {
    if (typeof confirm === 'function' && !confirm('¿Restablecer todos los datos de demo de este navegador?')) return;
    await this.demo.restablecer();
  }

  private mover(delta: number): void {
    this.indice.update((i) => (i + delta + this.total()) % this.total());
  }
}
