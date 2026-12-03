import { ChangeDetectionStrategy, Component, WritableSignal } from '@angular/core';
import { FiltrosBandeja } from '../../domain/bandeja';
import { BandejaBase } from '../../shared/bandeja/bandeja-base';
import { CampoFechaComponent } from '../../../../shared/components/filtros/campo-fecha.component';
import { MultiselectDropdownComponent } from '../../../../shared/components/filtros/multiselect-dropdown.component';
import { PanelFiltrosComponent } from '../../../../shared/components/filtros/panel-filtros.component';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';

/** UI-L-01 Consulta de solicitudes (mnu_sum_proc_soli_cons_soli). Todas las visibles para el rol (RULE-025). */
import { EstadoFlujoPipe } from '../../shared/estado-flujo.pipe';

@Component({
  selector: 'app-consulta-solicitudes',
  standalone: true,
  imports: [MultiselectDropdownComponent, ExpedienteDrawerComponent, PanelFiltrosComponent, TarjetaResultadosComponent, CampoFechaComponent, EstadoFlujoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/bandeja/bandeja.component.html',
  styleUrl: '../../shared/bandeja/bandeja.component.css'
})
export class ConsultaSolicitudesComponent extends BandejaBase {
  readonly titulo = 'Consulta de solicitudes';
  readonly breadcrumb = 'Suministros / Solicitudes';
  protected filtrosSignal(): WritableSignal<FiltrosBandeja> {
    return this.ctx.filtrosConsulta;
  }
}
