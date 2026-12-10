import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { PRESENTACIONES } from '../../data/seed.mock';
import { NIVELES_RIESGO, NivelRiesgo } from '../../models/documentacion-sanitaria.model';
import { DatosProductoSolicitud, ETIQUETA_RIESGO, SOPORTES_CODIGO, SOPORTES_VACIOS, SoporteCodigo, SoportesSolicitud, TIPOS_SOLICITUD, UNIDADES_MEDIDA } from '../../models/solicitud-codigo.model';

export interface EnvioSolicitudCodigo { soportes: SoportesSolicitud; datos: DatosProductoSolicitud; }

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
        <div class="sm-grid" data-testid="sm-datos">
          <label class="sm-campo sm-ancho"><span>Nombre del producto <span class="req" aria-hidden="true">*</span></span>
            <input type="text" maxlength="120" data-testid="sm-nombre" [value]="datos().nombre" (input)="editar({ nombre: valor($event) })" />
          </label>
          <label class="sm-campo"><span>Tipo de producto <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="sm-tipo" (change)="editar({ tipo: valor($event) })">
              @for (t of tiposDisponibles(); track t) { <option [value]="t" [selected]="t === datos().tipo">{{ t }}</option> }
            </select>
          </label>
          <label class="sm-campo"><span>Clasificación de riesgo <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="sm-riesgo" (change)="editar({ nivelRiesgo: $any(valor($event)) || null })">
              @for (n of niveles; track n) { <option [value]="n" [selected]="n === datos().nivelRiesgo">{{ etiquetaRiesgo[n] }}</option> }
            </select>
          </label>
          <label class="sm-campo"><span>Presentación <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="sm-presentacion" (change)="editar({ presentacionId: +valor($event) })">
              @for (p of presentaciones; track p.id) { <option [value]="p.id" [selected]="p.id === datos().presentacionId">{{ p.nombre }}</option> }
            </select>
          </label>
          <label class="sm-campo"><span>Unidad de medida <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="sm-unidad" (change)="editar({ unidadMedida: valor($event) })">
              @for (u of unidades; track u) { <option [value]="u" [selected]="u === datos().unidadMedida">{{ u }}</option> }
            </select>
          </label>
        </div>
        @for (sp of tipos; track sp.id) {
          <label class="sm-fila" data-testid="sm-soporte">
            <b>{{ sp.nombre }} <span class="req" aria-hidden="true">*</span></b>
            <span [class.sm-falta]="!soportes()[sp.id]">{{ soportes()[sp.id] || 'Falta el soporte' }}</span>
            <input type="file" [attr.data-testid]="'sm-archivo-' + sp.id" (change)="adjuntar(sp.id, $event)" />
          </label>
        }
        @if (error()) { <p class="sm-falta" data-testid="sm-error">{{ error() }}</p> }
        <div class="sm-acciones">
          <button type="button" class="sm-btn" data-testid="sm-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="sm-btn sm-pri" data-testid="sm-confirmar" (click)="enviar()">Solicitar código</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .sm-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .sm-modal { background: #fff; border-radius: 20px; padding: 20px 24px; width: min(640px, 94vw); font-family: var(--font-family-primary, 'Poppins', sans-serif); color: #24354e; display: flex; flex-direction: column; gap: 10px; }
    .sm-modal h3 { margin: 0; font-size: 16px; }
    .sm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }
    .sm-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; } .sm-ancho { grid-column: 1 / -1; }
    .sm-campo input, .sm-campo select { height: 37px; border: 1px solid #dee1e4; border-radius: 12px; padding: 0 12px; font: inherit; font-size: 13px; font-weight: 400; color: #24354e; background: #fff; }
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
  /** Datos del producto con los que arranca el formulario (los del insumo o los ya enviados). */
  readonly producto = input<DatosProductoSolicitud>({ nombre: '', tipo: 'Insumo médico', nivelRiesgo: 'I', presentacionId: PRESENTACIONES[0].id, unidadMedida: UNIDADES_MEDIDA[0] });
  readonly observacion = input('');
  /** Insumo al que corresponde la solicitud cuando el requerimiento trae varios sin código (WI-024). */
  readonly insumo = input('');
  readonly error = input('');
  readonly confirmar = output<EnvioSolicitudCodigo>();
  readonly cancelar = output<void>();

  readonly tipos = SOPORTES_CODIGO;
  readonly niveles = NIVELES_RIESGO;
  readonly etiquetaRiesgo = ETIQUETA_RIESGO;
  readonly presentaciones = PRESENTACIONES;
  readonly unidades = UNIDADES_MEDIDA;
  readonly datos = linkedSignal<DatosProductoSolicitud>(() => ({ ...this.producto() }));
  readonly tiposDisponibles = () => (TIPOS_SOLICITUD.includes(this.datos().tipo) ? TIPOS_SOLICITUD : [this.datos().tipo, ...TIPOS_SOLICITUD]);
  valor(e: Event): string { return (e.target as HTMLInputElement | HTMLSelectElement).value; }
  editar(p: Partial<DatosProductoSolicitud>): void { this.datos.update((d) => ({ ...d, ...p })); }
  enviar(): void {
    if (!this.datos().nombre.trim()) return;
    this.confirmar.emit({ soportes: this.soportes(), datos: this.datos() });
  }
  readonly soportes = linkedSignal<SoportesSolicitud>(() => ({ ...this.iniciales() }));

  /** El prototipo guarda solo el nombre del archivo adjunto. */
  adjuntar(id: SoporteCodigo, e: Event): void {
    const nombre = (e.target as HTMLInputElement).files?.[0]?.name ?? null;
    if (nombre) this.soportes.update((s) => ({ ...s, [id]: nombre }));
  }
}
