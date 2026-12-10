import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { valorDe } from '../../../../shared/utils/dom';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';

export interface FilaFirma { id: string; numero: string; prioridad: string; servicio: string; fecha: string }

export interface ConfirmacionFirma { contrasena: string; observacion: string }

/**
 * Modal «Firmar aprobación» / «Rechazar» (WI-034, tableros Firma y Aprobar): lista los requerimientos, muestra al firmante
 * (solo lectura) y pide la contraseña; el rechazo exige además una observación. La contraseña no se verifica en el prototipo.
 */
@Component({
  selector: 'app-firma-modal',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="firma-modal" [titulo]="titulo()" [ancho]="640" [cerrable]="false">
      <div class="ui-tabla-caja">
        <table class="ui-tabla" data-testid="firma-filas">
          <thead><tr><th>Id<br>Req.</th><th>Prioridad</th><th>Servicio</th><th>Fecha<br>Solicitud</th></tr></thead>
          <tbody>
            @for (f of filas(); track f.id) {
              <tr><td>{{ f.numero }}</td><td>{{ f.prioridad }}</td><td>{{ f.servicio }}</td><td>{{ f.fecha }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      <label class="ui-campo">Firmante
        <input type="text" readonly data-testid="firma-firmante" [value]="firmante()" />
      </label>
      @if (rechazo()) {
        <label class="ui-campo"><span>Observación <span class="req" aria-hidden="true">*</span></span>
          <textarea rows="3" maxlength="500" data-testid="firma-observacion" [class.ui-mal]="intento() && !observacion().trim()"
            (input)="observacion.set(valor($event))"></textarea>
          @if (intento() && !observacion().trim()) { <span class="ui-error" data-testid="firma-error-observacion">La observación es obligatoria para rechazar.</span> }
        </label>
      }
      <label class="ui-campo"><span>Contraseña <span class="req" aria-hidden="true">*</span></span>
        <span class="fm-clave">
          <input [type]="verClave() ? 'text' : 'password'" autocomplete="off" data-testid="firma-contrasena" [class.ui-mal]="intento() && !contrasena()"
            (input)="contrasena.set(valor($event))" (keydown.enter)="firmar()" />
          <button type="button" class="fm-ojo" data-testid="firma-ver-contrasena" [attr.aria-pressed]="verClave()"
            [attr.aria-label]="verClave() ? 'Ocultar contraseña' : 'Mostrar contraseña'" [title]="verClave() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
            (click)="verClave.set(!verClave())">
            @if (verClave()) {
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>
            } @else {
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            }
          </button>
        </span>
        @if (intento() && !contrasena()) { <span class="ui-error" data-testid="firma-error-contrasena">Ingresa la contraseña para firmar.</span> }
      </label>
      @if (error()) { <p class="ui-error" data-testid="firma-error">{{ error() }}</p> }
      <ng-container modal-pie>
        <button type="button" class="ui-btn" data-testid="firma-cancelar" (click)="cancelar.emit()">Cancelar</button>
        <button type="button" class="ui-btn ui-btn--pri" [class.ui-btn--peligro]="rechazo()" data-testid="firma-confirmar" (click)="firmar()">{{ rechazo() ? 'Firmar y rechazar' : 'Firmar y aprobar' }}</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .fm-clave { position: relative; display: flex; }
    .fm-clave input { flex: 1; padding-right: 40px; }
    .fm-ojo { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); border: 0; background: transparent; color: #6b7480; cursor: pointer; display: flex; padding: 4px; border-radius: 8px; }
    .fm-ojo:hover { color: #226cb6; }
  `
})
export class FirmaModalComponent {
  readonly filas = input.required<FilaFirma[]>();
  readonly firmante = input.required<string>();
  readonly rechazo = input(false);
  readonly error = input('');
  readonly titulo = computed(() => (this.rechazo() ? 'Rechazar requerimientos' : 'Firmar aprobación'));
  readonly confirmar = output<ConfirmacionFirma>();
  readonly cancelar = output<void>();

  readonly contrasena = signal('');
  readonly observacion = signal('');
  readonly intento = signal(false);
  readonly verClave = signal(false);
  protected readonly valor = valorDe;

  firmar(): void {
    this.intento.set(true);
    if (!this.contrasena() || (this.rechazo() && !this.observacion().trim())) return;
    this.confirmar.emit({ contrasena: this.contrasena(), observacion: this.observacion().trim() });
  }
}
