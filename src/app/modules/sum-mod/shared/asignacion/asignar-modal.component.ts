import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

export interface FilaAsignacion { id: string; numero: string; prioridad: string; servicio: string; fecha: string; estado: string; insumos: number }
export interface AuxiliarOpcion { usuario: string; nombre: string; enGestion: number }
export interface ConfirmacionAsignacion { auxiliarId: string; fecha: string }

/** Modal «Asignar requerimientos» (WI-037, tablero Asignación): el Jefe de Compras elige el Auxiliar de Compras y la fecha. */
@Component({
  selector: 'app-asignar-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="am-fondo" data-testid="asignar-modal" role="dialog" aria-modal="true" aria-label="Asignar requerimientos">
      <div class="am-modal">
        <h3>Asignar requerimientos</h3>
        <table class="am-tabla" data-testid="asignar-filas">
          <thead><tr><th>Id<br>Req.</th><th>Prioridad</th><th>Servicio</th><th>Fecha<br>Solicitud</th><th>Estado</th><th>Insumos</th></tr></thead>
          <tbody>
            @for (f of filas(); track f.id) {
              <tr><td>{{ f.numero }}</td><td>{{ f.prioridad }}</td><td>{{ f.servicio }}</td><td>{{ f.fecha }}</td><td>{{ f.estado }}</td><td>{{ f.insumos }}</td></tr>
            }
          </tbody>
        </table>
        <fieldset class="am-aux" [class.am-mal]="intento() && !elegido()">
          <legend>Auxiliar de Compras</legend>
          @for (a of auxiliares(); track a.usuario) {
            <label class="am-opcion" [class.am-on]="elegido() === a.usuario">
              <input type="radio" name="auxiliar" data-testid="asignar-auxiliar" [value]="a.usuario" [checked]="elegido() === a.usuario" (change)="elegido.set(a.usuario)" />
              <span>{{ a.nombre }}</span><span class="am-gestion">{{ a.enGestion }} en gestión</span>
            </label>
          } @empty { <p class="am-error">No hay auxiliares de compras disponibles.</p> }
          @if (intento() && !elegido()) { <p class="am-error" data-testid="asignar-error">Elige un Auxiliar de Compras.</p> }
        </fieldset>
        <label class="am-campo">Fecha de asignación
          <input type="date" data-testid="asignar-fecha" [value]="fecha()" (input)="fecha.set($any($event.target).value)" />
        </label>
        <div class="am-pie">
          <span data-testid="asignar-total">{{ filas().length }} {{ filas().length === 1 ? 'requerimiento' : 'requerimientos' }}</span>
          <button type="button" class="am-btn" data-testid="asignar-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="am-btn am-pri" data-testid="asignar-confirmar" (click)="asignar()">Asignar</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .am-fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); display: flex; align-items: center; justify-content: center; z-index: 60; }
    .am-modal { background: #fff; border-radius: 16px; padding: 20px 24px; width: min(720px, 94vw); max-height: 86vh; overflow: auto; color: #24354e; font-size: 13px; }
    .am-modal h3 { margin: 0 0 12px; font-size: 16px; }
    .am-tabla { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 12px; }
    .am-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; } .am-tabla td { padding: 6px 8px; border-bottom: 1px solid #eceef0; }
    .am-aux { border: 1px solid #dee1e4; border-radius: 12px; margin: 0 0 10px; padding: 8px 12px; } .am-aux legend { font-size: 12px; font-weight: 500; padding: 0 4px; }
    .am-mal { border-color: #dc2626; background: #fef2f2; }
    .am-opcion { display: flex; align-items: center; gap: 8px; padding: 6px 4px; cursor: pointer; border-radius: 8px; } .am-on { background: #eff6ff; }
    .am-gestion { margin-left: auto; color: #6b7480; }
    .am-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 500; } .am-campo input { padding: 8px 12px; border: 1px solid #dee1e4; border-radius: 12px; font: inherit; }
    .am-error { color: #b91c1c; font-size: 12px; margin: 4px 0 0; }
    .am-pie { display: flex; align-items: center; gap: 10px; margin-top: 14px; } .am-pie span { margin-right: auto; color: #6b7480; }
    .am-btn { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-weight: 500; cursor: pointer; }
    .am-pri { background: #226cb6; border-color: #226cb6; color: #fff; }
  `
})
export class AsignarModalComponent {
  readonly filas = input.required<FilaAsignacion[]>();
  readonly auxiliares = input.required<AuxiliarOpcion[]>();
  readonly error = input('');
  readonly confirmar = output<ConfirmacionAsignacion>();
  readonly cancelar = output<void>();

  readonly elegido = signal('');
  readonly intento = signal(false);
  readonly fecha = signal(new Date().toISOString().slice(0, 10));
  readonly hayFecha = computed(() => !!this.fecha());

  asignar(): void {
    this.intento.set(true);
    if (!this.elegido() || !this.hayFecha()) return;
    this.confirmar.emit({ auxiliarId: this.elegido(), fecha: this.fecha() });
  }
}
