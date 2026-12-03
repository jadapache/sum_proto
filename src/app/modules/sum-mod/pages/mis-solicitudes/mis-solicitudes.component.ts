import { ChangeDetectionStrategy, Component, WritableSignal } from '@angular/core';
import { FiltrosBandeja } from '../../domain/bandeja';
import { BandejaBase } from '../../shared/bandeja/bandeja-base';
import { CampoFechaComponent } from '../../../../shared/components/filtros/campo-fecha.component';
import { MultiselectDropdownComponent } from '../../../../shared/components/filtros/multiselect-dropdown.component';
import { PanelFiltrosComponent } from '../../../../shared/components/filtros/panel-filtros.component';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';

/** Mis Solicitudes (mnu_req_inic_msl): requerimientos del usuario como solicitante o firmante (A23). */
import { EstadoFlujoPipe } from '../../shared/estado-flujo.pipe';

@Component({
  selector: 'app-mis-solicitudes',
  standalone: true,
  imports: [MultiselectDropdownComponent, ExpedienteDrawerComponent, PanelFiltrosComponent, TarjetaResultadosComponent, CampoFechaComponent, EstadoFlujoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: '../../shared/bandeja/bandeja.component.html',
  styleUrl: '../../shared/bandeja/bandeja.component.css'
})
export class MisSolicitudesComponent extends BandejaBase {
  readonly titulo = 'Mis Solicitudes';
  readonly breadcrumb = 'Requisiciones / Inicio';
  protected override readonly soloMias = true;
  protected filtrosSignal(): WritableSignal<FiltrosBandeja> {
    return this.ctx.filtrosMis;
  }
}
