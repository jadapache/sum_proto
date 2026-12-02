import { ACTORES_COMPRAS } from '../../models/enums';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CatalogoService } from '../../services/catalogo.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { ServicioError } from '../../services/servicio-error';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { FiltrosListaComponent } from '../../shared/lista/filtros-lista.component';
import { VistaLista } from '../../shared/lista/vista-lista';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { resumenItems } from '../../domain/items-requerimiento';

/**
 * FEATURE-028 Tipo de compra (mnu_req_proc_tic). Lista APROBADO sin tipo; Compras asigna uno del
 * catálogo PROVISIONAL (Q-031 abierta). El tipo es obligatorio antes de la RFQ (RULE-030).
 */
@Component({
  selector: 'app-tipo-compra',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tipo-compra.component.html',
  styleUrl: '../../shared/estilos/pantalla.css'
})
export class TipoCompraComponent {
  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly exp = inject(ExpedienteService);
  private readonly catalogo = inject(CatalogoService);
  readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly tipos = this.catalogo.tiposCompra();
  readonly elegido = signal<Record<string, number>>({});
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly filas = computed(() => {
    const actor = this.usuarios.actor();
    return this.reqs
      .activas()
      .filter((r) => r.etapa === 'APROBADO' && r.tipoCompraId == null && this.exp.puedeVer(r, actor))
      .map((r) => ({
        req: r,
        insumo: resumenItems(r, (id) => this.catalogo.producto(id)?.nombre),
        servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? ''
      }));
  });

  /** Filtros y paginación de la lista (patrón de appqas). */
  readonly vista = new VistaLista(() => this.filas());

  onElegir(id: string, e: Event): void {
    const v = Number((e.target as HTMLSelectElement).value);
    this.elegido.update((m) => ({ ...m, [id]: v }));
  }

  guardar(id: string): void {
    this.mensaje.set(null);
    const tipoId = this.elegido()[id];
    if (!tipoId) {
      this.mensaje.set({ tipo: 'error', texto: 'Selecciona un tipo de compra.' });
      return;
    }
    try {
      const r = this.reqs.asignarTipoCompra(id, tipoId);
      this.mensaje.set({ tipo: 'ok', texto: `${r.numero}: tipo de compra asignado. Ya puede enviarse la RFQ.` });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: e.message });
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
