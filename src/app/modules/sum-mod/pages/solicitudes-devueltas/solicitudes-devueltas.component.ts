import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ACTOR_NOMBRE } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { AprobacionService } from '../../services/aprobacion.service';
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
import { CrearSolicitudComponent } from '../crear-solicitud/crear-solicitud.component';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';

interface FilaDevuelta {
  req: Requerimiento;
  insumo: string;
  devueltoPor: string;
  fecha: string | null;
}

/**
 * FEATURE-029 Actualizar solicitudes devueltas (mnu_req_proc_dev). Lista BORRADOR con `devuelto`;
 * "Corregir" abre el formulario de CrearSolicitud en modo corrección dentro de esta misma pantalla
 * (el shell muestra un solo formulario a la vez) y "Reenviar" envía sin cambios (PROPUESTO).
 */
@Component({
  selector: 'app-solicitudes-devueltas',
  standalone: true,
  imports: [DatePipe, ExpedienteDrawerComponent, CrearSolicitudComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solicitudes-devueltas.component.html',
  styleUrl: '../../shared/estilos/pantalla.css'
})
export class SolicitudesDevueltasComponent {
  constructor() {
    // F5 ejecuta Actualizar mientras esta pantalla está activa (WI-013).
    injectAccionActualizar(() => this.actualizar());
  }

  private readonly reqs = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly exp = inject(ExpedienteService);
  private readonly catalogo = inject(CatalogoService);
  private readonly niveles = inject(AprobacionService);
  readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly corrigiendo = signal(false);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly procesando = signal(false);

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-01');

  readonly filas = computed<FilaDevuelta[]>(() => {
    const u = this.usuarios.actual();
    const eventos = this.traza.eventos();
    return this.reqs
      .lista()
      .filter((r) => r.estado === 'BORRADOR' && r.devuelto && this.exp.puedeVer(r, u.actor))
      .map((r) => {
        const ev = eventos.filter((e) => e.requerimientoId === r.id && e.evento === 'devolver').at(-1);
        const rol = r.nivelDevolucion ? this.niveles.configDe(r.nivelDevolucion)?.rol : undefined;
        const nombre = rol ? ACTOR_NOMBRE[rol as keyof typeof ACTOR_NOMBRE] ?? rol : '—';
        return {
          req: r,
          insumo: r.item.productoId ? this.catalogo.producto(r.item.productoId)?.nombre ?? '' : r.item.descripcionNuevo ?? '',
          devueltoPor: `${nombre}${r.nivelDevolucion ? ' (nivel ' + r.nivelDevolucion + ')' : ''}${ev ? ' — ' + ev.usuario : ''}`,
          fecha: ev?.fecha ?? null
        };
      });
  });

  /** Filtros y paginación de la lista (patrón de appqas). */
  readonly vista = new VistaLista(() => this.filas());

  corregir(id: string): void {
    this.mensaje.set(null);
    this.ctx.borradorFormulario.set(null);
    this.ctx.edicionId.set(id);
    this.corrigiendo.set(true);
  }

  volver(): void {
    this.ctx.edicionId.set(null);
    this.ctx.borradorFormulario.set(null);
    this.corrigiendo.set(false);
  }

  async reenviar(id: string): Promise<void> {
    this.mensaje.set(null);
    this.procesando.set(true);
    try {
      const res = this.reqs.enviar(id);
      await this.reqs.registrarFormulario(res.requerimiento, res.existencia);
      this.mensaje.set({ tipo: 'ok', texto: `${res.requerimiento.numero} reenviado. Estado: ${res.requerimiento.estado}.` });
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
