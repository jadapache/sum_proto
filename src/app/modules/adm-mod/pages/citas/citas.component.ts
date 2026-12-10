import { Component, signal } from '@angular/core';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { OpcionDropdown } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

interface CampoFiltro {
  etiqueta: string;
  placeholder: string;
  max: number;
  pista?: string;
}

@Component({
  selector: 'app-citas',
  standalone: true,
  imports: [PageHeaderComponent, DropdownComponent],
  templateUrl: './citas.component.html',
  styleUrl: './citas.component.css'
})
export class CitasComponent {
  readonly showFilters = signal(true);

  readonly tiposDocumento: OpcionDropdown[] = ['Cédula de Ciudadanía', 'Tarjeta de Identidad', 'Cédula de Extranjería']
    .map(t => ({ valor: t, etiqueta: t }));
  readonly porPagina: OpcionDropdown[] = ['20', '50', '100'].map(n => ({ valor: n, etiqueta: n }));

  readonly campos: CampoFiltro[] = [
    { etiqueta: 'Número de Documento', placeholder: 'Ej. A1B2C3', max: 16, pista: 'Admite letras y números' },
    { etiqueta: 'Apellidos del Paciente', placeholder: 'Apellidos', max: 50 },
    { etiqueta: 'Nombres del Paciente', placeholder: 'Nombres', max: 50 },
    { etiqueta: 'Médico Tratante', placeholder: 'Nombre del médico', max: 100 },
    { etiqueta: 'Consultorio', placeholder: 'Nombre del consultorio', max: 50 },
    { etiqueta: 'Tipo de Atención', placeholder: 'Nombre del tipo', max: 50 }
  ];

  toggleFilters(): void {
    this.showFilters.update(v => !v);
  }
}
