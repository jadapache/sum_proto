import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DemoService } from '../services/demo.service';
import { UsuarioService } from '../services/usuario.service';

/**
 * Selector de usuario/rol SIMULADO para la demo multi-actor (TASK-006, A14). No es autenticación.
 * El resto de pantallas leen `UsuarioService.actual()` para decidir bandejas y acciones.
 */
@Component({
  selector: 'app-selector-rol',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="selector-rol" title="Rol simulado de la demo (no es autenticación)">
      <label for="rol-demo">Rol demo</label>
      <select id="rol-demo" data-testid="selector-rol" [value]="usuarios.actual().usuario" (change)="cambiar($event)">
        @for (u of usuarios.usuarios; track u.usuario) {
          <option [value]="u.usuario">{{ u.nombre }}</option>
        }
      </select>
      <button type="button" class="reset" (click)="restablecer()" title="Restablecer datos de demo">Restablecer demo</button>
    </div>
  `,
  styles: `
    .selector-rol { display: flex; align-items: center; gap: 6px; font-size: 12px; margin-right: 12px; }
    select { max-width: 220px; padding: 2px 4px; border: 1px solid #c8ccd0; border-radius: 4px; background: #fff; }
    .reset { padding: 2px 8px; border: 1px solid #c8ccd0; border-radius: 4px; background: #f5f6f7; cursor: pointer; }
    .reset:hover { background: #e9ebed; }
  `
})
export class SelectorRolComponent {
  readonly usuarios = inject(UsuarioService);
  private readonly demo = inject(DemoService);

  cambiar(e: Event): void {
    this.usuarios.cambiar((e.target as HTMLSelectElement).value);
  }

  async restablecer(): Promise<void> {
    if (typeof confirm === 'function' && !confirm('¿Restablecer todos los datos de demo de este navegador?')) return;
    await this.demo.restablecer();
  }
}
