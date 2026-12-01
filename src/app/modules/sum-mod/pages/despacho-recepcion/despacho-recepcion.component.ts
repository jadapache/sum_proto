import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CatalogoService } from '../../services/catalogo.service';
import { DespachoService } from '../../services/despacho.service';
import { ExpedienteService } from '../../services/expediente.service';
import { InventarioService } from '../../services/inventario.service';
import { RecepcionTabComponent } from './recepcion/recepcion-tab.component';
import { RecepcionService } from '../../services/recepcion.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ServicioError } from '../../services/servicio-error';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { FiltrosListaComponent } from '../../shared/lista/filtros-lista.component';
import { VistaLista } from '../../shared/lista/vista-lista';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { StockPanelComponent } from '../../shared/stock-panel/stock-panel.component';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';

/**
 * UI-L-04 Despacho (mnu_sum_proc_inve_tran, pestaña Despacho). La pestaña Recepción se agrega en
 * TASK-017. Despachar: solo Bodega (ACT-02), cantidad solicitada completa (TR-05).
 */
@Component({
  selector: 'app-despacho-recepcion',
  standalone: true,
  imports: [ExpedienteDrawerComponent, StockPanelComponent, RecepcionTabComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './despacho-recepcion.component.html',
  styleUrl: '../../shared/estilos/pantalla.css'
})
export class DespachoRecepcionComponent {
  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly despacho = inject(DespachoService);
  private readonly inventario = inject(InventarioService);
  private readonly exp = inject(ExpedienteService);
  private readonly catalogo = inject(CatalogoService);
  private readonly recepcion = inject(RecepcionService);
  readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly pestana = signal<'despacho' | 'recepcion'>('despacho');
  readonly porRecibir = computed(() => this.recepcion.pendientes().length);
  readonly seleccionId = signal<string | null>(null);
  readonly bodegaElegida = signal<string | null>(null);
  readonly cantidad = signal<number | null>(null);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly procesando = signal(false);

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-02');

  readonly filas = computed(() => {
    const actor = this.usuarios.actor();
    return this.reqs
      .lista()
      .filter((r) => r.estado === 'EN_DESPACHO' && this.exp.puedeVer(r, actor))
      .map((r) => ({
        req: r,
        insumo: r.item.productoId ? this.catalogo.producto(r.item.productoId)?.nombre ?? '' : '',
        servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? ''
      }));
  });

  /** Filtros y paginación de la lista (patrón de appqas). */
  readonly vista = new VistaLista(() => this.filas());
  readonly seleccionada = computed(() => this.filas().find((f) => f.req.id === this.seleccionId()) ?? null);
  readonly bodegas = computed(() => {
    const s = this.seleccionada();
    return s?.req.item.productoId ? this.inventario.stock(s.req.item.productoId, s.req.sedeId) : [];
  });
  /** Bodega por defecto: la primera con existencia suficiente. */
  readonly bodegaActual = computed(
    () => this.bodegaElegida() ?? this.bodegas().find((b) => b.existencia >= (this.seleccionada()?.req.item.cantidad ?? 0))?.bodegaId ?? this.bodegas()[0]?.bodegaId ?? ''
  );
  readonly cantidadActual = computed(() => this.cantidad() ?? this.seleccionada()?.req.item.cantidad ?? 0);

  seleccionar(id: string): void {
    this.seleccionId.set(id);
    this.bodegaElegida.set(null);
    this.cantidad.set(null);
    this.mensaje.set(null);
  }

  onBodega(e: Event): void {
    this.bodegaElegida.set((e.target as HTMLSelectElement).value);
  }

  onCantidad(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.cantidad.set(v === '' ? 0 : Number(v));
  }

  async despachar(): Promise<void> {
    const s = this.seleccionada();
    if (!s) return;
    this.mensaje.set(null);
    this.procesando.set(true);
    try {
      const r = await this.despacho.despachar(s.req.id, this.bodegaActual(), this.cantidadActual());
      this.mensaje.set({ tipo: 'ok', texto: `${r.numero} despachado. Estado: ${r.estado}.` });
      this.seleccionId.set(null);
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: e.message });
    } finally {
      this.procesando.set(false);
    }
  }

  abrirExpediente(id: string): void {
    this.ctx.abrirExpediente(id);
  }

  actualizar(): void {
    this.reqs.recargar();
    this.traza.recargar();
  }
}
