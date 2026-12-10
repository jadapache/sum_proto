import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { ConsultarOrdenesComponent } from './consultar-ordenes.component';
import { OrdenCompraComponent } from './orden-compra.component';

/**
 * Pantalla «Orden de compra»: pestañas «Crear Orden» y «Consultar Orden» (por defecto), como Requerimientos. Crear Orden aloja
 * la OC asistida (con o sin solicitud); al emitir, pasa a Consultar Orden con la OC creada filtrada. «Generar OC» desde un
 * requerimiento abre Crear Orden; «Ver orden existente» y «Ver orden» abren el detalle dentro de Consultar Orden.
 */
@Component({
  selector: 'app-ordenes-compra',
  standalone: true,
  imports: [ConsultarOrdenesComponent, OrdenCompraComponent, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css'],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Orden de compra</h2>
          <div class="breadcrumbs">Suministros / Procesos / Compras / <span class="active-crumb">Orden de compra</span></div>
        </div>
        @if (ctx.ocConsultaId()) {
          <button type="button" class="btn-sec" data-testid="btn-volver-listado" (click)="volverAlListado()">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Volver al listado
          </button>
        }
      </div>

      <div class="oc-tabs" role="tablist">
        <button type="button" role="tab" class="oc-tab" data-testid="tab-crear-orden" [class.oc-tab--on]="pestana() === 'CREAR'"
          [attr.aria-selected]="pestana() === 'CREAR'" (click)="elegir('CREAR')">Crear Orden</button>
        <button type="button" role="tab" class="oc-tab" data-testid="tab-consultar-orden" [class.oc-tab--on]="pestana() === 'CONSULTAR'"
          [attr.aria-selected]="pestana() === 'CONSULTAR'" (click)="elegir('CONSULTAR')">Consultar Orden</button>
      </div>

      <div class="content-body">
        @if (pestana() === 'CONSULTAR') {
          <!-- Como en la app real: el card de filtros sigue visible y el detalle de la OC se abre debajo. -->
          <app-consultar-ordenes [ocultarGrilla]="!!ctx.ocConsultaId()" />
          @if (ctx.ocConsultaId()) { <app-orden-compra [incrustado]="true" /> }
        } @else {
          <app-orden-compra [incrustado]="true" />
        }
      </div>
    </div>
    <app-expediente-drawer />
  `,
  styles: `
    .btn-sec { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
    .oc-tabs { display: flex; gap: 8px; margin: 0; padding: 0 24px; background: #fff; border-bottom: 2px solid #e2e8f0; }
    .oc-tab { background: transparent; border: none; border-bottom: 3px solid transparent; margin-bottom: -2px; padding: 10px 18px; font: inherit; font-size: 13px; font-weight: 600; color: #64748b; cursor: pointer; transition: color .15s ease, border-color .15s ease; }
    .oc-tab:hover { color: #0284c7; }
    .oc-tab--on { color: #0284c7; border-bottom-color: #0284c7; }
  `
})
export class OrdenesCompraComponent {
  readonly ctx = inject(RequerimientoContextService);
  readonly pestana = this.ctx.pestanaOrdenes;

  constructor() {
    // «Generar OC» desde un requerimiento abre Crear Orden; ver una OC emitida abre su detalle en Consultar Orden.
    effect(() => { if (this.ctx.ocRequerimientoId()) untracked(() => this.pestana.set('CREAR')); });
    effect(() => { if (this.ctx.ocConsultaId()) untracked(() => this.pestana.set('CONSULTAR')); });
  }

  /** Del detalle de una OC a la lista, que conserva sus filtros. */
  volverAlListado(): void { this.ctx.ocConsultaId.set(null); }

  elegir(p: 'CREAR' | 'CONSULTAR'): void {
    // Al entrar a «Crear Orden» desde la otra pestaña el formulario arranca limpio: con «Sin solicitud» disponible.
    if (p === 'CREAR' && this.pestana() !== 'CREAR') this.ctx.ocRequerimientoId.set(null);
    this.ctx.ocConsultaId.set(null);
    this.ctx.mensajeOrdenes.set('');
    this.pestana.set(p);
  }
}
