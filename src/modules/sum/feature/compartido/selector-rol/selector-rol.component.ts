import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { DemoService } from '../../../data-access/services/demo.service';
import { UsuarioService } from '../../../data-access/services/usuario.service';

/**
 * Selector de usuario/rol SIMULADO para la demo multi-actor (TASK-006, A14). No es autenticación.
 * WI-014: combobox visual; la tarjeta del usuario es el disparador y despliega la lista directamente.
 * El resto de pantallas leen `UsuarioService.actual()` para decidir bandejas y acciones.
 */
@Component({
  selector: 'app-selector-rol',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rol" title="Rol simulado de la demo (no es autenticación)">
      <button type="button" id="rol-combobox" class="rol__trigger" role="combobox" data-testid="selector-rol"
        aria-haspopup="listbox" aria-controls="rol-lista" [attr.aria-expanded]="abierto()"
        aria-label="Cambiar de rol"
        (click)="alternar()" (keydown)="teclaTrigger($event)">
        <span class="rol__avatar">{{ iniciales(usuarios.actual().nombre) }}</span>
        <span class="rol__texto">
          <span class="rol__nombre">{{ usuarios.actual().nombre }}</span>
          <span class="rol__actor">{{ usuarios.actual().actor }}</span>
        </span>
        <svg class="rol__chevron" [class.rol__chevron--arriba]="abierto()" viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 8l5 5 5-5z"/></svg>
      </button>

      @if (abierto()) {
        <input type="text" class="rol__filtro" data-testid="rol-filtro" placeholder="Filtrar roles…" aria-label="Filtrar roles" [value]="filtro()" (input)="filtrar($any($event.target).value)" (keydown)="teclaTrigger($event)" />
        <ul class="rol__lista" id="rol-lista" role="listbox" aria-label="Roles" tabindex="-1" (keydown)="teclaLista($event)">
          @for (u of lista(); track u.usuario; let i = $index) {
            <li role="option" class="rol__opcion" data-testid="rol-opcion"
              [attr.aria-selected]="u.usuario === usuarios.actual().usuario"
              [class.rol__opcion--activa]="i === indice()"
              [class.rol__opcion--elegida]="u.usuario === usuarios.actual().usuario"
              (mouseenter)="indice.set(i)" (click)="elegir(u.usuario)">
              <span class="rol__avatar rol__avatar--sm">{{ iniciales(u.nombre) }}</span>
              <span class="rol__texto">
                <span class="rol__nombre">{{ u.nombre }}</span>
              </span>
              @if (u.usuario === usuarios.actual().usuario) {
                <svg class="rol__check" viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path fill-rule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clip-rule="evenodd"/>
                </svg>
              }
            </li>
          } @empty { <li class="rol__vacio" data-testid="rol-vacio">Sin roles para ese filtro.</li> }
        </ul>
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
    .rol__filtro { box-sizing: border-box; width: 100%; padding: 6px 10px; border: 1px solid #dee1e4; border-radius: 10px; font: inherit; font-size: 12px; }
    .rol__vacio { padding: 6px 8px; font-size: 12px; color: #6b7280; list-style: none; }
    .rol__opcion { display: flex; align-items: center; gap: 10px; padding: 6px 8px; border-radius: 8px; cursor: pointer; }
    .rol__opcion--activa { background: #f4f5f7; }
    .rol__opcion--elegida .rol__nombre { color: #094e95; font-weight: 600; }
    .rol__check { color: #226cb6; flex-shrink: 0; }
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
  /** Opción resaltada con el teclado o el ratón. */
  readonly indice = signal(0);
  readonly filtro = signal('');
  /** Roles del módulo activo que coinciden con lo escrito (sin importar tildes ni mayúsculas). */
  readonly lista = computed(() => {
    const q = this.normalizar(this.filtro());
    return this.usuarios.delModulo().filter((u) => !q || this.normalizar(u.nombre).includes(q));
  });
  private normalizar(t: string): string {
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  filtrar(texto: string): void {
    this.filtro.set(texto);
    this.indice.set(0);
  }

  @HostListener('document:click', ['$event'])
  cerrarAlClicFuera(e: Event): void {
    if (this.abierto() && !this.host.nativeElement.contains(e.target as Node)) this.abierto.set(false);
  }

  alternar(): void {
    if (this.abierto()) {
      this.abierto.set(false);
      return;
    }
    this.filtro.set('');
    this.indice.set(Math.max(0, this.lista().findIndex((u) => u.usuario === this.usuarios.actual().usuario)));
    this.abierto.set(true);
  }

  teclaTrigger(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.abierto()) this.alternar();
      else this.mover(e.key === 'ArrowDown' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && this.abierto()) {
      e.preventDefault();
      const u = this.lista()[this.indice()];
      if (u) this.elegir(u.usuario);
    } else if (e.key === 'Escape' && this.abierto()) {
      e.stopPropagation();
      this.abierto.set(false);
    }
  }

  teclaLista(e: KeyboardEvent): void {
    this.teclaTrigger(e);
  }

  /** Elegir en la lista cambia el rol de inmediato. */
  elegir(usuario: string): void {
    this.usuarios.cambiar(usuario);
    this.abierto.set(false);
  }

  iniciales(nombre: string): string {
    const palabras = nombre.replace(/\(.*?\)/g, '').split(/[\s/]+/).filter(Boolean);
    return (palabras[0]?.[0] ?? '?').toUpperCase() + (palabras[1]?.[0] ?? '').toUpperCase();
  }

  async restablecer(): Promise<void> {
    if (typeof confirm === 'function' && !confirm('¿Restablecer todos los datos de demo de este navegador?')) return;
    await this.demo.restablecerConCasos();
  }

  private mover(delta: number): void {
    const n = this.lista().length;
    if (n) this.indice.update((i) => (i + delta + n) % n);
  }
}
