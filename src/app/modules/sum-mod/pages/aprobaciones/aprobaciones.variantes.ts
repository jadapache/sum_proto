import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AprobacionesBase } from '../../shared/aprobaciones/aprobaciones-base';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { FiltrosListaComponent } from '../../shared/lista/filtros-lista.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';

/**
 * Variantes de UI-L-05 por opción de menú (A23): nivel 1 = Visto bueno CDA, nivel 2 = Gerencia
 * (+ pestaña Sobrecosto), niveles adicionales de Requisiciones (inactivos por defecto, RULE-029).
 */

@Component({
  selector: 'app-aprobaciones-nivel1',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesNivel1Component extends AprobacionesBase {
  readonly nivel = 1;
  readonly titulo = 'Visto bueno';
  readonly breadcrumb = 'Suministros / Solicitudes';
}

@Component({
  selector: 'app-aprobaciones-nivel2',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesNivel2Component extends AprobacionesBase {
  readonly nivel = 2;
  readonly titulo = 'Aprobar solicitud';
  readonly breadcrumb = 'Suministros / Solicitudes';
}

@Component({
  selector: 'app-aprobaciones-req-vob',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesVistoBuenoReqComponent extends AprobacionesBase {
  readonly nivel = 1;
  readonly titulo = 'Visto Bueno';
  readonly breadcrumb = 'Requisiciones / Proceso';
}

@Component({
  selector: 'app-aprobaciones-req-apr',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesAprobacionReqComponent extends AprobacionesBase {
  readonly nivel = 2;
  readonly titulo = 'Aprobación';
  readonly breadcrumb = 'Requisiciones / Proceso';
}

@Component({
  selector: 'app-aprobaciones-req-pap',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesPreAprobacionComponent extends AprobacionesBase {
  readonly nivel = 3;
  readonly titulo = 'PreAprobación';
  readonly breadcrumb = 'Requisiciones / Proceso';
}

@Component({
  selector: 'app-aprobaciones-req-vod',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesVbDireccionComponent extends AprobacionesBase {
  readonly nivel = 4;
  readonly titulo = 'V.B Dirección/Gerencia';
  readonly breadcrumb = 'Requisiciones / Proceso';
}

@Component({
  selector: 'app-aprobaciones-req-apd',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesPresidenciaComponent extends AprobacionesBase {
  readonly nivel = 5;
  readonly titulo = 'Aprobación Presidencia';
  readonly breadcrumb = 'Requisiciones / Proceso';
}

@Component({
  selector: 'app-aprobaciones-req-vibo',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/aprobaciones/aprobaciones.component.html',
  styleUrl: '../../shared/aprobaciones/aprobaciones.component.css'
})
export class AprobacionesVbCostosComponent extends AprobacionesBase {
  readonly nivel = 6;
  readonly titulo = 'Visto Bueno Costos y Presupuesto';
  readonly breadcrumb = 'Requisiciones / Proceso';
}
