import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ExpedienteDrawerComponent } from '../../../shared/expediente/expediente-drawer.component';
import { ComparativoTabComponent } from './comparativo-tab.component';

/** Tabulaciones (mnu_req_proc_tab): abre directamente la pestaña Comparativo (UI-L19). */
@Component({
  selector: 'app-comparativo-pantalla',
  standalone: true,
  imports: [ComparativoTabComponent, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Tabulaciones</h2>
          <div class="breadcrumbs">Requisiciones / Proceso / <span class="active-crumb">Tabulaciones</span></div>
        </div>
      </div>
      <div class="content-body"><app-comparativo-tab /></div>
    </div>
    <app-expediente-drawer />
  `,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css']
})
export class ComparativoPantallaComponent {}
