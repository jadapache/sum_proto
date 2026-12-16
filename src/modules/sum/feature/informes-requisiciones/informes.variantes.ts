import { ChangeDetectionStrategy, Component } from '@angular/core';
import { InformesRequisicionesComponent } from './informes-requisiciones.component';

/** Variantes delgadas por opción de menú (A23): cada una fija el tipo de informe. */

@Component({
  selector: 'app-informe-consolidado-producto',
  standalone: true,
  imports: [InformesRequisicionesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<app-informes-requisiciones tipo="consolidado-producto" />'
})
export class InformeConsolidadoProductoComponent {}

@Component({
  selector: 'app-informe-consolidado-ubicacion',
  standalone: true,
  imports: [InformesRequisicionesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<app-informes-requisiciones tipo="consolidado-ubicacion" />'
})
export class InformeConsolidadoUbicacionComponent {}

@Component({
  selector: 'app-informe-requisiciones-listado',
  standalone: true,
  imports: [InformesRequisicionesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<app-informes-requisiciones tipo="listado" />'
})
export class InformeRequisicionesListadoComponent {}

@Component({
  selector: 'app-informe-requisiciones-ampliado',
  standalone: true,
  imports: [InformesRequisicionesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<app-informes-requisiciones tipo="ampliado" />'
})
export class InformeRequisicionesAmpliadoComponent {}
