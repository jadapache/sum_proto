import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { DetalleOcDuplicada } from '../../../models/orden-compra.model';

/**
 * Duplicidad bloqueante (RULE-019, `OC_DUPLICADA`; tablero OrdenCompra): otra OC abierta del mismo producto impide
 * crear la nueva. Un único botón, «Ver orden existente», lleva a esa OC; no hay forma de continuar ni de omitirlo.
 */
@Component({
  selector: 'app-orden-duplicada-modal',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="modal-duplicada" titulo="Ya existe una orden de compra abierta" [ancho]="760" [cerrable]="false">
          <div class="od-texto" data-testid="dup-texto">Hay otra orden abierta para <b>{{ producto() }}</b>. No se puede crear una orden duplicada.</div>
          <div class="ui-tabla-caja">
            <table class="ui-tabla">
              <thead><tr><th>OC previa</th><th>Proveedor</th><th>Fecha</th><th class="ui-der">Pedida</th><th class="ui-der">Saldo</th></tr></thead>
              <tbody>
                <tr>
                  <td><b data-testid="dup-oc">{{ detalle().ocNumero }}</b></td>
                  <td data-testid="dup-proveedor">{{ detalle().proveedor }}</td>
                  <td data-testid="dup-fecha">{{ detalle().fecha }}</td>
                  <td class="ui-der">{{ detalle().pedida }}</td>
                  <td class="ui-der"><b data-testid="dup-saldo">{{ detalle().saldo }}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
        <ng-container modal-pie>
          <button type="button" class="ui-btn" data-testid="dup-continuar" (click)="continuar.emit()">Entiendo la alerta, continuar</button>
          <button type="button" class="ui-btn ui-btn--pri" data-testid="dup-ver" (click)="ver.emit(detalle().ocId)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>
            </svg>
            Ver orden existente
          </button>
        </ng-container>
    </app-modal>
  `,
  styles: `
    .od-texto { font-size: 13.5px; line-height: 1.5; color: #24354e; }
  `
})
export class OrdenDuplicadaModalComponent {
  readonly detalle = input.required<DetalleOcDuplicada>();
  readonly producto = input.required<string>();
  /** Id de la OC existente a la que navegar. */
  readonly ver = output<string>();
  /** El usuario entendió la alerta y emite la OC de todos modos (queda en la bitácora). */
  readonly continuar = output<void>();
}
