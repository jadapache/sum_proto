import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CampoFechaComponent } from '../../../../shared/components/filtros/campo-fecha.component';
import { PanelFiltrosComponent } from '../../../../shared/components/filtros/panel-filtros.component';
import { FilaFiltrable, VistaLista } from './vista-lista';

/** Filtros comunes de las listas de trabajo de Suministros: REQ-ID o insumo y rango de fechas de registro. */
@Component({
  selector: 'app-filtros-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PanelFiltrosComponent, CampoFechaComponent],
  template: `
    <app-panel-filtros textoBuscar="Buscar" [activos]="vista().activos()" (buscar)="vista().buscar()" (limpiar)="vista().limpiar()">
      <div class="pf-campo">
        <label for="fl-q">REQ-ID o insumo</label>
        <input id="fl-q" type="text" placeholder="Ej: REQ-2026-00701" maxlength="80" data-testid="f-q"
          [value]="vista().borrador().q" (input)="vista().editar({ q: $any($event.target).value })" />
        <div class="pf-campo__pie"><span>Número de requerimiento o insumo</span><span>{{ vista().borrador().q.length }}/80</span></div>
      </div>
      <app-campo-fecha etiqueta="Fecha inicial" testid="f-desde" [value]="vista().borrador().desde" (valueChange)="vista().editar({ desde: $event })" />
      <app-campo-fecha etiqueta="Fecha final" testid="f-hasta" [value]="vista().borrador().hasta" (valueChange)="vista().editar({ hasta: $event })" />
      @if (tipos().length) {
        <fieldset class="pf-campo pf-tipos" data-testid="f-tipos">
          <legend>Tipo de producto</legend>
          @for (t of tipos(); track t.id) {
            <label class="pf-tipo"><input type="checkbox" [attr.data-testid]="'f-tipo-' + t.id" [checked]="vista().borrador().tipos.includes(t.id)"
              (change)="vista().alternarTipo(t.id)" /> {{ t.nombre }}</label>
          }
        </fieldset>
      }
    </app-panel-filtros>
  `,
  styles: [`
    .pf-tipos { border: 0; padding: 0; margin: 0; }
    .pf-tipos legend { font-size: 12px; color: #24354e; margin-bottom: 4px; padding: 0; }
    .pf-tipo { display: inline-flex; align-items: center; gap: 4px; margin-right: 12px; font-size: 12px; }
  `]
})
export class FiltrosListaComponent {
  readonly vista = input.required<VistaLista<FilaFiltrable>>();
  /** Si se informan, se agrega el filtro de selección múltiple por tipo de producto. */
  readonly tipos = input<readonly { id: string; nombre: string }[]>([]);
}
