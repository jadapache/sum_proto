import { ACTORES_COMPRAS } from '../../../models/enums';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CampoFechaComponent } from '../../../../../shared/components/filtros/campo-fecha.component';
import { desdeFile } from '../../../domain/pdf';
import { NIVELES_RIESGO, NivelRiesgo, udiObligatorio } from '../../../models/validacion-tecnica.model';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';
import { ValidacionTecnicaService } from '../../../services/validacion-tecnica.service';
import { ArchivoEntrada } from '../../../domain/pdf';
import { etiquetaEstado } from '../../../domain/migracion-estados';

/**
 * Pestaña Validación técnica (FEATURE-008..010): el Auxiliar de Compras carga ficha técnica, INVIMA y UDI;
 * el Servicio solicitante otorga o niega el aval. Verificación INVIMA manual (sin portal).
 */
@Component({
  selector: 'app-validacion-tecnica-tab',
  standalone: true,
  imports: [CampoFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) {
      <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-vt">{{ m.texto }}</div>
    }
    <div class="msg aviso" data-testid="aviso-q017">
      UDI obligatorio para riesgo IIB y III; el comportamiento para IIA y I está pendiente (Q-017). Quién otorga el aval: Q-018 (provisional: Servicio solicitante).
    </div>
    <div class="content-card">
      @if (pendientes().length) {
        <label class="campo campo-sel">Requerimiento en validación técnica
          <select data-testid="sel-req-vt" (change)="elegir($event)">
            <option value="">Seleccione…</option>
            @for (r of pendientes(); track r.id) { <option [value]="r.id" [selected]="r.id === reqId()">{{ r.numero }}</option> }
          </select>
        </label>
        @if (reqId(); as id) {
          <div class="req-cab">
            <button type="button" class="link titulo" (click)="ctx.abrirExpediente(id)">Ver expediente</button>
            <span class="espacio"></span>
            <span class="chip" data-testid="estado-docs">{{ completa() ? 'Documentación completa' : 'Documentación incompleta' }}</span>
          </div>
          @if (doc(); as d) {
            <dl data-testid="resumen-doc">
              <dt>Riesgo</dt><dd>{{ d.nivelRiesgo }}</dd>
              <dt>INVIMA</dt><dd>{{ d.invimaNumero }} · vigente hasta {{ d.invimaVigencia }} · {{ d.invimaVerificado ? 'verificado' : 'sin verificar' }}</dd>
              <dt>UDI</dt><dd>{{ d.udi ?? 'No aplica' }}</dd>
            </dl>
          }
          @if (esAnalista()) {
            <div class="form-oferta" data-testid="form-doc">
              <label class="campo">Nivel de riesgo
                <select data-testid="sel-riesgo" (change)="setRiesgo($event)">
                  @for (n of niveles; track n) { <option [value]="n" [selected]="n === riesgo()">{{ n }}</option> }
                </select>
              </label>
              <label class="campo">Registro INVIMA<input data-testid="in-invima" (input)="set('invimaNumero', $event)" /></label>
              <app-campo-fecha etiqueta="Vigencia INVIMA" testid="in-vigencia" [value]="form['invimaVigencia'] ?? ''" (valueChange)="setValor('invimaVigencia', $event)" />
              <label class="campo">UDI @if (udiRequerido()) { (obligatorio) }<input data-testid="in-udi" (input)="set('udi', $event)" /></label>
              <label class="campo ancho2">Ficha técnica (PDF)<input data-testid="in-ficha" type="file" accept="application/pdf,.pdf" (change)="archivo($event)" /></label>
              <label class="prov ancho2"><input data-testid="chk-verificado" type="checkbox" (change)="verificado.set(!verificado())" />
                <span><span class="nom">Verificación manual en el portal INVIMA</span><span class="det">Registro verificado por el analista</span></span></label>
              <div class="acciones-form">
                <button type="button" class="pri" data-testid="btn-cargar-doc" (click)="cargar(id)">Guardar documentación</button>
              </div>
            </div>
          }
          @if (esSolicitante()) {
            <div class="form-oferta" data-testid="form-aval">
              <label class="campo ancho4">Observación del aval<input data-testid="in-obs-aval" (input)="set('obs', $event)" /></label>
              <div class="acciones-form">
                <button type="button" class="btn-sec" data-testid="btn-negar" (click)="aval(id, 'NEGAR')">Negar aval</button>
                <button type="button" class="pri" data-testid="btn-otorgar" (click)="aval(id, 'OTORGAR')">Otorgar aval</button>
              </div>
            </div>
          }
          @if (!esAnalista() && !esSolicitante()) {
            <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: carga el Auxiliar de Compras y avala el Servicio solicitante.</div>
          }
        }
      } @else {
        <p class="vacio vacio-card" data-testid="sin-validacion">No hay requerimientos en validación técnica.</p>
      }
    </div>
  `,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css']
})
export class ValidacionTecnicaTabComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly vt = inject(ValidacionTecnicaService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly niveles = NIVELES_RIESGO;
  readonly reqId = signal<string | null>(null);
  readonly riesgo = signal<NivelRiesgo>('IIA');
  readonly verificado = signal(false);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  private form: Record<string, string> = {};
  private ficha: ArchivoEntrada | null = null;

  readonly esAnalista = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly esSolicitante = computed(() => this.usuarios.actor() === 'ACT-01');
  readonly udiRequerido = computed(() => udiObligatorio(this.riesgo()));
  readonly pendientes = computed(() => this.reqs.activas().filter((r) => r.etapa === 'EN_VALIDACION_TECNICA'));
  readonly doc = computed(() => { const id = this.reqId(); return id ? this.vt.documentaciones().find((d) => d.requerimientoId === id) : undefined; });
  readonly completa = computed(() => { this.vt.documentaciones(); const id = this.reqId(); return !!id && this.vt.estaCompleta(id); });

  elegir(e: Event): void { this.reqId.set((e.target as HTMLSelectElement).value || null); }
  set(campo: string, e: Event): void { this.form[campo] = (e.target as HTMLInputElement).value; }
  setValor(campo: string, valor: string): void { this.form[campo] = valor; }
  setRiesgo(e: Event): void { this.riesgo.set((e.target as HTMLSelectElement).value as NivelRiesgo); }

  async archivo(e: Event): Promise<void> {
    const f = (e.target as HTMLInputElement).files?.[0];
    this.ficha = f ? await desdeFile(f) : null;
  }

  async cargar(id: string): Promise<void> {
    this.mensaje.set(null);
    try {
      await this.vt.cargarDocumentacion(id, {
        nivelRiesgo: this.riesgo(), invimaNumero: this.form['invimaNumero'] ?? '', invimaVigencia: this.form['invimaVigencia'] ?? '',
        invimaVerificado: this.verificado(), udi: this.form['udi'] ?? null, fichaTecnica: this.ficha as ArchivoEntrada
      });
      this.mensaje.set({ tipo: 'ok', texto: 'Documentación sanitaria guardada y agregada al expediente.' });
    } catch (e) { this.error(e); }
  }

  async aval(id: string, decision: 'OTORGAR' | 'NEGAR'): Promise<void> {
    this.mensaje.set(null);
    try {
      const r = await this.vt.decidirAval(id, decision, this.form['obs'] ?? '');
      if (decision === 'OTORGAR') this.reqId.set(null);
      this.mensaje.set({ tipo: 'ok', texto: decision === 'OTORGAR' ? `Aval otorgado. ${r.numero} pasa a ${etiquetaEstado(r.estado, !!r.cancelacion)}.` : 'Aval negado; el requerimiento permanece en validación técnica.' });
    } catch (e) { this.error(e); }
  }

  private error(e: unknown): void {
    if (!(e instanceof ServicioError)) throw e;
    this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
  }
}
