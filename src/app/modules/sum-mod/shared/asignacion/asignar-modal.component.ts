import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { OpcionFiltrable, SelectorFiltrableComponent } from '../../../../shared/ui/selector-filtrable/selector-filtrable.component';
import { hoyIso } from '../../../../shared/utils/formato';
import { valorDe } from '../../../../shared/utils/dom';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';

export interface FilaAsignacion { id: string; numero: string; prioridad: string; servicio: string; fecha: string; estado: string; insumos: number }
export interface AuxiliarOpcion { usuario: string; nombre: string; enGestion: number }
export interface ConfirmacionAsignacion { auxiliarId: string; fecha: string }

/** Modal «Asignar requerimientos» (WI-037, tablero Asignación): el Jefe de Compras elige el Auxiliar de Compras y la fecha. */
@Component({
  selector: 'app-asignar-modal',
  standalone: true,
  imports: [ModalComponent, SelectorFiltrableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="asignar-modal" titulo="Asignar requerimientos" [ancho]="880" (cerrar)="cancelar.emit()">
      <div class="ui-tabla-caja am-caja">
        <table class="ui-tabla" data-testid="asignar-filas">
          <thead><tr><th>Id<br>Req.</th><th>Prioridad</th><th>Servicio</th><th>Fecha<br>Solicitud</th><th>Estado</th><th class="ui-der">Insumos</th></tr></thead>
          <tbody>
            @for (f of filas(); track f.id) {
              <tr><td><b>{{ f.numero }}</b></td><td>{{ f.prioridad }}</td><td>{{ f.servicio }}</td><td>{{ f.fecha }}</td>
                <td><span class="am-chip">{{ f.estado }}</span></td><td class="ui-der">{{ f.insumos }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      <div class="am-fila">
            <div class="am-aux">
              <span class="am-etq">Auxiliar de Compras</span>
              <app-selector-filtrable data-testid="asignar-auxiliar" placeholder="Escribe para buscar un auxiliar…" [opciones]="opciones()" [valor]="indiceElegido()"
                [invalido]="intento() && !elegido()" (seleccionar)="elegir($event)" />
              @if (!auxiliares().length) { <p class="ui-error">No hay auxiliares de compras disponibles.</p> }
              @if (intento() && !elegido()) { <p class="ui-error" data-testid="asignar-error">Elige un Auxiliar de Compras.</p> }
            </div>
            <label class="ui-campo am-campo">Fecha de asignación
              <input type="text" inputmode="numeric" placeholder="AAAA-MM-DD" maxlength="10" data-testid="asignar-fecha" [class.ui-mal]="intento() && !hayFecha()"
                [value]="fecha()" (input)="fecha.set(valor($event))" />
              @if (intento() && !hayFecha()) { <span class="ui-error" data-testid="asignar-fecha-error">Ingresa la fecha como AAAA-MM-DD.</span> }
            </label>
      </div>
      <ng-container modal-pie>
        <span class="am-total" data-testid="asignar-total">{{ filas().length }} {{ filas().length === 1 ? 'requerimiento' : 'requerimientos' }}</span>
        <button type="button" class="ui-btn" data-testid="asignar-cancelar" (click)="cancelar.emit()">Cancelar</button>
        <button type="button" class="ui-btn ui-btn--pri" data-testid="asignar-confirmar" (click)="asignar()">Asignar</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .am-caja { max-height: 220px; }
    .am-caja b { color: #14304f; }
    .am-chip { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; background: #e6e0f8; color: #4c3a99; white-space: nowrap; }
    .am-fila { display: flex; gap: 14px; align-items: flex-start; }
    .am-aux { flex: 1; border: 0; margin: 0; padding: 0; min-width: 0; }
    .am-etq { display: block; font-size: 12px; font-weight: 500; margin-bottom: 4px; }
    .am-campo { width: 220px; }
    .am-total { margin-right: auto; font-size: 13.5px; color: #5e5e5e; }
  `
})
export class AsignarModalComponent {
  readonly filas = input.required<FilaAsignacion[]>();
  readonly auxiliares = input.required<AuxiliarOpcion[]>();
  readonly error = input('');
  readonly confirmar = output<ConfirmacionAsignacion>();
  readonly cancelar = output<void>();

  readonly elegido = signal('');
  /** Opciones del filtro: el id es la posición del auxiliar en la lista recibida. */
  readonly opciones = computed<OpcionFiltrable[]>(() => this.auxiliares().map((a, i) => ({ id: i, etiqueta: `${a.nombre} · ${a.enGestion} en gestión` })));
  readonly indiceElegido = computed(() => { const i = this.auxiliares().findIndex((a) => a.usuario === this.elegido()); return i < 0 ? null : i; });
  elegir(i: number | null): void { this.elegido.set(i === null ? '' : (this.auxiliares()[i]?.usuario ?? '')); }
  readonly intento = signal(false);
  protected readonly valor = valorDe;
  /** Fecha local en formato AAAA-MM-DD, como el tablero (no el formato del navegador). */
  readonly fecha = signal(hoyIso());
  readonly hayFecha = computed(() => /^\d{4}-\d{2}-\d{2}$/.test(this.fecha()) && !Number.isNaN(Date.parse(this.fecha())));

  asignar(): void {
    this.intento.set(true);
    if (!this.elegido() || !this.hayFecha()) return;
    this.confirmar.emit({ auxiliarId: this.elegido(), fecha: this.fecha() });
  }
}
