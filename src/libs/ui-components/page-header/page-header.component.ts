import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

/**
 * Cabecera de pantalla: título, migas de pan (la última es la pantalla actual) y, a la derecha, las acciones proyectadas.
 *
 * ```html
 * <app-page-header titulo="Requerimientos" [migas]="['Suministros', 'Insumos']">
 *   <button type="button" class="btn-sec">Actualizar</button>
 * </app-page-header>
 * ```
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title" [attr.data-testid]="testidTitulo()">{{ titulo() }}</h2>
        <div class="breadcrumbs">{{ ruta() }}<span class="active-crumb">{{ actual() || titulo() }}</span></div>
      </div>
      <ng-content />
    </div>
  `,
  styles: `
    app-page-header { display: block; }
    .page-header { background: #fff; padding: 12px 24px; border-bottom: 1px solid #dee1e4; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .page-title { font-size: 20px; font-weight: 600; color: #24354e; margin: 0; line-height: 1.5; }
    .breadcrumbs { font-size: 12px; color: #5e5e5e; }
    .active-crumb { color: #226cb6; font-weight: 500; }
  `
})
export class PageHeaderComponent {
  readonly titulo = input.required<string>();
  /** Ruta hasta la pantalla, sin incluirla. */
  readonly migas = input<readonly string[]>([]);
  /** Texto de la miga activa si difiere del título. */
  readonly actual = input('');
  readonly testidTitulo = input<string | null>(null);

  protected readonly ruta = computed(() => (this.migas().length ? this.migas().join(' / ') + ' / ' : ''));
}
