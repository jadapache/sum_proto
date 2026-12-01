import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DetalleOcDuplicada } from '../../../models/orden-compra.model';

/** Modal de duplicidad (RULE-019, `OC_DUPLICADA`): OC previa, proveedor y cantidades pendientes. */
@Component({
  selector: 'app-orden-duplicada-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../shared/estilos/pantalla.css'],
  template: `
    <div class="modal-backdrop" data-testid="modal-duplicada">
      <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="titulo-dup">
        <h3 id="titulo-dup">Orden de compra duplicada</h3>
        <p>Ya existe una orden de compra abierta para este insumo en la sede {{ detalle().sedeId }}. No se puede emitir otra mientras esté abierta.</p>
        <dl>
          <dt>OC previa</dt><dd data-testid="dup-oc">{{ detalle().ocNumero }}</dd>
          <dt>Proveedor</dt><dd data-testid="dup-proveedor">{{ detalle().proveedor }}</dd>
          <dt>Cantidad ordenada</dt><dd>{{ detalle().cantidadOrdenada }}</dd>
          <dt>Cantidad pendiente</dt><dd data-testid="dup-pendiente">{{ detalle().cantidadPendiente }}</dd>
        </dl>
        <div class="acciones"><button type="button" class="pri" data-testid="dup-cerrar" (click)="cerrar.emit()">Entendido</button></div>
      </div>
    </div>
  `
})
export class OrdenDuplicadaModalComponent {
  readonly detalle = input.required<DetalleOcDuplicada>();
  readonly cerrar = output<void>();
}
