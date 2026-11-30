import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-atencion-paciente',
  standalone: true,
  templateUrl: './atencion-paciente.component.html',
  styleUrls: ['./atencion-paciente.component.css']
})
export class AtencionPacienteComponent {
  readonly activeTab = signal<'basicos' | 'ingreso' | 'vinculaciones' | 'accidente' | 'egreso' | 'requisitos'>('basicos');
  readonly atencionCount = signal(0);
  readonly atencionEnEdicion = signal(false);

  nuevaAtencion(): void {
    this.atencionEnEdicion.set(true);
    this.atencionCount.update(c => c + 1);
    this.setTab('basicos');
  }

  refreshView(): void {
    this.setTab('basicos');
  }

  setTab(tab: 'basicos' | 'ingreso' | 'vinculaciones' | 'accidente' | 'egreso' | 'requisitos'): void {
    this.activeTab.set(tab);
  }
}
