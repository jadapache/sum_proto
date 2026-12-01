import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CatalogoService } from '../../../services/catalogo.service';
import { CotizacionService } from '../../../services/cotizacion.service';
import { ExpedienteService } from '../../../services/expediente.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';

/** Pestaña RFQ (API-009): Compras selecciona proveedores y envía la RFQ de un requerimiento APROBADO. */
@Component({
  selector: 'app-rfq-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) {
      <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-rfq">{{ m.texto }}</div>
    }
    @if (!puedeActuar()) {
      <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: solo Compras envía la RFQ.</div>
    }
    <div class="content-card">
      @if (filas().length) {
        <table class="data-table" data-testid="tabla-rfq">
          <thead><tr><th>REQ-ID</th><th>Insumo</th><th>Tipo de compra</th><th>Proveedores</th><th></th></tr></thead>
          <tbody>
            @for (f of filas(); track f.req.id) {
              <tr data-testid="fila-rfq">
                <td><button type="button" class="link" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button></td>
                <td>{{ f.insumo }}</td>
                <td>{{ f.tipo ?? 'Sin asignar' }}</td>
                <td>
                  @for (p of proveedores; track p.id) {
                    <label class="chip">
                      <input type="checkbox" data-testid="chk-proveedor" [disabled]="!puedeActuar()"
                        [checked]="(elegidos()[f.req.id] ?? []).includes(p.id)" (change)="alternar(f.req.id, p.id)" />
                      {{ p.nombre }}
                    </label>
                  }
                </td>
                <td>@if (puedeActuar()) { <button type="button" class="pri" data-testid="btn-enviar-rfq" (click)="enviar(f.req.id)">Enviar RFQ</button> }</td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <p class="vacio vacio-card" data-testid="sin-pendientes">No hay requerimientos aprobados pendientes de RFQ.</p>
      }
    </div>
  `
})
export class RfqTabComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly cot = inject(CotizacionService);
  private readonly exp = inject(ExpedienteService);
  private readonly catalogo = inject(CatalogoService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly proveedores = this.cot.proveedores();
  readonly elegidos = signal<Record<string, number[]>>({});
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-05');

  readonly filas = computed(() => {
    const actor = this.usuarios.actor();
    return this.reqs
      .lista()
      .filter((r) => r.estado === 'APROBADO' && this.exp.puedeVer(r, actor))
      .map((r) => ({
        req: r,
        insumo: r.item.productoId ? this.catalogo.producto(r.item.productoId)?.nombre ?? '' : r.item.descripcionNuevo ?? '',
        tipo: this.catalogo.tiposCompra().find((t) => t.id === r.tipoCompraId)?.nombre ?? null
      }));
  });

  alternar(reqId: string, provId: number): void {
    this.elegidos.update((m) => {
      const act = m[reqId] ?? [];
      return { ...m, [reqId]: act.includes(provId) ? act.filter((x) => x !== provId) : [...act, provId] };
    });
  }

  async enviar(reqId: string): Promise<void> {
    this.mensaje.set(null);
    try {
      await this.cot.enviarRfq(reqId, this.elegidos()[reqId] ?? []);
      this.mensaje.set({ tipo: 'ok', texto: 'RFQ enviada (correo simulado). El requerimiento pasa a EN_COTIZACION.' });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }
}
