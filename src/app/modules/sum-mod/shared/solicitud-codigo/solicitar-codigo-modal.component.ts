import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { PRESENTACIONES } from '../../data/seed.mock';
import { NIVELES_RIESGO, NivelRiesgo } from '../../models/documentacion-sanitaria.model';
import { DatosProductoSolicitud, ETIQUETA_RIESGO, SOPORTES_CODIGO, SOPORTES_VACIOS, SoporteCodigo, SoportesSolicitud, TIPOS_SOLICITUD, UNIDADES_MEDIDA } from '../../models/solicitud-codigo.model';
import { valorDe } from '../../../../shared/utils/dom';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { aOpciones } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';

export interface EnvioSolicitudCodigo { soportes: SoportesSolicitud; datos: DatosProductoSolicitud; }

/**
 * Modal «Solicitar código» del Auxiliar de Compras (WI-039, Anexo C paso 15): adjunta los soportes técnicos y sanitarios
 * y envía (o reenvía, si fue devuelta) la solicitud a Tablas Básicas. Muestra la observación de la devolución.
 */
@Component({
  selector: 'app-solicitar-codigo-modal',
  standalone: true,
  imports: [ModalComponent, DropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="solicitar-codigo-modal" [titulo]="insumo() ? 'Solicitar código · ' + insumo() : 'Solicitar código'" [ancho]="640" [cerrable]="false">
        @if (observacion()) { <p class="sm-obs" data-testid="sm-observacion"><b>Observación:</b> {{ observacion() }}</p> }
        <div class="sm-grid" data-testid="sm-datos">
          <label class="ui-campo sm-ancho"><span>Nombre del producto <span class="req" aria-hidden="true">*</span></span>
            <input type="text" maxlength="120" data-testid="sm-nombre" [value]="datos().nombre" (input)="editar({ nombre: valor($event) })" />
          </label>
          <app-dropdown etiqueta="Tipo de producto" [requerido]="true" testid="sm-tipo" [opciones]="opcionesTipo()" [valor]="datos().tipo" (valorChange)="editar({ tipo: $event })" />
          <app-dropdown etiqueta="Clasificación de riesgo" [requerido]="true" testid="sm-riesgo" [opciones]="opcionesRiesgo" [valor]="datos().nivelRiesgo" (valorChange)="editar({ nivelRiesgo: $any($event) || null })" />
          <app-dropdown etiqueta="Presentación" [requerido]="true" testid="sm-presentacion" [opciones]="opcionesPresentacion" [valor]="datos().presentacionId" (valorChange)="editar({ presentacionId: +$event })" />
          <app-dropdown etiqueta="Unidad de medida" [requerido]="true" testid="sm-unidad" [opciones]="opcionesUnidad" [valor]="datos().unidadMedida" (valorChange)="editar({ unidadMedida: $event })" />
        </div>
        @for (sp of tipos; track sp.id) {
          <label class="sm-fila" data-testid="sm-soporte">
            <b>{{ sp.nombre }} <span class="req" aria-hidden="true">*</span></b>
            <span [class.sm-falta]="!soportes()[sp.id]">{{ soportes()[sp.id] || 'Falta el soporte' }}</span>
            <input type="file" [attr.data-testid]="'sm-archivo-' + sp.id" (change)="adjuntar(sp.id, $event)" />
          </label>
        }
        @if (error()) { <p class="ui-error" data-testid="sm-error">{{ error() }}</p> }
        <ng-container modal-pie>
          <button type="button" class="ui-btn" data-testid="sm-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="ui-btn ui-btn--pri" data-testid="sm-confirmar" (click)="enviar()">Solicitar código</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .sm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }
    .sm-ancho { grid-column: 1 / -1; }
    .sm-obs { margin: 0; font-size: 13px; }
    .sm-fila { display: grid; grid-template-columns: 230px 1fr auto; gap: 10px; align-items: center; font-size: 13px; padding: 8px 0; border-bottom: 1px solid #dee1e4; }
    .sm-fila b { font-weight: 600; }
    .sm-fila input { font-size: 12px; max-width: 200px; }
    .sm-falta { color: #b91c1c; margin: 0; font-size: 13px; }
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
  readonly opcionesTipo = computed(() => aOpciones(this.tiposDisponibles(), (t) => t, (t) => t));
  readonly opcionesRiesgo = aOpciones(NIVELES_RIESGO, (n) => n, (n) => ETIQUETA_RIESGO[n]);
  readonly opcionesPresentacion = aOpciones(PRESENTACIONES, (p) => p.id, (p) => p.nombre);
  readonly opcionesUnidad = aOpciones(UNIDADES_MEDIDA, (u) => u, (u) => u);
  readonly valor = valorDe;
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
