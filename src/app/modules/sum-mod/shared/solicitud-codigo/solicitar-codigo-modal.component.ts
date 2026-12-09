import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { SOPORTES_CODIGO, SOPORTES_VACIOS, SoporteCodigo, SoportesSolicitud } from '../../models/solicitud-codigo.model';

/**
 * Modal «Solicitar código» del Auxiliar de Compras (WI-039, Anexo C paso 15): adjunta los soportes técnicos y sanitarios
 * y envía (o reenvía, si fue devuelta) la solicitud a Tablas Básicas. Muestra la observación de la devolución.
 */
@Component({
  selector: 'app-solicitar-codigo-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sm-fondo" role="dialog" aria-modal="true" aria-label="Solicitar código" data-testid="solicitar-codigo-modal">
      <div class="sm-modal">
        <h3>Solicitar código@if (insumo()) { · {{ insumo() }} }</h3>
        @if (observacion()) { <p class="sm-obs" data-testid="sm-observacion"><b>Observación:</b> {{ observacion() }}</p> }
        @for (sp of tipos; track sp.id) {
          <label class="sm-fila" data-testid="sm-soporte">
            <b>{{ sp.nombre }}</b>
            <span [class.sm-falta]="!soportes()[sp.id]">{{ soportes()[sp.id] || 'Falta el soporte' }}</span>
            <input type="file" [attr.data-testid]="'sm-archivo-' + sp.id" (change)="adjuntar(sp.id, $event)" />
          </label>
        }
        @if (error()) { <p class="sm-falta" data-testid="sm-error">{{ error() }}</p> }
        <div class="sm-acciones">
          <button type="button" class="sm-btn" data-testid="sm-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="sm-btn sm-pri" data-testid="sm-confirmar" (click)="confirmar.emit(soportes())">Solicitar código</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .sm-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .sm-modal { background: #fff; border-radius: 20px; padding: 20px 24px; width: min(640px, 94vw); font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; display: flex; flex-direction: column; gap: 10px; }
    .sm-modal h3 { margin: 0; font-size: 16px; }
    .sm-obs { margin: 0; font-size: 13px; }
    .sm-fila { display: grid; grid-template-columns: 230px 1fr auto; gap: 10px; align-items: center; font-size: 13px; padding: 8px 0; border-bottom: 1px solid #dee1e4; }
    .sm-fila b { font-weight: 600; }
    .sm-fila input { font-size: 12px; max-width: 200px; }
    .sm-falta { color: #b91c1c; margin: 0; font-size: 13px; }
    .sm-acciones { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .sm-btn { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .sm-pri { background: #226cb6; border-color: #226cb6; color: #fff; }
  `
})
export class SolicitarCodigoModalComponent {
  readonly iniciales = input<SoportesSolicitud>(SOPORTES_VACIOS);
  readonly observacion = input('');
  /** Insumo al que corresponde la solicitud cuando el requerimiento trae varios sin código (WI-024). */
  readonly insumo = input('');
  readonly error = input('');
  readonly confirmar = output<SoportesSolicitud>();
  readonly cancelar = output<void>();

  readonly tipos = SOPORTES_CODIGO;
  readonly soportes = linkedSignal<SoportesSolicitud>(() => ({ ...this.iniciales() }));

  /** El prototipo guarda solo el nombre del archivo adjunto. */
  adjuntar(id: SoporteCodigo, e: Event): void {
    const nombre = (e.target as HTMLInputElement).files?.[0]?.name ?? null;
    if (nombre) this.soportes.update((s) => ({ ...s, [id]: nombre }));
  }
}
