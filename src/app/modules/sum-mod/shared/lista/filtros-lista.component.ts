import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CampoFechaComponent } from '../../../../shared/components/filtros/campo-fecha.component';
import { MultiselectDropdownComponent } from '../../../../shared/components/filtros/multiselect-dropdown.component';
import { PanelFiltrosComponent } from '../../../../shared/components/filtros/panel-filtros.component';
import { FilaFiltrable, VistaLista } from './vista-lista';

/** Filtros comunes de las listas de trabajo de Suministros: REQ-ID o insumo y rango de fechas de registro. */
@Component({
  selector: 'app-filtros-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PanelFiltrosComponent, CampoFechaComponent, MultiselectDropdownComponent],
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
        <app-multiselect-dropdown etiqueta="Tipo de producto" testid="f-tipos" [opciones]="tipos()" [seleccion]="vista().borrador().tipos"
          (alternar)="vista().alternarTipo($event)" />
      }
    </app-panel-filtros>
  `,
})
export class FiltrosListaComponent {
  readonly vista = input.required<VistaLista<FilaFiltrable>>();
  /** Si se informan, se agrega el filtro de selección múltiple por tipo de producto. */
  readonly tipos = input<readonly { id: string; nombre: string }[]>([]);
}
