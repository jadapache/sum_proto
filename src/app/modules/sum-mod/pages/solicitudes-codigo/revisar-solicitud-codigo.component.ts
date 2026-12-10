import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { generarPdfSimple } from '../../domain/pdf';
import { DatoResumen, VisorPdfComponent } from '../../../../shared/ui/visor-pdf/visor-pdf.component';
import { PRESENTACIONES } from '../../data/seed.mock';
import { DatosCodigo, SEDES_ACTIVACION } from '../../models/catalogacion.model';
import { NIVELES_RIESGO, NivelRiesgo } from '../../models/documentacion-sanitaria.model';
import { SedeId } from '../../models/enums';
import { ETIQUETA_RIESGO, SOPORTES_CODIGO, SolicitudCodigo, TIPOS_SOLICITUD, UNIDADES_MEDIDA, soportesCompletos } from '../../models/solicitud-codigo.model';
import { valorDe } from '../../../../shared/utils/dom';

const NOMBRE_SEDE: Record<string, string> = { HIC: 'HIC', ICV: 'ICV', IMAP: 'IMAP', COM: 'Comercializadora' };
const INFO = 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 8h.01 M11 12h1v5h1';
const CANDADO = 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4';

/**
 * Card «Revisar solicitud de código» (WI-039, tablero Codigo): se abre encima de la grilla. Nombre, tipo y proveedor
 * del auxiliar son editables (como Clasificación de riesgo, Presentación y Unidad de medida); el proveedor viene bloqueado. «Crear y activar código»
 * se habilita solo con los 4 soportes.
 */
