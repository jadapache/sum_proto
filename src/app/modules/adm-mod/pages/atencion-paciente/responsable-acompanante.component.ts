import { Component } from '@angular/core';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { OpcionDropdown } from '../../../../shared/ui/dropdown/opcion-dropdown';

/** Tarjeta de datos del responsable y del acompañante de la atención. */
@Component({
  selector: 'app-responsable-acompanante',
  standalone: true,
  imports: [DropdownComponent],
  templateUrl: './responsable-acompanante.component.html',
  styleUrl: './responsable-acompanante.component.css'
})
export class ResponsableAcompananteComponent {
  readonly personas = ['Responsable', 'Acompañante'];
  readonly parentescos: OpcionDropdown[] = ['Padre/Madre', 'Hijo(a)', 'Cónyuge', 'Hermano(a)', 'Otro']
    .map(p => ({ valor: p, etiqueta: p }));
}
