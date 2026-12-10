import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DetalleOcDuplicada } from '../../../models/orden-compra.model';

/**
 * Duplicidad bloqueante (RULE-019, `OC_DUPLICADA`; tablero OrdenCompra): otra OC abierta del mismo producto impide
 * crear la nueva. Un único botón, «Ver orden existente», lleva a esa OC; no hay forma de continuar ni de omitirlo.
 */
@Component({
  selector: 'app-orden-duplicada-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="od-fondo" data-testid="modal-duplicada">
      <div class="od-modal" role="alertdialog" aria-modal="true" aria-labelledby="titulo-dup">
        <div class="od-cab">
          <h3 id="titulo-dup">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#b7791f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path><path d="M12 9v4M12 17h.01"></path>
            </svg>
            Ya existe una orden de compra abierta
          </h3>
        </div>
        <div class="od-cuerpo">
          <div class="od-texto" data-testid="dup-texto">Hay otra orden abierta para <b>{{ producto() }}</b>. No se puede crear una orden duplicada.</div>
          <div class="od-tabla">
            <table>
              <thead><tr><th>OC previa</th><th>Proveedor</th><th>Fecha</th><th class="n">Pedida</th><th class="n">Saldo</th></tr></thead>
              <tbody>
                <tr>
                  <td><b data-testid="dup-oc">{{ detalle().ocNumero }}</b></td>
                  <td data-testid="dup-proveedor">{{ detalle().proveedor }}</td>
                  <td data-testid="dup-fecha">{{ detalle().fecha }}</td>
                  <td class="n">{{ detalle().pedida }}</td>
                  <td class="n"><b data-testid="dup-saldo">{{ detalle().saldo }}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="od-pie">
          <button type="button" class="od-btn od-sec" data-testid="dup-continuar" (click)="continuar.emit()">Entiendo la alerta, continuar</button>
          <button type="button" class="od-btn" data-testid="dup-ver" (click)="ver.emit(detalle().ocId)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>
            </svg>
            Ver orden existente
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .od-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); z-index: 1500; display: flex; align-items: flex-start; justify-content: center; padding-top: 150px; }
    .od-modal { width: 760px; max-width: calc(100vw - 32px); background: #fff; border-radius: 20px; box-shadow: 0 24px 60px rgba(13, 21, 32, .35); overflow: hidden; }
    .od-cab { display: flex; align-items: center; padding: 20px 26px; background: #fff8e1; border-bottom: 1px solid #f0d98a; }
    .od-cab h3 { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 19px; font-weight: 700; color: #14304f; }
    .od-cuerpo { padding: 20px 26px; display: flex; flex-direction: column; gap: 14px; }
    .od-texto { font-size: 13.5px; line-height: 1.5; color: #24354e; }
    .od-tabla { border: 1px solid #dee1e4; border-radius: 14px; overflow: hidden; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; padding: 10px 12px; font-size: 13px; font-weight: 700; color: #14304f; background: #d7e5f2; border-bottom: 1px solid #dee1e4; white-space: nowrap; }
    td { text-align: left; padding: 10px; font-size: 12.5px; color: #24354e; }
    .n { text-align: right; }
    .od-pie { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 26px; border-top: 1px solid #dee1e4; }
    .od-sec { background: #fff; color: #24354e; border: 1px solid #dee1e4; }
    .od-btn { display: inline-flex; align-items: center; gap: 6px; height: 42px; padding: 0 14px; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; background: #226cb6; color: #fff; border: 1px solid #226cb6; }
  `]
})
export class OrdenDuplicadaModalComponent {
  readonly detalle = input.required<DetalleOcDuplicada>();
  readonly producto = input.required<string>();
  /** Id de la OC existente a la que navegar. */
  readonly ver = output<string>();
  /** El usuario entendió la alerta y emite la OC de todos modos (queda en la bitácora). */
  readonly continuar = output<void>();
}
