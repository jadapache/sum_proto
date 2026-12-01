import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { SelectorRolComponent } from '../../../../modules/sum-mod/components/selector-rol.component';
import { UsuarioService } from '../../../../modules/sum-mod/services/usuario.service';

/**
 * Menú del usuario del encabezado (réplica de la app real: appqas). Muestra la sede actual y la sección de
 * cuenta; en lugar de «Cambiar de sede» ofrece el combobox de rol de la demo (el rol es simulado).
 */
@Component({
  selector: 'app-menu-usuario',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectorRolComponent],
  template: `
    <button type="button" class="badge" data-testid="menu-usuario-btn" aria-haspopup="true"
      [attr.aria-expanded]="abierto()" (click)="alternar()">
      <span class="badge__avatar">U</span>
      <span class="badge__datos">
        <span class="badge__nombre">usuario2039</span>
        <span class="badge__sede">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
          FCV - Hospital Internacional de Colombia
        </span>
      </span>
      <svg class="badge__chevron" [class.badge__chevron--arriba]="abierto()" viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
        <path d="M5 8l5 5 5-5z"/>
      </svg>
    </button>

    @if (abierto()) {
      <div class="panel" role="menu" data-testid="menu-usuario">
        <div class="panel__cabecera">
          <span class="panel__avatar">U</span>
          <div>
            <div class="panel__usuario">usuario2039</div>
            <span class="panel__sesion">
              <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M6.5 10.2l2.4 2.4 4.6-4.8"/></svg>
              Sesión activa
            </span>
          </div>
        </div>

        <div class="panel__seccion">
          <div class="panel__titulo">SEDE ACTUAL</div>
          <div class="sede">
            <span class="sede__icono">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
            </span>
            <span class="sede__texto">
              <span class="sede__nombre">FCV - Hospital Internacional de Colombia</span>
              <span class="sede__sucursal">Sucursal: HOSPITAL INTERNACIONAL DE COLOMBIA</span>
            </span>
            <span class="sede__estado">Activa</span>
          </div>
        </div>

        <div class="panel__seccion">
          <div class="panel__titulo">ROL DE LA DEMO</div>
          <app-selector-rol />
          <p class="panel__nota">Actuando como <strong>{{ usuarios.actual().nombre }}</strong>. El rol es simulado; no es autenticación.</p>
        </div>

        <div class="panel__seccion panel__seccion--cuenta">
          <div class="panel__titulo">CUENTA</div>
          <button type="button" class="item" role="menuitem" disabled title="No disponible en el prototipo">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
            Ver mi cuenta
          </button>
          <button type="button" class="item" role="menuitem" disabled title="No disponible en el prototipo">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
            Preferencias
          </button>
          <button type="button" class="item" role="menuitem" disabled title="No disponible en el prototipo">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M16 7l3 3"/></svg>
            Cambiar contraseña
          </button>
          <button type="button" class="item item--salir" role="menuitem" disabled title="No disponible en el prototipo">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
            Cerrar sesión
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    :host { position: relative; display: block; font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; }
    .badge { display: flex; align-items: center; gap: 10px; background: none; border: 0; padding: 0; cursor: pointer; font: inherit; color: inherit; text-align: left; }
    .badge__avatar, .panel__avatar {
      width: 32px; height: 32px; border-radius: 50%; background: #d7e5f2; color: #094e95; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600;
    }
    .badge__datos { display: flex; flex-direction: column; line-height: 1.25; min-width: 0; max-width: 150px; }
    .badge__nombre { font-size: 12px; font-weight: 600; }
    .badge__sede { display: flex; align-items: center; gap: 4px; font-size: 11px; color: #5e5e5e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .badge__sede svg { flex-shrink: 0; }
    .badge__chevron { color: #5e5e5e; transition: transform 0.15s; }
    .badge__chevron--arriba { transform: rotate(180deg); }

    .panel {
      position: fixed; top: 64px; right: 24px; width: 320px; max-width: 92vw; max-height: calc(100vh - 80px); overflow-y: auto;
      background: #fff; border: 1px solid #dee1e4; border-radius: 16px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); z-index: 1200;
    }
    .panel__cabecera { display: flex; align-items: center; gap: 12px; padding: 20px; border-bottom: 1px solid #dee1e4; }
    .panel__avatar { width: 48px; height: 48px; font-size: 14px; }
    .panel__usuario { font-size: 14px; font-weight: 600; }
    .panel__sesion { display: inline-flex; align-items: center; gap: 4px; margin-top: 2px; padding: 2px 8px; border-radius: 9999px; background: #f6faff; color: #226cb6; font-size: 11px; }
    .panel__seccion { padding: 16px 20px; border-bottom: 1px solid #dee1e4; }
    .panel__seccion--cuenta { border-bottom: 0; padding-bottom: 12px; }
    .panel__titulo { margin-bottom: 10px; font-size: 11px; font-weight: 500; letter-spacing: 0.06em; color: #5e5e5e; }
    .panel__nota { margin: 8px 0 0; font-size: 11px; color: #6b7280; }

    .sede { display: flex; align-items: center; gap: 10px; padding: 12px; background: #f4f5f7; border: 1px solid #dee1e4; border-radius: 12px; }
    .sede__icono { width: 36px; height: 36px; border-radius: 10px; background: #fff; color: #226cb6; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .sede__texto { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .sede__nombre { font-size: 12px; font-weight: 500; }
    .sede__sucursal { font-size: 10px; color: #5e5e5e; text-transform: uppercase; }
    .sede__estado { padding: 2px 10px; border-radius: 8px; background: #d4edda; color: #166534; font-size: 12px; font-weight: 500; }

    .item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 8px; background: none; border: 0; border-radius: 8px; cursor: pointer; font: inherit; font-size: 12px; color: #24354e; text-align: left; }
    .item:hover:not(:disabled) { background: #f4f5f7; }
    .item:disabled { cursor: default; }
    .item svg { color: #5e5e5e; }
    .item--salir { margin-top: 12px; color: #226cb6; }
    .item--salir svg { color: #226cb6; }
  `
})
export class MenuUsuarioComponent {
  readonly usuarios = inject(UsuarioService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly abierto = signal(false);

  @HostListener('document:click', ['$event'])
  cerrarAlClicFuera(e: Event): void {
    if (this.abierto() && !this.host.nativeElement.contains(e.target as Node)) this.abierto.set(false);
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    this.abierto.set(false);
  }

  alternar(): void {
    this.abierto.update((v) => !v);
  }
}
