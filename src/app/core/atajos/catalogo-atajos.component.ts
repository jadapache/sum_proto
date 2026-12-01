import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AtajosService } from './atajos.service';

/** Catálogo «Atajos de teclado y comandos» (F1): transversales, módulo activo y pantalla activa. */
@Component({
  selector: 'app-catalogo-atajos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .velo { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); display: flex; align-items: center; justify-content: center; z-index: 3000; padding: 16px; }
    .dialogo { background: #f8fafc; border-radius: 16px; width: min(560px, 100%); max-height: min(640px, 92vh); display: flex; flex-direction: column; box-shadow: 0 20px 50px rgba(15, 23, 42, .35); }
    header { padding: 22px 26px 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; border-bottom: 1px solid #e2e8f0; }
    h2 { margin: 0 0 4px; font-size: 20px; color: #0f172a; }
    header p { margin: 0; font-size: 13px; color: #64748b; }
    .cerrar { border: 0; background: none; font-size: 22px; line-height: 1; cursor: pointer; color: #475569; }
    .cuerpo { padding: 8px 26px 12px; overflow: auto; }
    h3 { margin: 18px 0 8px; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: #0284c7; }
    ul { list-style: none; margin: 0; padding: 0; border: 1px solid #e2e8f0; border-radius: 10px; background: #fff; }
    li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 14px; }
    li + li { border-top: 1px solid #eef1f4; }
    .tit { font-weight: 600; font-size: 14px; color: #0f172a; }
    .desc { font-size: 12px; color: #64748b; }
    kbd { font-family: inherit; font-size: 13px; font-weight: 600; background: #f1f5f9; border: 1px solid #cbd5e1; border-bottom-width: 2px; border-radius: 7px; padding: 4px 10px; white-space: nowrap; color: #0f172a; }
    .vacio { color: #94a3b8; font-style: italic; font-size: 13px; padding: 12px 14px; border: 1px solid #e2e8f0; border-radius: 10px; background: #fff; }
    footer { padding: 12px 26px 16px; font-size: 13px; color: #64748b; border-top: 1px solid #e2e8f0; }
    footer kbd { font-size: 12px; padding: 2px 7px; }
  `],
  template: `
    @if (svc.catalogoAbierto()) {
      <div class="velo" (click)="svc.cerrarCatalogo()" data-testid="catalogo-velo">
        <section class="dialogo" role="dialog" aria-modal="true" aria-labelledby="cat-titulo" data-testid="catalogo-atajos" (click)="$event.stopPropagation()">
          <header>
            <div>
              <h2 id="cat-titulo">Atajos de Teclado y Comandos</h2>
              <p>Comandos transversales y atajos contextuales activos</p>
            </div>
            <button type="button" class="cerrar" aria-label="Cerrar" data-testid="catalogo-cerrar" (click)="svc.cerrarCatalogo()">×</button>
          </header>
          <div class="cuerpo">
            @for (g of svc.catalogo(); track g.ambito) {
              <h3 [attr.data-testid]="'grupo-' + g.ambito">{{ g.titulo }}</h3>
              @if (g.items.length) {
                <ul>
                  @for (i of g.items; track i.id) {
                    <li data-testid="atajo-item">
                      <span><span class="tit">{{ i.titulo }}</span><br /><span class="desc">{{ i.descripcion }}</span></span>
                      <kbd>{{ i.tecla }}</kbd>
                    </li>
                  }
                </ul>
              } @else {
                <p class="vacio" data-testid="atajo-vacio">{{ g.vacio }}</p>
              }
            }
          </div>
          <footer>Presione <kbd>F1</kbd> o <kbd>Esc</kbd> para salir</footer>
        </section>
      </div>
    }
  `
})
export class CatalogoAtajosComponent {
  readonly svc = inject(AtajosService);
}
