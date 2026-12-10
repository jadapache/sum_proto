import { Component, signal } from '@angular/core';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

interface AlertaItem {
  id: string;
  atencion: string;
  paciente: string;
  tipoAlerta: string;
  detalle: string;
  habilitado: boolean;
  nivel: 'Baja' | 'Medio' | 'Alto';
}

@Component({
  selector: 'app-alertas-admisiones',
  standalone: true,
  imports: [PageHeaderComponent],
  templateUrl: './alertas-admisiones.component.html',
  styleUrl: './alertas-admisiones.component.css'
})
export class AlertasAdmisionesComponent {
  readonly kpis = [
    { cantidad: 0, etiqueta: 'Estancia', trazo: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10' },
    { cantidad: 3, etiqueta: 'Accidente de Tránsito', trazo: 'M22 12h-4l-3 9L9 3l-3 9H2' },
    { cantidad: 0, etiqueta: 'Autorizar Procedimiento', trazo: 'M8 6H21M8 12H21M8 18H21M3 6H3.01M3 12H3.01M3 18H3.01' },
    { cantidad: 0, etiqueta: 'PreTriage', trazo: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z' },
    { cantidad: 0, etiqueta: 'Salida Paciente', trazo: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9' }
  ];
  readonly estados = [
    { nombre: 'Bajo', color: '#10b981' },
    { nombre: 'Medio', color: '#f59e0b' },
    { nombre: 'Alto', color: '#ef4444' }
  ];

  readonly alerts = signal<AlertaItem[]>([
    {
      id: 'al-1',
      atencion: '2294155',
      paciente: 'Paciente 506230 Pruebas 506230',
      tipoAlerta: 'Accidente de Tránsito',
      detalle: '',
      habilitado: true,
      nivel: 'Alto'
    },
    {
      id: 'al-2',
      atencion: '2315587',
      paciente: 'Paciente 510501 Pruebas 510501',
      tipoAlerta: 'Accidente de Tránsito',
      detalle: '',
      habilitado: true,
      nivel: 'Alto'
    },
    {
      id: 'al-3',
      atencion: '2325071',
      paciente: 'Paciente 511576 Pruebas 511576',
      tipoAlerta: 'Accidente de Tránsito',
      detalle: '',
      habilitado: true,
      nivel: 'Alto'
    }
  ]);

  toggleAlert(alert: AlertaItem): void {
    alert.habilitado = !alert.habilitado;
  }
}
