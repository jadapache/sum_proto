import { ACTORES_COMPRAS } from '../../../models/enums';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CatalogoService } from '../../../services/catalogo.service';
import { CotizacionService } from '../../../services/cotizacion.service';
import { ExpedienteService } from '../../../services/expediente.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';
import { resumenItems } from '../../../domain/items-requerimiento';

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
    @for (f of filas(); track f.req.id) {
      <div class="content-card tarjeta-req" data-testid="fila-rfq">
        <div class="req-cab">
          <button type="button" class="link titulo" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button>
          <span class="meta">{{ f.insumo }} · Cant. {{ f.req.items[0].cantidad }}</span>
          <span class="espacio"></span>
          <span class="chip">{{ f.tipo ?? 'Tipo de compra sin asignar' }}</span>
        </div>
        <div>
          <div class="etiqueta">Proveedores a invitar ({{ (elegidos()[f.req.id] ?? []).length }} seleccionados)</div>
          <div class="provs">
            @for (p of proveedores; track p.id) {
              <label class="prov" [class.sel]="(elegidos()[f.req.id] ?? []).includes(p.id)">
                <input type="checkbox" data-testid="chk-proveedor" [disabled]="!puedeActuar()"
                  [checked]="(elegidos()[f.req.id] ?? []).includes(p.id)" (change)="alternar(f.req.id, p.id)" />
                <span><span class="nom">{{ p.nombre }}</span><span class="det">NIT {{ p.nit }} · {{ p.correo }}</span></span>
              </label>
            }
          </div>
        </div>
        @if (puedeActuar()) {
          <div class="acciones">
            <button type="button" class="pri" data-testid="btn-enviar-rfq" (click)="enviar(f.req.id)">Enviar RFQ</button>
          </div>
        }
      </div>
    } @empty {
      <div class="content-card"><p class="vacio vacio-card" data-testid="sin-pendientes">No hay requerimientos aprobados pendientes de RFQ.</p></div>
    }
  `,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css']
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
  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));

  readonly filas = computed(() => {
    const actor = this.usuarios.actor();
    return this.reqs
      .activas()
      .filter((r) => r.etapa === 'VERIFICADO' && this.exp.puedeVer(r, actor))
      .map((r) => ({
        req: r,
        insumo: resumenItems(r, (id) => this.catalogo.producto(id)?.nombre),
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
