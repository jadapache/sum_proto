import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { CaminoRevision, ConfirmacionServicio, RevisionService, TipoValidacion } from '../../services/revision.service';
import { ServicioError } from '../../services/servicio-error';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { FiltrosListaComponent } from '../../shared/lista/filtros-lista.component';
import { VistaLista } from '../../shared/lista/vista-lista';
import { ItemsSolicitudComponent } from '../../shared/items-solicitud/items-solicitud.component';
import { cantidadTotal, resumenItems } from '../../domain/items-requerimiento';

/**
 * Solicitudes por verificar (D-014, mnu_sum_proc_soli_spen). El Auxiliar/Profesional Junior y la Coord. de
 * Planeación e Insumos Médicos validan existencias u homólogo; Compras registra la confirmación del servicio y
 * decide la salida: existencias (Recibido), homólogo (Enviado) o cotización.
 */
@Component({
  selector: 'app-revision-solicitudes',
  standalone: true,
  imports: [ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent, ItemsSolicitudComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './revision-solicitudes.component.html',
  styleUrl: '../../shared/estilos/pantalla.css'
})
export class RevisionSolicitudesComponent {
  constructor() {
    injectAccionActualizar(() => this.actualizar());
  }

  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly revision = inject(RevisionService);
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);
  readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly seleccionId = signal<string | null>(null);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly medio = signal<ConfirmacionServicio['medio']>('WHATSAPP');
  readonly nota = signal('');

  readonly actor = this.usuarios.actor;
  readonly puedeValidar = computed(() => ['ACT-05', 'ACT-10', 'ACT-11'].includes(this.actor()));
  readonly puedeCerrar = computed(() => ['ACT-05', 'ACT-10'].includes(this.actor()));

  readonly filas = computed(() => {
    this.revision.registros();
    return this.revision.enRevision().map((r) => ({
      req: r,
      insumo: resumenItems(r, (id) => this.catalogo.producto(id)?.nombre),
      servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? ''
    }));
  });
  readonly vista = new VistaLista(() => this.filas());
  readonly cantidadSolicitada = cantidadTotal;

  readonly seleccion = computed<Requerimiento | null>(() => this.filas().find((f) => f.req.id === this.seleccionId())?.req ?? null);

  /** Estado de cada validación y de la confirmación del servicio para la solicitud elegida. */
  readonly detalle = computed(() => {
    const r = this.seleccion();
    if (!r) return null;
    const reg = this.revision.registroDe(r.id);
    return {
      existenciaSede: r.items.reduce((a, i) => a + (i.productoId ? this.inventario.existenciaTotal(i.productoId, r.sedeId) : 0), 0),
      existencia: this.revision.estado(r.id, 'EXISTENCIA'),
      homologo: this.revision.estado(r.id, 'HOMOLOGO'),
      confirmacion: reg.confirmacionServicio
    };
  });

  seleccionar(id: string): void {
    this.seleccionId.set(id);
    this.mensaje.set(null);
  }

  validar(tipo: TipoValidacion, disponible: boolean): void {
    this.ejecutar((r) => {
      this.revision.validar(r.id, tipo, disponible);
      return `Validación de ${tipo === 'EXISTENCIA' ? 'existencia' : 'homólogo'} registrada.`;
    });
  }

  confirmarServicio(): void {
    this.ejecutar((r) => {
      this.revision.confirmarServicio(r.id, this.medio(), this.nota());
      this.nota.set('');
      return 'Confirmación del servicio registrada.';
    });
  }

  cerrar(camino: CaminoRevision): void {
    this.ejecutar((r) => {
      const n = this.revision.cerrar(r.id, camino);
      if (camino === 'COTIZACION') {
        return `${r.numero}: queda Verificada. Envía la RFQ en Cotizaciones.`;
      }
      this.seleccionId.set(null);
      return `${n.numero}: revisión cerrada por ${camino === 'EXISTENCIA' ? 'existencias' : 'homólogo'}.`;
    });
  }

  onNota(e: Event): void {
    this.nota.set((e.target as HTMLTextAreaElement).value);
  }

  onMedio(e: Event): void {
    this.medio.set((e.target as HTMLSelectElement).value as ConfirmacionServicio['medio']);
  }

  abrirExpediente(id: string): void {
    this.ctx.abrirExpediente(id);
  }

  actualizar(): void {
    this.reqs.recargar();
    this.traza.recargar();
  }

  private ejecutar(accion: (r: Requerimiento) => string): void {
    const r = this.seleccion();
    if (!r) return;
    try {
      this.mensaje.set({ tipo: 'ok', texto: accion(r) });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: e.message });
    }
  }
}
