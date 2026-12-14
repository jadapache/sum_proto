import { AlertaComponent } from '../../../../shared/ui/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ACTORES_COMPRAS } from '../../models/enums';
import { CotizacionService } from '../../services/cotizacion.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { AgregarProveedoresModalComponent, OpcionProveedor } from '../../shared/cotizaciones/agregar-proveedores-modal.component';
import { DatoResumen, VisorPdfComponent } from '../../../../shared/ui/visor-pdf/visor-pdf.component';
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
  imports: [AlertaComponent, VisorPdfComponent, AgregarProveedoresModalComponent, RegistrarOfertaModalComponent, CuadroComparativoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cr-card" data-testid="cr-cabecera">
      <div class="cr-titulo cr-titulo--cab"><h3>Requerimiento {{ req()?.numero }}</h3></div>
      <div class="cr-cab-fila">
        <span class="cr-chip" data-testid="cr-estado-req">{{ estadoReq() }}</span>
        <button type="button" class="btn-sec cr-btn-ico cr-btn-exp" data-testid="ver-expediente" (click)="verExpediente()">Ver expediente</button>
        <button type="button" class="btn-sec cr-btn-ico" data-testid="volver-cotizaciones" (click)="volver()">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"></path></svg>
          Cerrar
        </button>
      </div>
    </section>
    @if (mensaje(); as m) { <app-alerta [tipo]="m.tipo === 'error' ? 'error' : 'ok'" data-testid="cr-mensaje">{{ m.texto }}</app-alerta> }

    <section class="cr-card" data-testid="seguimiento-rfq">
      <div class="cr-titulo">
        <h3>Seguimiento de solicitudes de cotización</h3>
        @if (puedeActuar()) {
          <div class="cr-botones">
            <button type="button" class="cr-btn" data-testid="agregar-proveedor" (click)="modal.set(true)">Agregar proveedor</button>
          </div>
        }
      </div>
      <table class="cr-tabla">
        <thead><tr><th>Proveedor</th><th>RFQ enviada</th><th>Vence</th><th>Estado</th><th class="cr-col-acc">Acciones</th></tr></thead>
        <tbody>
          @for (f of filas(); track f.proveedor.id) {
            <tr data-testid="cr-proveedor">
              <td>{{ f.proveedor.nombre }}</td><td>{{ f.enviada }}</td><td>{{ f.vence }}</td>
              <td data-testid="cr-estado" [class]="'cr-est cr-est--' + f.estado">{{ f.texto }}</td>
              <td class="cr-col-acc"><div class="cr-acciones">
                @if (f.estado !== 'POR_ENVIAR') { <button type="button" class="cr-btn cr-btn--fila" data-testid="ver-pdf-rfq" (click)="verPdf(f.proveedor)">Ver PDF</button> }
                @if (puedeActuar()) {
                  @if (f.estado === 'POR_ENVIAR') {
                    <ng-container>
                      <button type="button" class="cr-btn cr-pri cr-btn--fila" data-testid="enviar-rfq" (click)="enviar(f.proveedor.id)">Enviar RFQ</button>
                      <button type="button" class="cr-icono-quitar" data-testid="quitar-proveedor" title="Quitar proveedor" aria-label="Quitar proveedor" (click)="quitar(f.proveedor.id)">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                      </button>
                    </ng-container>
                  }
                  @else if (f.estado !== 'RESPONDIO') {
                    <ng-container>
                      <button type="button" class="cr-btn cr-btn--fila" data-testid="recordatorio" (click)="recordar(f.proveedor.id)">Enviar recordatorio</button>
                      @if (recibeOfertas()) { <button type="button" class="cr-btn cr-btn--fila" data-testid="registrar-oferta" (click)="ofertaDe.set(f.proveedor)">Registrar oferta</button> }
                    </ng-container>
                  }
                }
              </div></td>
            </tr>
          } @empty { <tr><td colspan="5" class="cr-vacio" data-testid="cr-sin-proveedores">Aún no hay proveedores. Usa «Agregar proveedor».</td></tr> }
        </tbody>
      </table>
    </section>

    <app-cuadro-comparativo />
    @if (visor(); as v) { <app-visor-pdf titulo="Cotización de insumos" [resumen]="v.resumen" [bytes]="v.bytes" (cerrar)="cerrarVisor()" /> }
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
    .cr-msg { padding: 10px 14px; border-radius: 12px; background: #ecfdf5; color: #065f46; font-size: 13px; margin-bottom: 12px; } .cr-msg--error { background: #fef2f2; color: #991b1b; }
    .cr-card { background: #fff; border: 1px solid #dee1e4; border-radius: 20px; padding: 16px 18px; margin-bottom: 16px; }
    .cr-titulo { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; } .cr-titulo h3 { margin: 0; font-size: 15px; }
    .cr-botones { display: flex; gap: 8px; }
    .cr-titulo--cab { padding-bottom: 12px; border-bottom: 1px solid #eef0f2; }
    .cr-cab-fila { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .cr-chip { display: inline-block; padding: 5px 14px; border-radius: 12px; font-size: 13.5px; font-weight: 600; background: #d7e5f2; color: #094e95; white-space: nowrap; }
    .cr-btn-ico { display: inline-flex; align-items: center; gap: 8px; }
    .cr-btn-exp { margin-left: auto; }
    .cr-btn { height: 34px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .cr-pri { background: #226cb6; border-color: #226cb6; color: #fff; } .cr-btn:disabled { opacity: .5; cursor: default; }
    .cr-tabla { width: 100%; border-collapse: collapse; font-size: 12px; } .cr-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; }
    .cr-tabla td { padding: 8px; border-bottom: 1px solid #eceef0; } .cr-vacio { color: #6b7480; text-align: center; }
    .cr-btn--fila { height: 28px; padding: 0 12px; font-size: 12px; white-space: nowrap; }
    .cr-icono-quitar { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 1px solid #dee1e4; border-radius: 8px; background: #fff; color: #991b1b; cursor: pointer; }
    .cr-icono-quitar:hover { background: #fef2f2; border-color: #fecaca; }
    .cr-link { border: 0; background: none; color: #226cb6; font: inherit; cursor: pointer; padding: 0; }
    .cr-acciones { display: flex; align-items: center; gap: 14px; white-space: nowrap; }
    .cr-col-acc { width: 1%; white-space: nowrap; }
    .cr-acciones .cr-link { white-space: nowrap; }
    .cr-est--RESPONDIO { color: #166534; font-weight: 600; } .cr-est--VENCIDA { color: #b91c1c; font-weight: 600; } .cr-est--SIN_RESPUESTA { color: #92400e; } .cr-est--POR_ENVIAR { color: #6b7480; }
  `
})
export class CotizacionRequerimientoComponent {
  /** PDF de la «Cotización de insumos» enviada a un proveedor, abierto en un visor. */
  readonly visor = signal<{ resumen: DatoResumen[]; bytes: Uint8Array | ArrayBuffer } | null>(null);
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
      const rfq = this.cot.rfqDe(r.id);
      this.visor.set({
        bytes,
        resumen: [
          { etiqueta: 'Número', valor: String(rfq?.numeros[p.id] ?? '') }, { etiqueta: 'Fecha', valor: rfq ? fecha(rfq.fechaEnvio) : '' },
          { etiqueta: 'Proveedor', valor: p.nombre }, { etiqueta: 'Solicitud', valor: r.numero }
        ]
      });
    } catch (e) {
      this.mensaje.set({ tipo: 'error', texto: e instanceof ServicioError ? e.message : 'No se pudo abrir el PDF.' });
    }
  }
  cerrarVisor(): void { this.visor.set(null); }
  /** Estado de las solicitudes de cotización del requerimiento (el mismo texto de la lista). */
  readonly estadoReq = computed(() => {
    const r = this.req();
    const rfq = r ? this.cot.rfqDe(r.id) : undefined;
    return r && rfq ? `${this.cot.ofertasDe(r.id).length} de ${rfq.proveedorIds.length} recibidas` : 'RFQ sin enviar';
  });
  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  /** Se agregan proveedores y se envía la RFQ solo mientras está Verificado (sin RFQ enviada). */
  readonly editable = computed(() => this.req()?.etapa === 'VERIFICADO' && !this.req()?.cancelacion);

  readonly yaAgregados = computed(() => {
    const r = this.req();
    return r ? [...new Set([...(this.cot.rfqs().find((x) => x.requerimientoId === r.id)?.proveedorIds ?? []), ...this.cot.borradorDe(r.id)])] : [];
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

  /** Abre el expediente del requerimiento (con los insumos solicitados) sin salir del espacio de cotización. */
  verExpediente(): void { const r = this.req(); if (r) this.ctx.abrirExpediente(r.id); }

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

  /** Envía la RFQ solo a ese proveedor; la primera vez el requerimiento pasa a En cotización. */
  async enviar(proveedorId: number): Promise<void> {
    await this.ejecutar(() => this.cot.enviarRfq(this.req()!.id, [proveedorId]), 'RFQ enviada (correo simulado).');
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
