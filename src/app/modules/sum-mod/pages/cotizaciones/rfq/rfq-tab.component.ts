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
          <div class="chips-prov" data-testid="proveedores-elegidos">
            @for (p of seleccionados(f.req.id); track p.id) {
              <span class="chip-prov" data-testid="chip-proveedor">{{ p.nombre }}
                @if (puedeActuar()) { <button type="button" class="x" [attr.aria-label]="'Quitar ' + p.nombre" (click)="quitar(f.req.id, p.id)">×</button> }
              </span>
            } @empty { <span class="vacio">Aún no hay proveedores seleccionados.</span> }
          </div>
          @if (puedeActuar()) {
            <div class="selector-prov">
              <input type="text" autocomplete="off" data-testid="buscar-proveedor" placeholder="Buscar proveedor por nombre, NIT o correo"
                [value]="consulta()[f.req.id] ?? ''" (focus)="abierto.set(f.req.id)" (blur)="abierto.set(null)"
                (input)="buscar(f.req.id, $event)" (keydown.enter)="agregarPrimero(f.req.id); $event.preventDefault()" />
              @if (abierto() === f.req.id) {
                <div class="lista-prov" data-testid="lista-proveedores" (mousedown)="$event.preventDefault()">
                  @for (p of sugeridos(f.req.id); track p.id) {
                    <button type="button" class="opcion-prov" data-testid="opcion-proveedor" (click)="agregar(f.req.id, p.id)">
                      <span class="nom">{{ p.nombre }}</span><span class="det">NIT {{ p.nit }} · {{ p.correo }}</span>
                    </button>
                  } @empty { <p class="vacio" data-testid="sin-proveedores">Sin proveedores que coincidan.</p> }
                </div>
              }
            </div>
          }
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
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css'],
  styles: [`
    .chips-prov { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .chip-prov { display: inline-flex; align-items: center; gap: 6px; padding: 3px 4px 3px 10px; border: 1px solid #226cb6; background: #f6faff; border-radius: 14px; font-size: 12px; color: #24354e; }
    .chip-prov .x { border: 0; background: none; cursor: pointer; font-size: 14px; line-height: 1; color: #5e5e5e; padding: 0 4px; }
    .selector-prov { position: relative; max-width: 520px; }
    .selector-prov input { width: 100%; box-sizing: border-box; }
    .lista-prov { position: absolute; z-index: 30; left: 0; right: 0; top: 100%; max-height: 240px; overflow-y: auto; border: 1px solid #dee1e4; border-radius: 10px; background: #fff; box-shadow: 0 8px 24px rgba(15, 23, 42, .12); }
    .opcion-prov { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 7px 12px; cursor: pointer; }
    .opcion-prov:hover { background: #f1f5f9; }
    .opcion-prov .nom { display: block; font-size: 12px; font-weight: 600; color: #24354e; }
    .opcion-prov .det { font-size: 12px; color: #5e5e5e; }
  `]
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
  readonly consulta = signal<Record<string, string>>({});
  readonly abierto = signal<string | null>(null);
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

  seleccionados(reqId: string) {
    const ids = this.elegidos()[reqId] ?? [];
    return ids.map((id) => this.proveedores.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  }

  /** Autofiltro: sin tildes ni mayúsculas, por nombre, NIT o correo; no repite los ya elegidos. */
  sugeridos(reqId: string) {
    const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const q = norm((this.consulta()[reqId] ?? '').trim());
    const ya = this.elegidos()[reqId] ?? [];
    return this.proveedores.filter((p) => !ya.includes(p.id) && (!q || norm(`${p.nombre} ${p.nit} ${p.correo}`).includes(q)));
  }

  buscar(reqId: string, e: Event): void {
    this.consulta.update((m) => ({ ...m, [reqId]: (e.target as HTMLInputElement).value }));
  }

  agregar(reqId: string, provId: number): void {
    this.elegidos.update((m) => {
      const act = m[reqId] ?? [];
      return act.includes(provId) ? m : { ...m, [reqId]: [...act, provId] };
    });
    this.consulta.update((m) => ({ ...m, [reqId]: '' }));
  }

  agregarPrimero(reqId: string): void {
    const p = this.sugeridos(reqId)[0];
    if (p) this.agregar(reqId, p.id);
  }

  quitar(reqId: string, provId: number): void {
    this.elegidos.update((m) => ({ ...m, [reqId]: (m[reqId] ?? []).filter((x) => x !== provId) }));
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
