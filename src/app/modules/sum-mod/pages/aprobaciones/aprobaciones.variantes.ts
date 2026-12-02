import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AprobacionesBase } from '../../shared/aprobaciones/aprobaciones-base';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { FiltrosListaComponent } from '../../shared/lista/filtros-lista.component';
import { ItemsSolicitudComponent } from '../../shared/items-solicitud/items-solicitud.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';

/**
 * Variantes de UI-L-05 por opción de menú (A23). Desde D-014 hay una sola pantalla de firma: el nivel lo define el
 * rol activo (Especialista, Jefe del Servicio, Gerencia o Analista Junior de Calidad); Gerencia además decide el sobrecosto.
 */

@Component({
  selector: 'app-aprobaciones-solicitud',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent, ItemsSolicitudComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesSolicitudComponent extends AprobacionesBase {
  readonly titulo = 'Aprobar solicitud';
  readonly breadcrumb = 'Suministros / Solicitudes';
}

@Component({
  selector: 'app-aprobaciones-req-apr',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent, ItemsSolicitudComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesAprobacionReqComponent extends AprobacionesBase {
  readonly titulo = 'Aprobación';
  readonly breadcrumb = 'Requisiciones / Proceso';
}
