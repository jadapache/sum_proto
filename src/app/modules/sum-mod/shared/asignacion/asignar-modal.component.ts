import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { OpcionFiltrable, SelectorFiltrableComponent } from '../selector-filtrable/selector-filtrable.component';

export interface FilaAsignacion { id: string; numero: string; prioridad: string; servicio: string; fecha: string; estado: string; insumos: number }
export interface AuxiliarOpcion { usuario: string; nombre: string; enGestion: number }
export interface ConfirmacionAsignacion { auxiliarId: string; fecha: string }

function hoyIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Modal «Asignar requerimientos» (WI-037, tablero Asignación): el Jefe de Compras elige el Auxiliar de Compras y la fecha. */
@Component({
  selector: 'app-asignar-modal',
  standalone: true,
  imports: [SelectorFiltrableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="am-fondo" data-testid="asignar-modal" role="dialog" aria-modal="true" aria-label="Asignar requerimientos">
      <div class="am-modal">
        <div class="am-cab">
          <h3>Asignar requerimientos</h3>
          <button type="button" class="am-cerrar" aria-label="Cerrar" (click)="cancelar.emit()">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#24354e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
          </button>
        </div>
        <div class="am-cuerpo">
          <div class="am-tabla-caja">
            <table class="am-tabla" data-testid="asignar-filas">
              <thead><tr><th>Id<br>Req.</th><th>Prioridad</th><th>Servicio</th><th>Fecha<br>Solicitud</th><th>Estado</th><th class="am-der">Insumos</th></tr></thead>
              <tbody>
                @for (f of filas(); track f.id) {
                  <tr><td><b>{{ f.numero }}</b></td><td>{{ f.prioridad }}</td><td>{{ f.servicio }}</td><td>{{ f.fecha }}</td>
                    <td><span class="am-chip">{{ f.estado }}</span></td><td class="am-der">{{ f.insumos }}</td></tr>
                }
              </tbody>
            </table>
          </div>
          <div class="am-fila">
            <div class="am-aux">
              <span class="am-etq">Auxiliar de Compras</span>
              <app-selector-filtrable data-testid="asignar-auxiliar" placeholder="Escribe para buscar un auxiliar…" [opciones]="opciones()" [valor]="indiceElegido()"
                [invalido]="intento() && !elegido()" (seleccionar)="elegir($event)" />
              @if (!auxiliares().length) { <p class="am-error">No hay auxiliares de compras disponibles.</p> }
              @if (intento() && !elegido()) { <p class="am-error" data-testid="asignar-error">Elige un Auxiliar de Compras.</p> }
            </div>
            <label class="am-campo">Fecha de asignación
              <input type="text" inputmode="numeric" placeholder="AAAA-MM-DD" maxlength="10" data-testid="asignar-fecha" [class.am-mal]="intento() && !hayFecha()"
                [value]="fecha()" (input)="fecha.set($any($event.target).value)" />
              @if (intento() && !hayFecha()) { <span class="am-error" data-testid="asignar-fecha-error">Ingresa la fecha como AAAA-MM-DD.</span> }
            </label>
          </div>
        </div>
        <div class="am-pie">
          <span data-testid="asignar-total">{{ filas().length }} {{ filas().length === 1 ? 'requerimiento' : 'requerimientos' }}</span>
          <div class="am-botones">
            <button type="button" class="am-btn" data-testid="asignar-cancelar" (click)="cancelar.emit()">Cancelar</button>
            <button type="button" class="am-btn am-pri" data-testid="asignar-confirmar" (click)="asignar()">Asignar</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .am-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .am-modal { background: #fff; border-radius: 20px; box-shadow: 0 24px 60px rgba(13, 21, 32, .35); width: min(880px, 94vw); max-height: 86vh; overflow: auto; color: #24354e; font-size: 13px; }
    .am-cab { display: flex; justify-content: space-between; align-items: center; padding: 20px 26px; background: #f6faff; border-bottom: 1px solid #dee1e4; border-radius: 20px 20px 0 0; }
    .am-cab h3 { margin: 0; font-size: 20px; font-weight: 700; color: #14304f; }
    .am-cerrar { all: unset; cursor: pointer; display: inline-flex; }
    .am-cuerpo { padding: 20px 26px; display: flex; flex-direction: column; gap: 18px; }
    .am-tabla-caja { border-radius: 14px; overflow: auto; max-height: 220px; border: 1px solid #dee1e4; }
    .am-tabla { width: 100%; border-collapse: separate; border-spacing: 0; }
    .am-tabla th { text-align: left; padding: 10px 12px; font-size: 13px; font-weight: 700; color: #14304f; background: #d7e5f2; border-bottom: 1px solid #dee1e4; white-space: nowrap; position: sticky; top: 0; }
    .am-tabla td { padding: 12px 10px; font-size: 12.5px; border-bottom: 1px solid #dee1e4; vertical-align: middle; }
    .am-tabla b { color: #14304f; } .am-der { text-align: right !important; }
    .am-chip { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; background: #e6e0f8; color: #4c3a99; white-space: nowrap; }
    .am-fila { display: flex; gap: 14px; align-items: flex-start; }
    .am-aux { flex: 1; border: 0; margin: 0; padding: 0; min-width: 0; }
    .am-etq { display: block; font-size: 12px; font-weight: 500; margin-bottom: 4px; }
    .am-mal { border-color: #dc2626 !important; }
    .am-campo { display: flex; flex-direction: column; gap: 4px; width: 220px; font-size: 12px; font-weight: 500; }
    .am-campo input { min-height: 38px; box-sizing: border-box; padding: 0 12px; border: 1px solid #dee1e4; border-radius: 12px; box-shadow: 0 1px 2px rgba(0, 0, 0, .05); font: inherit; font-size: 13px; font-weight: 400; color: #24354e; }
    .am-error { color: #b91c1c; font-size: 12px; font-weight: 400; margin: 4px 0 0; }
    .am-pie { display: flex; justify-content: space-between; align-items: center; padding: 16px 26px; border-top: 1px solid #dee1e4; }
    .am-pie > span { font-size: 13.5px; color: #5e5e5e; }
    .am-botones { display: flex; gap: 10px; }
    .am-btn { display: inline-flex; align-items: center; height: 42px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; color: #24354e; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; }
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
  /** Opciones del filtro: el id es la posición del auxiliar en la lista recibida. */
  readonly opciones = computed<OpcionFiltrable[]>(() => this.auxiliares().map((a, i) => ({ id: i, etiqueta: `${a.nombre} · ${a.enGestion} en gestión` })));
  readonly indiceElegido = computed(() => { const i = this.auxiliares().findIndex((a) => a.usuario === this.elegido()); return i < 0 ? null : i; });
  elegir(i: number | null): void { this.elegido.set(i === null ? '' : (this.auxiliares()[i]?.usuario ?? '')); }
  readonly intento = signal(false);
  /** Fecha local en formato AAAA-MM-DD, como el tablero (no el formato del navegador). */
  readonly fecha = signal(hoyIso());
  readonly hayFecha = computed(() => /^\d{4}-\d{2}-\d{2}$/.test(this.fecha()) && !Number.isNaN(Date.parse(this.fecha())));

  asignar(): void {
    this.intento.set(true);
    if (!this.elegido() || !this.hayFecha()) return;
    this.confirmar.emit({ auxiliarId: this.elegido(), fecha: this.fecha() });
  }
}
