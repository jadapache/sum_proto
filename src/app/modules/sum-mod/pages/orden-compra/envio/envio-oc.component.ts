import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CorreoOutboxService } from '../../../services/correo-outbox.service';
import { EnvioOcService } from '../../../services/envio-oc.service';
import { OrdenCompraService } from '../../../services/orden-compra.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';

/**
 * Envío de la OC (FEATURE-021/022): PDF en el expediente, envío simulado con hasta 3 reintentos y reenvío
 * manual desde ERROR_ENVIO. El fallo de envío se puede inyectar para la demostración (Q-019 abierta).
 */
import { EstadoFlujoPipe } from '../../../shared/estado-flujo.pipe';

@Component({
  selector: 'app-envio-oc',
  standalone: true,
  imports: [EstadoFlujoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../../cotizaciones/cotizaciones.css'],
  template: `
    <div class="content-card" data-testid="bloque-envio">
      <div class="req-cab">
        <h3 class="card-title" style="margin:0">Envío de órdenes de compra</h3>
        <span class="espacio"></span>
        @if (puedeActuar()) {
          <label class="prov" style="padding:6px 10px">
            <input type="checkbox" data-testid="chk-fallo" [checked]="fallo()" (change)="alternarFallo()" />
            <span><span class="nom">Simular fallo de envío</span><span class="det">Los {{ svc.maxIntentos }} intentos fallarán</span></span>
          </label>
        }
      </div>
      @if (mensaje(); as m) {
        <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-envio">{{ m.texto }}</div>
      }
      @if (filas().length) {
        <table class="data-table" data-testid="tabla-envio">
          <thead><tr><th>OC</th><th>REQ-ID</th><th>Estado</th><th class="n-num">Intentos</th><th>Detalle</th><th></th></tr></thead>
          <tbody>
            @for (f of filas(); track f.req.id) {
              <tr data-testid="fila-envio">
                <td>{{ f.numero }}</td>
                <td><button type="button" class="link" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button></td>
                <td><span class="chip" data-testid="estado-envio">[title]="f.req.estado">{{ f.req.estado | estadoFlujo }}</span></td>
                <td class="n-num">{{ f.intentos ?? '—' }}</td>
                <td>{{ f.detalle }}</td>
                <td>
                  @if (puedeActuar() && f.req.estado === 'OC_EMITIDA') { <button type="button" class="pri" data-testid="btn-enviar" [disabled]="enviando()" (click)="enviar(f.req.id)">Enviar</button> }
                  @if (puedeActuar() && f.req.estado === 'ERROR_ENVIO') { <button type="button" class="pri" data-testid="btn-reenviar" [disabled]="enviando()" (click)="reenviar(f.req.id)">Reenviar</button> }
                </td>
              </tr>
            }
          </tbody>
        </table>
        <p class="vacio" data-testid="total-correos">Correos simulados en el outbox: {{ correos() }}</p>
      } @else {
        <p class="vacio" data-testid="sin-envios">Aún no hay órdenes emitidas por enviar.</p>
      }
    </div>
  `
})
export class EnvioOcComponent {
  readonly svc = inject(EnvioOcService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly outbox = inject(CorreoOutboxService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly enviando = signal(false);
  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-05');
  readonly fallo = computed(() => this.svc.fallosInyectados() > 0);
  readonly correos = computed(() => this.outbox.correos().filter((c) => c.asunto.startsWith('Orden de compra')).length);
  readonly filas = computed(() => {
    this.svc.envios(); this.ordenes.ordenes();
    return this.svc.seguimiento().map((req) => {
      const envio = this.svc.envioDe(req.id);
      return {
        req, numero: this.ordenes.ordenDe(req.id)?.numero ?? '—', intentos: envio?.intentos,
        detalle: req.estado === 'ERROR_ENVIO' ? envio?.ultimoError ?? '' : req.estado === 'OC_ENVIADA' ? 'Enviada al proveedor (simulado)' : 'Pendiente de envío'
      };
    });
  });

  alternarFallo(): void { this.svc.inyectarFallos(this.fallo() ? 0 : Infinity); }

  enviar(id: string): Promise<void> { return this.ejecutar(() => this.svc.enviar(id)); }
  reenviar(id: string): Promise<void> { return this.ejecutar(() => this.svc.reenviar(id)); }

  private async ejecutar(accion: () => Promise<{ estado: 'ENVIADO' | 'ERROR'; intentos: number; ocNumero: string }>): Promise<void> {
    this.mensaje.set(null);
    this.enviando.set(true);
    try {
      const e = await accion();
      this.mensaje.set(e.estado === 'ENVIADO'
        ? { tipo: 'ok', texto: `OC ${e.ocNumero} enviada al proveedor (simulado) en ${e.intentos} intento(s).` }
        : { tipo: 'error', texto: `OC ${e.ocNumero}: envío fallido tras ${e.intentos} intentos. Puedes reenviarla manualmente.` });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    } finally {
      this.enviando.set(false);
    }
  }
}
