import { Component, signal } from '@angular/core';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { OpcionDropdown } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { ResponsableAcompananteComponent } from './responsable-acompanante.component';

type Pestana = 'basicos' | 'ingreso' | 'vinculaciones' | 'accidente' | 'egreso' | 'requisitos';

@Component({
  selector: 'app-atencion-paciente',
  standalone: true,
  imports: [PageHeaderComponent, DropdownComponent, ResponsableAcompananteComponent],
  templateUrl: './atencion-paciente.component.html',
  styleUrl: './atencion-paciente.component.css'
})
export class AtencionPacienteComponent {
  readonly activeTab = signal<Pestana>('basicos');
  readonly atencionCount = signal(0);
  readonly atencionEnEdicion = signal(false);

  readonly pestanasBloqueadas = ['Ingreso', 'Vinculaciones', 'Datos de accidente', 'Egreso', 'Requisitos'];
  readonly sucursales: OpcionDropdown[] = [{ valor: 'instituto', etiqueta: 'INSTITUTO NEUROLOGICO' }];
  readonly tiposAtencion: OpcionDropdown[] = ['Consulta Externa', 'Urgencias', 'Hospitalización']
    .map(t => ({ valor: t, etiqueta: t }));
  readonly muestras: OpcionDropdown[] = [{ valor: 'na', etiqueta: 'No Aplica' }];
  readonly sinOpciones: OpcionDropdown[] = [];

  nuevaAtencion(): void {
    this.atencionEnEdicion.set(true);
    this.atencionCount.update(c => c + 1);
    this.setTab('basicos');
  }

  refreshView(): void {
    this.setTab('basicos');
  }

  setTab(tab: Pestana): void {
    this.activeTab.set(tab);
  }
}
