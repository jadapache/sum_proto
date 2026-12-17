import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DivisionPoliticaItem } from '../../../models/division-politica.model';

/** Árbol recursivo de la división política: filas con icono por nivel, expandir/contraer y selección. */
@Component({
  selector: 'app-arbol-division',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [NgTemplateOutlet],
  templateUrl: './arbol-division.component.html',
  styleUrl: './arbol-division.component.css'
})
export class ArbolDivisionComponent {
  readonly nodos = input.required<DivisionPoliticaItem[]>();
  readonly seleccionado = input<DivisionPoliticaItem | null>(null);
  readonly seleccionar = output<DivisionPoliticaItem>();

  protected alternar(nodo: DivisionPoliticaItem, evento: MouseEvent): void {
    evento.stopPropagation();
    nodo.expanded = !nodo.expanded;
  }
}
