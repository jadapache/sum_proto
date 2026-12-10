import { AlertaComponent } from '../../shared/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ACTORES_COMPRAS } from '../../models/enums';
import { CotizacionService } from '../../services/cotizacion.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { AgregarProveedoresModalComponent, OpcionProveedor } from '../../shared/cotizaciones/agregar-proveedores-modal.component';
import { CuadroComparativoComponent } from './comparativo/cuadro-comparativo.component';
import { RegistrarOfertaModalComponent } from './ofertas/registrar-oferta-modal.component';

const fecha = (iso: string) => iso.slice(0, 10);

/**
 * Espacio de un requerimiento en Cotizaciones (WI-038, tablero Cotizacion): seguimiento de las solicitudes de cotización
 * por proveedor, con «Agregar proveedor» y «Enviar RFQ», y el cuadro comparativo con los proveedores que respondieron.
 * WI-043 (D-16): la oferta de un proveedor invitado se registra con la acción «Registrar oferta» de su fila (modal).
 */
@Component({
  selector: 'app-cotizacion-requerimiento',
  standalone: true,
  imports: [AlertaComponent, AgregarProveedoresModalComponent, RegistrarOfertaModalComponent, CuadroComparativoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cr-cab">
      <button type="button" class="cr-volver" data-testid="volver-cotizaciones" (click)="volver()">← Volver a cotizaciones</button>
      <span class="cr-miga" data-testid="cr-miga">Suministros / Insumos / Cotizaciones / Requerimiento {{ req()?.numero }}</span>
    </div>
    @if (mensaje(); as m) { <app-alerta [tipo]="m.tipo === 'error' ? 'error' : 'ok'" data-testid="cr-mensaje">{{ m.texto }}</app-alerta> }

    <section class="cr-card" data-testid="seguimiento-rfq">
      <div class="cr-titulo">
        <h3>Seguimiento de solicitudes de cotización</h3>
        @if (puedeActuar()) {
          <div class="cr-botones">
            <button type="button" class="cr-btn" data-testid="agregar-proveedor" [disabled]="!editable()" (click)="modal.set(true)">Agregar proveedor</button>
            <button type="button" class="cr-btn cr-pri" data-testid="enviar-rfq" [disabled]="!editable()" (click)="enviar()">Enviar RFQ</button>
          </div>
        }
      </div>
      <table class="cr-tabla">
        <thead><tr><th>Proveedor</th><th>RFQ enviada</th><th>Vence</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>
          @for (f of filas(); track f.proveedor.id) {
            <tr data-testid="cr-proveedor">
              <td>{{ f.proveedor.nombre }}</td><td>{{ f.enviada }}</td><td>{{ f.vence }}</td>
              <td data-testid="cr-estado" [class]="'cr-est cr-est--' + f.estado">{{ f.texto }}</td>
              <td>
                @if (f.estado !== 'POR_ENVIAR') { <button type="button" class="cr-link" data-testid="ver-pdf-rfq" (click)="verPdf(f.proveedor)">Ver PDF</button> }
                @if (puedeActuar()) {
                  @if (f.estado === 'POR_ENVIAR') { <button type="button" class="cr-link" data-testid="quitar-proveedor" (click)="quitar(f.proveedor.id)">Quitar</button> }
                  @else if (f.estado !== 'RESPONDIO') {
                    <span class="cr-acciones">
                      <button type="button" class="cr-link" data-testid="recordatorio" (click)="recordar(f.proveedor.id)">Enviar recordatorio</button>
                      @if (recibeOfertas()) { <button type="button" class="cr-link" data-testid="registrar-oferta" (click)="ofertaDe.set(f.proveedor)">Registrar oferta</button> }
                    </span>
                  }
                }
              </td>
            </tr>
          } @empty { <tr><td colspan="5" class="cr-vacio" data-testid="cr-sin-proveedores">Aún no hay proveedores. Usa «Agregar proveedor».</td></tr> }
        </tbody>
      </table>
    </section>

    <app-cuadro-comparativo />
    @if (visor(); as v) {
      <div class="cr-fondo" data-testid="rfq-visor" (click)="cerrarVisor()">
        <div class="cr-visor" (click)="$event.stopPropagation()">
          <div class="cr-visor-top"><strong>{{ v.titulo }}</strong><button type="button" class="cr-btn" data-testid="rfq-visor-cerrar" (click)="cerrarVisor()">Cerrar</button></div>
          <iframe [src]="v.url" title="PDF de la cotización"></iframe>
        </div>
      </div>
    }
    @if (ofertaDe(); as p) {
      <app-registrar-oferta-modal [requerimientoId]="req()!.id" [proveedorId]="p.id" [proveedor]="p.nombre"
        (registrada)="ofertaRegistrada(p.nombre)" (cancelar)="ofertaDe.set(null)" />
    }

    @if (modal()) {
      <app-agregar-proveedores-modal [proveedores]="opciones()" [yaAgregados]="yaAgregados()" (confirmar)="agregar($event)" (cancelar)="modal.set(false)" />
    }
  `,
  styleUrls: ['../../shared/estilos/pantalla.css', './cotizaciones.css'],
  styles: `
    :host { display: block; }
    .cr-cab { display: flex; align-items: center; gap: 16px; margin-bottom: 12px; font-size: 13px; }
    .cr-volver { border: 0; background: none; color: #226cb6; font: inherit; font-weight: 500; cursor: pointer; padding: 0; } .cr-miga { color: #6b7480; }
    .cr-msg { padding: 10px 14px; border-radius: 12px; background: #ecfdf5; color: #065f46; font-size: 13px; margin-bottom: 12px; } .cr-msg--error { background: #fef2f2; color: #991b1b; }
    .cr-card { background: #fff; border: 1px solid #dee1e4; border-radius: 20px; padding: 16px 18px; margin-bottom: 16px; }
    .cr-titulo { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; } .cr-titulo h3 { margin: 0; font-size: 15px; }
    .cr-botones { display: flex; gap: 8px; }
    .cr-btn { height: 34px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .cr-pri { background: #226cb6; border-color: #226cb6; color: #fff; } .cr-btn:disabled { opacity: .5; cursor: default; }
    .cr-tabla { width: 100%; border-collapse: collapse; font-size: 12px; } .cr-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; }
    .cr-tabla td { padding: 8px; border-bottom: 1px solid #eceef0; } .cr-vacio { color: #6b7480; text-align: center; }
    .cr-link { border: 0; background: none; color: #226cb6; font: inherit; cursor: pointer; padding: 0; }
    .cr-acciones { display: inline-flex; gap: 14px; } td .cr-link + .cr-acciones { margin-left: 14px; }
    .cr-fondo { position: fixed; inset: 0; z-index: 1000; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; padding: 24px; }
    .cr-visor { display: flex; flex-direction: column; width: min(900px, 100%); height: 100%; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 16px 40px rgba(13, 21, 32, .3); }
    .cr-visor-top { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; border-bottom: 1px solid #dee1e4; }
    .cr-visor iframe { flex: 1; border: 0; }
    .cr-est--RESPONDIO { color: #166534; font-weight: 600; } .cr-est--VENCIDA { color: #b91c1c; font-weight: 600; } .cr-est--SIN_RESPUESTA { color: #92400e; } .cr-est--POR_ENVIAR { color: #6b7480; }
  `
})
export class CotizacionRequerimientoComponent implements OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  /** PDF de la «Cotización de insumos» enviada a un proveedor, abierto en un visor. */
  readonly visor = signal<{ titulo: string; url: SafeResourceUrl; crudo: string } | null>(null);
  private readonly cot = inject(CotizacionService);
  private readonly reqs = inject(RequerimientoService);
  private readonly usuarios = inject(UsuarioService);
  private readonly ctx = inject(RequerimientoContextService);

  readonly modal = signal(false);
  /** Proveedor cuya oferta se está registrando (modal «Registrar oferta»). */
  readonly ofertaDe = signal<{ id: number; nombre: string } | null>(null);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  readonly req = computed(() => {
    const id = this.ctx.cotizacionAbiertaId();
    return id ? this.reqs.lista().find((r) => r.id === id) ?? null : null;
  });
  async verPdf(p: { id: number; nombre: string }): Promise<void> {
    const r = this.req();
    if (!r) return;
    try {
      const bytes = await this.cot.pdfRfq(r.id, p.id);
      this.cerrarVisor();
      const crudo = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
      this.visor.set({ titulo: `Cotización de insumos ${r.numero} · ${p.nombre}`, url: this.sanitizer.bypassSecurityTrustResourceUrl(crudo), crudo });
    } catch (e) {
      this.mensaje.set({ tipo: 'error', texto: e instanceof ServicioError ? e.message : 'No se pudo abrir el PDF.' });
    }
  }
  cerrarVisor(): void {
    const v = this.visor();
    if (v) URL.revokeObjectURL(v.crudo);
    this.visor.set(null);
  }
  ngOnDestroy(): void { this.cerrarVisor(); }
  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  /** Se agregan proveedores y se envía la RFQ solo mientras está Verificado (sin RFQ enviada). */
  readonly editable = computed(() => this.req()?.etapa === 'VERIFICADO' && !this.req()?.cancelacion);

  readonly yaAgregados = computed(() => {
    const r = this.req();
    return r ? [...new Set([...this.cot.borradorDe(r.id), ...(this.cot.rfqs().find((x) => x.requerimientoId === r.id)?.proveedorIds ?? [])])] : [];
  });
  readonly opciones = computed<OpcionProveedor[]>(() => {
    this.cot.ofertas();
    return this.cot.proveedores().map((p) => ({ ...p, ultimaCotizacion: this.cot.ultimaCotizacion(p.id) }));
  });

  readonly filas = computed(() => {
    const r = this.req();
    if (!r) return [];
    this.cot.rfqs(); this.cot.ofertas(); this.cot.borradores();
    const rfq = this.cot.rfqDe(r.id);
    const venc = this.cot.vencimiento(r.id);
    return this.yaAgregados().map((id) => {
      const proveedor = this.cot.proveedor(id)!;
      const e = this.cot.estadoProveedor(r.id, id);
      const texto = e.estado === 'RESPONDIO' ? 'Respondió' : e.estado === 'VENCIDA' ? 'Vencida sin respuesta'
        : e.estado === 'SIN_RESPUESTA' ? `Sin respuesta · vence en ${e.diasRestantes} ${e.diasRestantes === 1 ? 'día' : 'días'}` : 'Por enviar';
      return { proveedor, estado: e.estado, texto, enviada: e.estado === 'POR_ENVIAR' || !rfq ? '—' : fecha(rfq.fechaEnvio), vence: e.estado === 'POR_ENVIAR' || !venc ? '—' : fecha(venc) };
    });
  });

  /** Las ofertas se registran mientras la RFQ está enviada y abierta (En cotización). */
  readonly recibeOfertas = computed(() => this.req()?.etapa === 'EN_COTIZACION' && !this.req()?.cancelacion);

  volver(): void { this.ctx.cotizacionAbiertaId.set(null); }

  ofertaRegistrada(proveedor: string): void {
    this.ofertaDe.set(null);
    this.mensaje.set({ tipo: 'ok', texto: `Oferta de ${proveedor} registrada.` });
  }

  agregar(ids: number[]): void {
    this.ejecutar(() => this.cot.agregarProveedores(this.req()!.id, ids));
    this.modal.set(false);
  }
  quitar(id: number): void { this.ejecutar(() => this.cot.quitarProveedor(this.req()!.id, id)); }
  recordar(id: number): void { this.ejecutar(() => this.cot.recordar(this.req()!.id, id), 'Recordatorio enviado (correo simulado).'); }

  async enviar(): Promise<void> {
    await this.ejecutar(() => this.cot.enviarRfq(this.req()!.id, this.cot.borradorDe(this.req()!.id)), 'RFQ enviada (correo simulado). El requerimiento pasa a En cotización.');
  }

  private async ejecutar(fn: () => unknown, ok = ''): Promise<void> {
    this.mensaje.set(null);
    try {
      await fn();
      if (ok) this.mensaje.set({ tipo: 'ok', texto: ok });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: e.message });
    }
  }
}
