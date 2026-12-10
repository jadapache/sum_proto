import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RequerimientoService } from '../../services/requerimiento.service';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { RecepcionTabComponent } from './recepcion/recepcion-tab.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';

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
  styleUrl: '../../shared/estilos/pantalla.css'
})
export class DespachoRecepcionComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);

  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => { this.reqs.recargar(); this.traza.recargar(); });
  }
}
