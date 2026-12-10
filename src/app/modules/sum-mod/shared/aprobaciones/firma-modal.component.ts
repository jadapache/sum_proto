import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

export interface FilaFirma { id: string; numero: string; prioridad: string; servicio: string; fecha: string }

export interface ConfirmacionFirma { contrasena: string; observacion: string }

/**
 * Modal «Firmar aprobación» / «Rechazar» (WI-034, tableros Firma y Aprobar): lista los requerimientos, muestra al firmante
 * (solo lectura) y pide la contraseña; el rechazo exige además una observación. La contraseña no se verifica en el prototipo.
 */
@Component({
  selector: 'app-firma-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fm-fondo" data-testid="firma-modal" role="dialog" aria-modal="true" [attr.aria-label]="titulo()">
      <div class="fm-modal">
        <h3>{{ titulo() }}</h3>
        <table class="fm-tabla" data-testid="firma-filas">
          <thead><tr><th>Id<br>Req.</th><th>Prioridad</th><th>Servicio</th><th>Fecha<br>Solicitud</th></tr></thead>
          <tbody>
            @for (f of filas(); track f.id) {
              <tr><td>{{ f.numero }}</td><td>{{ f.prioridad }}</td><td>{{ f.servicio }}</td><td>{{ f.fecha }}</td></tr>
            }
          </tbody>
        </table>
        <label class="fm-campo">Firmante
          <input type="text" readonly data-testid="firma-firmante" [value]="firmante()" />
        </label>
        @if (rechazo()) {
          <label class="fm-campo"><span>Observación <span class="req" aria-hidden="true">*</span></span>
            <textarea rows="3" maxlength="500" data-testid="firma-observacion" [class.fm-mal]="intento() && !observacion().trim()"
              (input)="observacion.set($any($event.target).value)"></textarea>
            @if (intento() && !observacion().trim()) { <span class="fm-error" data-testid="firma-error-observacion">La observación es obligatoria para rechazar.</span> }
          </label>
        }
        <label class="fm-campo"><span>Contraseña <span class="req" aria-hidden="true">*</span></span>
          <span class="fm-clave">
            <input [type]="verClave() ? 'text' : 'password'" autocomplete="off" data-testid="firma-contrasena" [class.fm-mal]="intento() && !contrasena()"
              (input)="contrasena.set($any($event.target).value)" (keydown.enter)="firmar()" />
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
          @if (intento() && !contrasena()) { <span class="fm-error" data-testid="firma-error-contrasena">Ingresa la contraseña para firmar.</span> }
        </label>
        @if (error()) { <p class="fm-error" data-testid="firma-error">{{ error() }}</p> }
        <div class="fm-acciones">
          <button type="button" class="fm-btn" data-testid="firma-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="fm-btn fm-pri" [class.fm-peligro]="rechazo()" data-testid="firma-confirmar" (click)="firmar()">{{ rechazo() ? 'Firmar y rechazar' : 'Firmar y aprobar' }}</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .fm-fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .fm-modal { background: #fff; border-radius: 16px; padding: 20px 24px; width: min(640px, 94vw); max-height: 86vh; overflow: auto; font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; }
    .fm-modal h3 { margin: 0 0 12px; font-size: 16px; }
    .fm-tabla { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 12px; }
    .fm-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; }
    .fm-tabla td { padding: 6px 8px; border-bottom: 1px solid #eceef0; }
    .fm-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 500; margin-bottom: 10px; }
    .fm-campo input, .fm-campo textarea { padding: 8px 12px; border: 1px solid #dee1e4; border-radius: 12px; font: inherit; font-size: 13px; }
    .fm-campo input[readonly] { background: #f5f5f5; color: #6b7480; }
    .fm-clave { position: relative; display: flex; }
    .fm-clave input { flex: 1; padding-right: 40px; }
    .fm-ojo { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); border: 0; background: transparent; color: #6b7480; cursor: pointer; display: flex; padding: 4px; border-radius: 8px; }
    .fm-ojo:hover { color: #226cb6; }
    .fm-mal { border-color: #dc2626 !important; background: #fef2f2; }
    .fm-error { color: #b91c1c; font-size: 12px; margin: 0; }
    .fm-acciones { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .fm-btn { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .fm-pri { background: #226cb6; border-color: #226cb6; color: #fff; }
    .fm-peligro { background: #b91c1c; border-color: #b91c1c; }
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

  firmar(): void {
    this.intento.set(true);
    if (!this.contrasena() || (this.rechazo() && !this.observacion().trim())) return;
    this.confirmar.emit({ contrasena: this.contrasena(), observacion: this.observacion().trim() });
  }
}