@Component({
  selector: 'app-revisar-solicitud-codigo',
  standalone: true,
  imports: [VisorPdfComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rc-card" data-testid="revisar-codigo">
      <div class="rc-head">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l1 2h3v14H5V6h3z M9 14l2 2 4-4" /></svg>
        <h3>Revisar solicitud de código</h3>
        <span class="rc-id" data-testid="rc-id">{{ solicitud().numero }}</span>
      </div>

      <div class="rc-sec">
        <div class="rc-sec-t"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="info" /></svg><h4>Datos del código</h4></div>
        <div class="rc-grid">
          <label class="rc-campo"><span>Código del producto <span class="req" aria-hidden="true">*</span></span>
            <input type="text" maxlength="30" data-testid="rc-codigo" [value]="codigo()" [disabled]="soloConsulta()" (input)="codigo.set(valor($event))" />
          </label>
          <label class="rc-campo"><span>Nombre del producto <span class="req" aria-hidden="true">*</span></span>
            <input type="text" maxlength="120" data-testid="rc-nombre" [value]="nombre()" [disabled]="soloConsulta()" (input)="nombre.set(valor($event))" />
          </label>
          <label class="rc-campo"><span>Tipo de producto <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="rc-tipo" [disabled]="soloConsulta()" (change)="tipo.set(valor($event))">
              @for (t of tiposDisponibles(); track t) { <option [value]="t" [selected]="t === tipo()">{{ t }}</option> }
            </select>
          </label>
          <label class="rc-campo">Proveedor asociado
            <span class="rc-bloq" data-testid="rc-proveedor">{{ solicitud().proveedor }}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path [attr.d]="candado" /></svg></span>
          </label>
        </div>
        <p class="rc-nota"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path [attr.d]="candado" /></svg>El proveedor se hereda de la adjudicación y no es editable</p>
        <div class="rc-grid">
          <label class="rc-campo"><span>Clasificación de riesgo <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="rc-riesgo" [disabled]="soloConsulta()" (change)="riesgo.set($any(valor($event)) || null)">
              @for (n of niveles; track n) { <option [value]="n" [selected]="n === riesgo()">{{ etiquetaRiesgo[n] }}</option> }
            </select>
          </label>
          <label class="rc-campo"><span>Presentación <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="rc-presentacion" [disabled]="soloConsulta()" (change)="presentacion.set(+valor($event))">
              @for (p of presentaciones; track p.id) { <option [value]="p.id" [selected]="p.id === presentacion()">{{ p.nombre }}</option> }
            </select>
          </label>
          <label class="rc-campo"><span>Unidad de medida <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="rc-unidad" [disabled]="soloConsulta()" (change)="unidad.set(valor($event))">
              @for (u of unidades; track u) { <option [value]="u" [selected]="u === unidad()">{{ u }}</option> }
            </select>
          </label>
        </div>
      </div>

      <div class="rc-sec">
        <div class="rc-sec-t"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="info" /></svg><h4>Soportes técnicos y sanitarios</h4></div>
        @for (sp of soportes; track sp.id) {
          <div class="rc-soporte" data-testid="rc-soporte">
            @if (solicitud().soportes[sp.id]; as archivo) {
              <span class="rc-ico rc-ico--ok"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#166534" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></span>
              <b>{{ sp.nombre }}</b>
              <span class="rc-archivo">{{ archivo }}</span>
              <button type="button" class="rc-btn" data-testid="rc-ver" (click)="verSoporte(sp.nombre, archivo)">Ver</button>
            } @else {
              <span class="rc-ico rc-ico--mal"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#b91c1c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12 M18 6L6 18" /></svg></span>
              <b>{{ sp.nombre }}</b>
              <span class="rc-archivo rc-falta" data-testid="rc-falta">Falta el soporte</span>
              <button type="button" class="rc-btn" data-testid="rc-solicitar-auxiliar" [disabled]="soloConsulta()" (click)="devolver.emit()">Solicitar al auxiliar</button>
            }
          </div>
        }
      </div>

      <div class="rc-sec">
        <div class="rc-sec-t"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="info" /></svg><h4>Activación multisede</h4></div>
        <div class="rc-sedes">
          @for (s of sedesDisponibles; track s) {
            <label class="rc-sede"><input type="checkbox" [attr.data-testid]="'rc-sede-' + s" [checked]="sedes().includes(s)" [disabled]="soloConsulta()" (change)="alternarSede(s)" />{{ nombreSede[s] }}</label>
          }
        </div>
      </div>

      <div class="rc-pie">
        @if (!completos()) {
          <span class="rc-error" data-testid="rc-faltan"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path [attr.d]="info" /></svg>Faltan soportes: no se puede crear ni activar el código</span>
        }
        @if (error()) { <span class="rc-error" data-testid="rc-error">{{ error() }}</span> }
        <div class="rc-botones">
          <button type="button" class="rc-b" data-testid="rc-cancelar" (click)="cancelar.emit()">Cancelar</button>
          @if (!soloConsulta()) {
            <button type="button" class="rc-b" data-testid="rc-devolver" (click)="devolver.emit()">Devolver al auxiliar</button>
            <button type="button" class="rc-b rc-b--pri" data-testid="rc-crear" [disabled]="!completos() || !sedes().length || !nombre().trim() || !codigo().trim()" (click)="confirmar()">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
              Crear y activar código
            </button>
          }
        </div>
      </div>
      @if (visor(); as v) { <app-visor-pdf [titulo]="v.titulo" [resumen]="v.resumen" [bytes]="v.bytes" (cerrar)="visor.set(null)" /> }
    </section>
  `,
  styles: `
    .rc-card { background: #fff; border: 1px solid #dee1e4; border-radius: 20px; box-shadow: 0 1px 2px rgba(0,0,0,.05); padding: 16px 20px; display: flex; flex-direction: column; gap: 16px; color: #24354e; }
    .rc-head { display: flex; align-items: center; gap: 8px; color: #226cb6; }
    .rc-head h3 { margin: 0; font-size: 15px; font-weight: 700; color: #14304f; }
    .rc-id { padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; background: #d7e5f2; color: #094e95; }
    .rc-sec { display: flex; flex-direction: column; gap: 10px; }
    .rc-sec-t { display: flex; align-items: center; gap: 8px; color: #226cb6; }
    .rc-sec-t h4 { margin: 0; font-size: 15px; font-weight: 700; color: #14304f; }
    .rc-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .rc-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 500; }
    .rc-campo input { height: 37px; border: 1px solid #dee1e4; border-radius: 12px; padding: 0 12px; font: inherit; font-size: 13px; color: #24354e; background: #fff; }
    .rc-campo input:disabled { background: #f5f5f5; color: #6b7480; }
    .rc-campo select { height: 37px; border: 1px solid #dee1e4; border-radius: 12px; padding: 0 12px; font: inherit; font-size: 13px; color: #24354e; background: #fff; }
    .rc-bloq { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 37px; padding: 0 12px; border: 1px solid #dee1e4; border-radius: 12px; background: #f5f5f5; color: #6b7480; font-size: 13px; font-weight: 400; }
    .rc-nota { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 12px; color: #5e5e5e; }
    .rc-soporte { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #dee1e4; font-size: 13px; }
    .rc-soporte b { font-weight: 600; width: 230px; }
    .rc-archivo { flex: 1; color: #24354e; }
    .rc-falta { color: #b91c1c; }
    .rc-ico { width: 22px; height: 22px; border-radius: 11px; display: flex; align-items: center; justify-content: center; flex: none; }
    .rc-ico--ok { background: #d4edda; }
    .rc-ico--mal { background: #f8d7da; }
    .rc-btn { height: 32px; padding: 0 12px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; color: #24354e; cursor: pointer; }
    .rc-sedes { display: flex; gap: 10px; flex-wrap: wrap; }
    .rc-sede { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border: 1px solid #dee1e4; border-radius: 12px; font-size: 13px; }
    .rc-sede input { accent-color: #226cb6; width: 16px; height: 16px; }
    .rc-pie { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; border-top: 1px solid #dee1e4; padding-top: 14px; }
    .rc-error { display: inline-flex; align-items: center; gap: 6px; color: #b91c1c; font-size: 13px; }
    .rc-botones { display: flex; gap: 10px; margin-left: auto; }
    .rc-b { display: inline-flex; align-items: center; gap: 8px; height: 37px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; font-weight: 500; color: #24354e; cursor: pointer; }
    .rc-b--pri { background: #226cb6; border-color: #226cb6; color: #fff; }
    .rc-b:disabled { opacity: .5; cursor: not-allowed; }
  `
})
export class RevisarSolicitudCodigoComponent {
  readonly solicitud = input.required<SolicitudCodigo>();
  /** Devuelta: Tablas Básicas solo la consulta. */
  readonly soloConsulta = input(false);
  readonly error = input('');

  readonly cancelar = output<void>();
  readonly devolver = output<void>();
  readonly crear = output<DatosCodigo>();

  readonly info = INFO;
  readonly candado = CANDADO;
  readonly niveles = NIVELES_RIESGO;
  readonly etiquetaRiesgo = ETIQUETA_RIESGO;
  readonly presentaciones = PRESENTACIONES;
  readonly unidades = UNIDADES_MEDIDA;
  readonly soportes = SOPORTES_CODIGO;
  /** Visor del soporte: en el prototipo el archivo es un PDF en blanco. */
  readonly visor = signal<{ titulo: string; resumen: DatoResumen[]; bytes: Uint8Array } | null>(null);
  verSoporte(nombre: string, archivo: string): void {
    this.visor.set({ titulo: nombre, resumen: [{ etiqueta: 'Archivo', valor: archivo }], bytes: generarPdfSimple('', []) });
  }
  readonly sedesDisponibles = SEDES_ACTIVACION;
  readonly nombreSede = NOMBRE_SEDE;

  readonly tiposDisponibles = () => (TIPOS_SOLICITUD.includes(this.tipo()) ? TIPOS_SOLICITUD : [this.tipo(), ...TIPOS_SOLICITUD]);
  /** Código propuesto (siguiente consecutivo); Tablas Básicas lo puede cambiar. */
  readonly codigoSugerido = input('');
  readonly codigo = linkedSignal<string>(() => this.codigoSugerido());
  readonly nombre = linkedSignal<string>(() => this.solicitud().producto);
  readonly tipo = linkedSignal<string>(() => this.solicitud().tipo);
  readonly riesgo = linkedSignal<NivelRiesgo | null>(() => this.solicitud().nivelRiesgo ?? 'I');
  readonly presentacion = linkedSignal<number>(() => this.solicitud().presentacionId ?? PRESENTACIONES[0].id);
  readonly unidad = linkedSignal<string>(() => this.solicitud().unidadMedida || UNIDADES_MEDIDA[0]);
  readonly sedes = linkedSignal<SedeId[]>(() => (this.solicitud().id ? [...SEDES_ACTIVACION] : []));
  readonly completos = computed(() => soportesCompletos(this.solicitud()));

  readonly valor = valorDe;

  alternarSede(s: SedeId): void {
    this.sedes.update((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s]));
  }

  confirmar(): void {
    if (!this.completos() || !this.sedes().length) return;
    this.crear.emit({ codigo: this.codigo().trim() || undefined, nombre: this.nombre(), tipo: this.tipo(), nivelRiesgo: this.riesgo(), presentacionId: this.presentacion(), unidadMedida: this.unidad(), sedes: this.sedes() });
  }
}
