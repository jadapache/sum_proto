import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { CrearSolicitudComponent } from '../crear-solicitud/crear-solicitud.component';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { ConsultarRequerimientosComponent } from './consultar-requerimientos.component';

/**
 * Pantalla «Requerimientos» (WI-032): pestañas «Requerimiento» (crear/editar) y «Consultar» (por defecto).
 * La pestaña Requerimiento aloja por ahora el formulario actual; WI-033 lo rediseña dentro de la misma pestaña.
 */
@Component({
  selector: 'app-requerimientos',
  standalone: true,
  imports: [ConsultarRequerimientosComponent, CrearSolicitudComponent, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './requerimientos.component.css',
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Requerimientos</h2>
          <div class="breadcrumbs">Suministros / Insumos / <span class="active-crumb">Requerimientos</span></div>
        </div>
        <button type="button" class="btn-sec btn-actualizar" data-testid="btn-actualizar" (click)="actualizar()">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
          Actualizar
        </button>
      </div>

      <div class="rq-tabs" role="tablist">
          <button type="button" role="tab" class="rq-tab" data-testid="tab-requerimiento" [class.rq-tab--on]="pestana() === 'REQUERIMIENTO'"
            [attr.aria-selected]="pestana() === 'REQUERIMIENTO'" (click)="elegir('REQUERIMIENTO')">Requerimiento</button>
          <button type="button" role="tab" class="rq-tab" data-testid="tab-consultar" [class.rq-tab--on]="pestana() === 'CONSULTAR'"
            [attr.aria-selected]="pestana() === 'CONSULTAR'" (click)="elegir('CONSULTAR')">Consultar</button>
      </div>

      <div class="content-body">
        @if (pestana() === 'CONSULTAR') {
          <app-consultar-requerimientos />
        } @else {
          <app-crear-solicitud [incrustado]="true" />
        }
      </div>
    </div>
    <app-expediente-drawer />
  `,
  styles: `
    .rq-tabs { display: flex; gap: 8px; margin: 0; padding: 0 24px; background: #fff; border-bottom: 2px solid #e2e8f0; }
    .rq-tab { background: transparent; border: none; border-bottom: 3px solid transparent; margin-bottom: -2px; padding: 10px 18px; font: inherit; font-size: 13px; font-weight: 600; color: #64748b; cursor: pointer; transition: color .15s ease, border-color .15s ease; }
    .rq-tab:hover { color: #0284c7; }
    .rq-tab--on { color: #0284c7; border-bottom-color: #0284c7; }
  `
})
export class RequerimientosComponent {
  private readonly ctx = inject(RequerimientoContextService);
  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);

  readonly pestana = this.ctx.pestanaRequerimientos;

  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  elegir(p: 'REQUERIMIENTO' | 'CONSULTAR'): void {
    this.pestana.set(p);
  }

  /** Botón «Actualizar» (reemplaza F5): relee lo guardado y recalcula los tiempos. */
  actualizar(): void {
    this.reqs.recargar();
    this.traza.recargar();
    this.ctx.reloj.set(Date.now());
  }
}
