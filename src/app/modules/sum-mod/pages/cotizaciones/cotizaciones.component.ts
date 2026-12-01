import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { Type } from '@angular/core';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { ComparativoTabComponent } from './comparativo/comparativo-tab.component';
import { OfertasTabComponent } from './ofertas/ofertas-tab.component';
import { RfqTabComponent } from './rfq/rfq-tab.component';
import { ValidacionTecnicaTabComponent } from './validacion-tecnica/validacion-tecnica-tab.component';

interface PestanaCotizacion { id: string; titulo: string; componente: Type<unknown> }

/**
 * Pestañas de Cotizaciones. WI-003 (validación técnica) y WI-004 (comparativo) agregan la suya
 * a este arreglo, sin tocar el resto del contenedor.
 */
export const PESTANAS_COTIZACION: PestanaCotizacion[] = [
  { id: 'rfq', titulo: 'RFQ', componente: RfqTabComponent },
  { id: 'ofertas', titulo: 'Ofertas', componente: OfertasTabComponent },
  { id: 'validacion-tecnica', titulo: 'Validación técnica', componente: ValidacionTecnicaTabComponent },
  { id: 'comparativo', titulo: 'Comparativo', componente: ComparativoTabComponent }
];

/** FEATURE-006/007 Cotizaciones (mnu_sum_proc_comp_coti): RFQ y registro de ofertas. */
@Component({
  selector: 'app-cotizaciones',
  standalone: true,
  imports: [NgComponentOutlet, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Cotizaciones</h2>
          <div class="breadcrumbs">Suministros / Proceso de compra / <span class="active-crumb">Cotizaciones</span></div>
        </div>
      </div>
      <div class="content-body">
        <div class="tabs">
          @for (p of pestanas; track p.id) {
            <button type="button" [attr.data-testid]="'tab-' + p.id" [class.on]="activa().id === p.id" (click)="activa.set(p)">{{ p.titulo }}</button>
          }
        </div>
        <ng-container *ngComponentOutlet="activa().componente" />
      </div>
    </div>
    <app-expediente-drawer />
  `,
  styleUrls: ['../../shared/estilos/pantalla.css', './cotizaciones.css']
})
export class CotizacionesComponent {
  readonly pestanas = PESTANAS_COTIZACION;
  readonly activa = signal<PestanaCotizacion>(PESTANAS_COTIZACION[0]);
}
