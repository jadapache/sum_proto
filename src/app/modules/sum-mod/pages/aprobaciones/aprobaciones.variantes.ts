import { AlertaComponent } from '../../../../shared/ui/alerta/alerta.component';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AprobacionesBase } from '../../shared/aprobaciones/aprobaciones-base';
import { TarjetaResultadosComponent } from '../../../../shared/ui/filtros/tarjeta-resultados.component';
import { FiltrosListaComponent } from '../../../../shared/ui/lista/filtros-lista.component';
import { ItemsSolicitudComponent } from '../../shared/items-solicitud/items-solicitud.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

/**
 * Variantes de UI-L-05 por opción de menú (A23). Desde D-014 hay una sola pantalla de firma: el nivel lo define el
 * rol activo (Especialista, Jefe del Servicio o Gerencia); puede aprobar o rechazar con observación.
 */

@Component({
  selector: 'app-aprobaciones-solicitud',
  standalone: true,
  imports: [PageHeaderComponent, AlertaComponent, ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent, ItemsSolicitudComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesSolicitudComponent extends AprobacionesBase {
  readonly titulo = 'Aprobar solicitud';
  readonly breadcrumb = 'Suministros / Solicitudes';
}
