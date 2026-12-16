import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RequerimientoService } from '../../data-access/services/requerimiento.service';
import { TrazabilidadService } from '../../data-access/services/trazabilidad.service';
import { ExpedienteDrawerComponent } from '../compartido/expediente/expediente-drawer.component';
import { injectAccionActualizar } from '../../../../app/core/atajos/inject-actualizar';
import { RecepcionTabComponent } from './recepcion/recepcion-tab.component';
import { PageHeaderComponent } from '@sahi/ui';

/**
 * Recepción de Compra (mnu_sum_proc_inve_tran, WI-041). Con D-011 ya no hay Despacho: las existencias se confirman
 * en En Revisión; esta pantalla queda con la Recepción de la mercancía de la OC (solo Bodega).
 */
@Component({
  selector: 'app-despacho-recepcion',
  standalone: true,
  imports: [PageHeaderComponent, ExpedienteDrawerComponent, RecepcionTabComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './despacho-recepcion.component.html',
  styleUrl: '../../../../libs/ui-styles/pantalla.css'
})
export class DespachoRecepcionComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);

  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => { this.reqs.recargar(); this.traza.recargar(); });
  }
}
