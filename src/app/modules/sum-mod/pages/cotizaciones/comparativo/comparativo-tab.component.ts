import { ACTORES_COMPRAS } from '../../../models/enums';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BASES_MENOR_VALOR, BaseMenorValor } from '../../../models/comparativo.model';
import { AvisoSolicitanteService } from '../../../services/aviso-solicitante.service';
import { ComparativoService } from '../../../services/comparativo.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { ConceptoOferta, RevisionOfertaService } from '../../../services/revision-oferta.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';
import { etiquetaEstado } from '../../../domain/migracion-estados';

/** Pestaña Comparativo/Tabulación (FEATURE-011..013): sugiere menor valor, selecciona y adjudica o pide sobrecosto. */
@Component({
  selector: 'app-comparativo-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) {
      <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-comp">{{ m.texto }}</div>
    }
    <div class="msg aviso" data-testid="aviso-q016">Base de "menor valor" provisional (Q-016 abierta); cámbiala si Compras define otra.</div>
    @if (!puedeActuar()) {
      <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: Compras selecciona la oferta; la Coord. de Planeación y el Especialista emiten su concepto.</div>
    }
    <div class="content-card">
      @if (pendientes().length) {
        <div class="form-oferta" style="margin-top:0;padding-top:0;border-top:0">
          <label class="campo ancho2">Requerimiento en comparativo
            <select data-testid="sel-req-comp" (change)="elegir($event)">
              <option value="">Seleccione…</option>
              @for (r of pendientes(); track r.id) { <option [value]="r.id" [selected]="r.id === reqId()">{{ r.numero }}</option> }
            </select>
          </label>
          <label class="campo ancho2">Base de comparación
            <select data-testid="sel-base" (change)="base($event)">
              @for (b of bases; track b.id) { <option [value]="b.id" [selected]="b.id === svc.base()">{{ b.nombre }}</option> }
            </select>
          </label>
        </div>
        @if (reqId()) {
          <div class="etiqueta">Ofertas ({{ filas().length }})</div>
          <table class="data-table" data-testid="tabla-comparativo">
            <thead><tr><th></th><th>Proveedor</th><th class="n-num">Valor comparable</th><th class="n-num">Unit.</th><th class="n-num">IVA %</th><th class="n-num">Desc. %</th><th>Pago</th><th class="n-num">Entrega (d)</th><th>Garantía</th></tr></thead>
            <tbody>
              @for (f of filas(); track f.ofertaId) {
                <tr data-testid="fila-comp" [class.sel]="f.ofertaId === elegida()">
                  <td><input type="radio" name="oferta" data-testid="rad-oferta" [disabled]="!puedeActuar()" [checked]="f.ofertaId === elegida()" (change)="elegidaManual.set(f.ofertaId)" /></td>
                  <td>{{ f.proveedor }} @if (f.esMenor) { <span class="chip" data-testid="chip-menor">Menor valor</span> }</td>
                  <td class="n-num">{{ f.valorComparable }}</td><td class="n-num">{{ f.valorUnitario }}</td><td class="n-num">{{ f.ivaPct }}</td><td class="n-num">{{ f.descuentoPct }}</td>
                  <td>{{ f.formaPago }}</td><td class="n-num">{{ f.tiempoEntregaDias }}</td><td>{{ f.garantia }}</td>
                </tr>
              }
            </tbody>
          </table>
          @if (revisionElegida(); as rv) {
            <div class="etiqueta">Revisión de la oferta seleccionada</div>
            <div class="content-card" data-testid="revision-oferta">
              <ul class="lista">
                <li data-testid="concepto-coord">Coord. Planeación e Insumos Médicos: {{ conceptoTexto(rv.coordinacion) }}</li>
                <li data-testid="concepto-esp">Especialista: {{ conceptoTexto(rv.especialista) }}</li>
              </ul>
              @if (puedeConcepto()) {
                <div class="form-oferta">
                  <label class="campo ancho4">Motivo (obligatorio si el concepto no es favorable)
                    <input data-testid="in-motivo" [value]="nota()" (input)="nota.set($any($event.target).value)" />
                  </label>
                  <div class="acciones-form">
                    <button type="button" class="pri" data-testid="btn-favorable" (click)="concepto(true)">Concepto favorable</button>
                    <button type="button" class="sec" data-testid="btn-desfavorable" (click)="concepto(false)">No favorable</button>
                  </div>
                </div>
              }
              @if (avisoSolicitante.puedeEnviar()) {
                <div class="form-oferta" data-testid="bloque-correo-oferta">
                  @if (correoSolicitante(); as correo) {
                    <span class="campo ancho3">Correo registrado del solicitante: <strong data-testid="correo-solicitante">{{ correo }}</strong>. Se envía solo si lo decides.</span>
                    <div class="acciones-form">
                      <button type="button" class="sec" data-testid="btn-enviar-correo-oferta" (click)="enviarCorreo()">Enviar correo al solicitante</button>
                    </div>
                  } @else {
                    <span class="campo ancho4" data-testid="sin-correo">La requisición no tiene correo del solicitante registrado.</span>
                  }
                </div>
              }
            </div>
          }
          @if (puedeActuar()) {
            <div class="form-oferta" data-testid="form-seleccion">
              @if (!seleccionEsMenor()) {
                <label class="campo ancho4">Justificación de sobrecosto (obligatoria: la oferta no es la de menor valor)
                  <input data-testid="in-justificacion" (input)="justificacion.set($any($event.target).value)" />
                </label>
              }
              <div class="acciones-form">
                <button type="button" class="pri" data-testid="btn-seleccionar" (click)="seleccionar()">
                  {{ seleccionEsMenor() ? 'Adjudicar' : 'Solicitar aprobación de sobrecosto' }}
                </button>
              </div>
            </div>
          }
        }
      } @else {
        <p class="vacio vacio-card" data-testid="sin-comparativo">No hay requerimientos en comparativo.</p>
      }
    </div>
  `,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css']
})
export class ComparativoTabComponent {
  readonly svc = inject(ComparativoService);
  private readonly usuarios = inject(UsuarioService);
  private readonly revision = inject(RevisionOfertaService);
  readonly ctx = inject(RequerimientoContextService);

  readonly bases = BASES_MENOR_VALOR;
  readonly reqId = signal<string | null>(null);
  readonly elegidaManual = signal<string | null>(null);
  readonly justificacion = signal('');
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly pendientes = computed(() => this.svc.pendientes());
  readonly filas = computed(() => {
    this.svc.base(); this.svc.selecciones();
    const id = this.reqId();
    return id ? this.svc.filas(id) : [];
  });
  /** Por defecto se sugiere la de menor valor (RULE-010). */
  readonly elegida = computed(() => this.elegidaManual() ?? this.filas().find((f) => f.esMenor)?.ofertaId ?? null);
  readonly seleccionEsMenor = computed(() => !!this.filas().find((f) => f.ofertaId === this.elegida())?.esMenor);

  readonly nota = signal('');
  readonly avisoSolicitante = inject(AvisoSolicitanteService);
  private readonly reqs = inject(RequerimientoService);
  readonly correoSolicitante = computed(() => {
    const id = this.reqId();
    return id ? this.avisoSolicitante.destinatario(this.reqs.obtener(id)) : null;
  });
  readonly puedeConcepto = computed(() => ['ACT-11', 'ACT-12'].includes(this.usuarios.actor()));
  /** Revisión (conceptos de Coordinación y Especialista) de la oferta elegida. */
  readonly revisionElegida = computed(() => {
    this.revision.registros();
    const id = this.reqId(), oferta = this.elegida();
    return id && oferta ? this.revision.estado(id, oferta) : null;
  });

  conceptoTexto(c: ConceptoOferta | null): string {
    return c ? `${c.aprobada ? 'Favorable' : 'No favorable'}${c.nota ? ' — ' + c.nota : ''} (${c.usuario})` : 'Pendiente';
  }

  concepto(aprobada: boolean): void {
    this.ejecutar((id, oferta) => {
      this.revision.emitirConcepto(id, oferta, aprobada, this.nota());
      this.nota.set('');
      return 'Concepto registrado.';
    });
  }

  /** Aviso manual por correo al solicitante (a decisión del usuario; no se envía solo). */
  enviarCorreo(): void {
    this.ejecutar((id) => {
      const r = this.reqs.obtener(id);
      const c = this.avisoSolicitante.enviar(
        r, `Solicitud ${r.numero}: revisión de ofertas`,
        `La solicitud ${r.numero} tiene ofertas en revisión. Los conceptos de Coordinación y Especialista se registran en el sistema; no requiere confirmación por otro medio.`
      );
      return `Correo enviado a ${c.destinatario} (simulado).`;
    });
  }

  private ejecutar(accion: (id: string, oferta: string) => string): void {
    this.mensaje.set(null);
    const id = this.reqId(), oferta = this.elegida();
    if (!id || !oferta) return;
    try {
      this.mensaje.set({ tipo: 'ok', texto: accion(id, oferta) });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }

  elegir(e: Event): void {
    this.reqId.set((e.target as HTMLSelectElement).value || null);
    this.elegidaManual.set(null);
    this.justificacion.set('');
  }
  base(e: Event): void { this.svc.fijarBase((e.target as HTMLSelectElement).value as BaseMenorValor); this.elegidaManual.set(null); }

  async seleccionar(): Promise<void> {
    this.mensaje.set(null);
    const id = this.reqId(), oferta = this.elegida();
    if (!id || !oferta) return;
    try {
      const r = await this.svc.seleccionar(id, oferta, this.justificacion());
      this.reqId.set(null);
      this.mensaje.set({ tipo: 'ok', texto: `${r.numero} pasa a ${etiquetaEstado(r.estado, !!r.cancelacion)}.` });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }
}
