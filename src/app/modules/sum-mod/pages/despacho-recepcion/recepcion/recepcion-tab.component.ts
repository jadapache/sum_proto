import { AlertaComponent } from '../../../../../shared/ui/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DropdownComponent } from '../../../../../shared/ui/dropdown/dropdown.component';
import { CampoFechaComponent } from '../../../../../shared/ui/filtros/campo-fecha.component';
import { OrdenCompraService } from '../../../services/orden-compra.service';
import { RecepcionService } from '../../../services/recepcion.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';

/**
 * Pestaña Recepción (FEATURE-023/024): Bodega registra cantidad, lote y vencimiento contra la OC enviada.
 * Total → CERRADO; parcial → RECEPCION_PARCIAL (Q-020 PROPUESTO) y se admiten recepciones posteriores.
 */
import { EstadoFlujoPipe } from '../../../shared/estado-flujo.pipe';
import { etiquetaEstado } from '../../../domain/migracion-estados';

@Component({
  selector: 'app-recepcion-tab',
  standalone: true,
  imports: [AlertaComponent, CampoFechaComponent, DropdownComponent, EstadoFlujoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-pila' },
  styleUrls: ['../../../shared/estilos/pantalla.css', '../../cotizaciones/cotizaciones.css'],
  template: `
    @if (mensaje(); as m) {
      <app-alerta [tipo]="m.tipo === 'error' ? 'error' : 'ok'" data-testid="mensaje-recepcion">{{ m.texto }}</app-alerta>
    }
    @if (!puedeActuar()) { <app-alerta tipo="aviso" data-testid="aviso-rol">No cuentas con los permisos suficientes.</app-alerta> }

    @for (f of filas(); track f.req.id) {
      <div class="content-card tarjeta-req" data-testid="fila-recepcion">
        <div class="req-cab">
          <button type="button" class="link titulo" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button>
          <span class="meta">{{ f.ocNumero }} · {{ f.insumo }}</span>
          <span class="espacio"></span>
          <span class="chip" data-testid="estado-recepcion" [title]="f.req.etapa">{{ f.req | estadoFlujo }}</span>
        </div>
        <dl>
          <dt>Ordenado</dt><dd data-testid="ordenado">{{ f.ordenado }}</dd>
          <dt>Recibido</dt><dd data-testid="recibido">{{ f.recibido }}</dd>
          <dt>Pendiente</dt><dd data-testid="pendiente">{{ f.pendiente }}</dd>
        </dl>
        @if (f.lineas.length > 1) {
          <table class="data-table" data-testid="tabla-lineas-oc">
            <thead><tr><th>Insumo</th><th class="n-num">Ordenado</th><th class="n-num">Recibido</th><th class="n-num">Pendiente</th></tr></thead>
            <tbody>
              @for (l of f.lineas; track l.indice) {
                <tr data-testid="fila-linea-oc"><td>{{ l.insumo }}</td><td class="n-num">{{ l.ordenado }}</td><td class="n-num">{{ l.recibido }}</td><td class="n-num">{{ l.pendiente }}</td></tr>
              }
            </tbody>
          </table>
        }
        @if (puedeActuar()) {
          <div class="form-oferta" style="margin-top:0;padding-top:12px">
            @if (f.lineas.length > 1) {
              <app-dropdown etiqueta="Insumo" [requerido]="true" testid="in-linea" [opciones]="f.opcionesLinea" [valor]="f.linea.indice" (valorChange)="elegirLinea(f.req.id, $event)" />
            }
            <label class="campo"><span>Cantidad recibida <span class="req" aria-hidden="true">*</span></span><input data-testid="in-cant-rec" type="number" min="1" [value]="f.linea.pendiente" (input)="set(f.req.id, 'cantidad', $event)" /></label>
            <label class="campo"><span>Lote <span class="req" aria-hidden="true">*</span></span><input data-testid="in-lote" (input)="set(f.req.id, 'lote', $event)" /></label>
            <app-campo-fecha class="ancho2" etiqueta="Vencimiento" testid="in-venc" [value]="form()[f.req.id]?.['vencimiento'] ?? ''" (valueChange)="setValor(f.req.id, 'vencimiento', $event)" />
            <div class="acciones-form"><button type="button" class="pri" data-testid="btn-recibir" [disabled]="procesando()" (click)="recibir(f.req.id, f.linea.indice, f.linea.pendiente)">Registrar recepción</button></div>
          </div>
        }
      </div>
    } @empty {
      <div class="content-card"><p class="vacio vacio-card" data-testid="sin-recepcion">No hay órdenes de compra pendientes de recepción.</p></div>
    }

    @if (historial().length) {
      <div class="content-card">
        <h3 class="card-title">Recepciones registradas</h3>
        <table class="data-table" data-testid="tabla-recepciones">
          <thead><tr><th>OC</th><th class="n-num">Cantidad</th><th>Lote</th><th>Vencimiento</th><th class="n-num">Acumulado</th></tr></thead>
          <tbody>
            @for (h of historial(); track h.id) {
              <tr data-testid="fila-historial"><td>{{ h.ocNumero }}</td><td class="n-num">{{ h.cantidad }}</td><td>{{ h.lote }}</td><td>{{ h.vencimiento }}</td><td class="n-num">{{ h.acumulado }} / {{ h.cantidadOC }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    }
  `
})
export class RecepcionTabComponent {
  readonly svc = inject(RecepcionService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly procesando = signal(false);
  private readonly form = signal<Record<string, Record<string, string>>>({});

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-02');
  readonly historial = computed(() => this.svc.recepciones());
  readonly filas = computed(() => {
    this.svc.recepciones(); this.ordenes.ordenes();
    // WI-041: el requerimiento elegido con «Recibir mercancía» va primero.
    const elegido = this.ctx.recepcionRequerimientoId();
    const pendientes = [...this.svc.pendientes()].sort((a, b) => Number(b.id === elegido) - Number(a.id === elegido));
    return pendientes.map((req) => {
      const oc = this.ordenes.ordenDe(req.id);
      const lineas = this.svc.lineasDe(req.id);
      // Línea elegida en el formulario; por omisión, la primera con saldo pendiente.
      const elegida = Number(this.form()[req.id]?.['linea'] ?? lineas.find((l) => l.pendiente > 0)?.indice ?? 0);
      return {
        req, ocNumero: oc?.numero ?? '—', insumo: oc?.insumo ?? '', ordenado: oc?.cantidad ?? 0,
        recibido: this.svc.recibido(req.id), pendiente: this.svc.pendiente(req.id),
        lineas, opcionesLinea: lineas.map((l) => ({ valor: l.indice, etiqueta: `${l.insumo} (pendiente ${l.pendiente})`, deshabilitada: l.pendiente === 0 })), linea: lineas[elegida] ?? { indice: 0, pendiente: this.svc.pendiente(req.id) }
      };
    });
  });

  setValor(id: string, campo: string, v: string): void {
    this.form.update((m) => ({ ...m, [id]: { ...m[id], [campo]: v } }));
  }

  elegirLinea(id: string, v: string): void {
    // Al cambiar de insumo se descarta la cantidad escrita para el anterior.
    this.form.update((m) => ({ ...m, [id]: { linea: v } }));
  }

  set(id: string, campo: string, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    // Al cambiar de insumo se descarta la cantidad escrita para el anterior.
    this.form.update((m) => ({ ...m, [id]: campo === 'linea' ? { linea: v } : { ...m[id], [campo]: v } }));
  }

  async recibir(id: string, linea: number, pendiente: number): Promise<void> {
    this.mensaje.set(null);
    const f = this.form()[id] ?? {};
    this.procesando.set(true);
    try {
      const r = await this.svc.recibir(id, {
        lineaIndex: this.svc.lineasDe(id).length > 1 ? linea : undefined,
        cantidad: f['cantidad'] === undefined ? pendiente : Number(f['cantidad']), lote: f['lote'] ?? '', vencimiento: f['vencimiento'] ?? ''
      });
      this.mensaje.set({
        tipo: 'ok',
        texto: r.requerimiento.etapa === 'CERRADO'
          ? `Recepción total: ${r.requerimiento.numero} queda CERRADO.`
          : `Recepción parcial registrada: ${r.recepcion.acumulado} de ${r.recepcion.cantidadOC}. Estado: ${etiquetaEstado(r.requerimiento.estado, !!r.requerimiento.cancelacion)}.`
      });
      this.form.update((m) => { const { [id]: _quitar, ...resto } = m; return resto; });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: e.message });
    } finally {
      this.procesando.set(false);
    }
  }
}
