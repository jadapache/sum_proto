import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento, SedeId } from '../../models/enums';
import { FormSolicitud as FormState } from '../../models/form-solicitud';
import { Requerimiento } from '../../models/requerimiento.model';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { StockPanelComponent } from '../../shared/stock-panel/stock-panel.component';
import { CatalogoService } from '../../services/catalogo.service';
import { DatosRequerimiento, RequerimientoService, ResultadoEnvio } from '../../services/requerimiento.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';

/**
 * UI-L-02 Crear solicitud (FEATURE-001, FEATURE-002/003). Registrado en mnu_sum_proc_soli_soli
 * y mnu_req_proc_csl (D-003): un solo formulario. Modo corrección (FEATURE-029) vía
 * `RequerimientoContextService.edicionId`. Las reglas se validan también en el servicio.
 */
import { EstadoFlujoPipe } from '../../shared/estado-flujo.pipe';

@Component({
  selector: 'app-crear-solicitud',
  standalone: true,
  imports: [StockPanelComponent, ExpedienteDrawerComponent, EstadoFlujoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './crear-solicitud.component.html',
  styleUrl: './crear-solicitud.component.css'
})
export class CrearSolicitudComponent {
  private readonly svc = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  readonly contexto = inject(RequerimientoContextService);
  readonly usuarios = inject(UsuarioService);

  readonly ubicaciones = this.catalogo.ubicaciones();
  readonly prioridades = this.catalogo.prioridades();
  readonly presentaciones = this.catalogo.presentaciones();

  readonly form = signal<FormState>(this.formInicial());
  readonly errores = signal<string[]>([]);
  readonly mensaje = signal<{ tipo: 'error' | 'ok'; texto: string } | null>(null);
  readonly borradorId = signal<string | null>(null);
  readonly resultado = signal<ResultadoEnvio | null>(null);
  readonly devuelto = signal<{ motivo: string; nivel: number | null } | null>(null);

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-01');
  readonly sedeId = computed<SedeId>(
    () => this.ubicaciones.find((u) => u.id === this.form().ubicacionId)?.sedeId ?? 'HIC'
  );
  readonly resultadosBusqueda = computed(() => {
    const f = this.form();
    return !f.esNuevo && f.busqueda.trim() && !f.productoId ? this.catalogo.insumos(f.busqueda) : [];
  });
  readonly productoSeleccionado = computed(() => {
    const id = this.form().productoId;
    return id ? this.catalogo.producto(id) ?? null : null;
  });
  readonly enModoCorreccion = computed(() => !!this.contexto.edicionId());
  /** Bloquea el formulario tras enviar o si el estado ya no es BORRADOR. */
  readonly bloqueado = computed(() => !this.puedeActuar() || !!this.resultado());

  constructor() {
    this.restaurar();
    // Modo corrección: cargar el borrador devuelto cuando el contexto lo indique.
    effect(() => {
      const id = this.contexto.edicionId();
      untracked(() => (id ? this.cargar(id) : undefined));
    });
    // Precargar la ubicación del usuario (A14); se recalcula al cambiar de rol.
    effect(() => {
      const u = this.usuarios.actual();
      untracked(() => {
        if (u.ubicacionId && !this.borradorId() && !this.contexto.borradorFormulario()) this.set({ ubicacionId: u.ubicacionId }, false);
      });
    });
  }

  /** Cambia campos del formulario; los cambios del usuario se autoguardan (A22). */
  set(parcial: Partial<FormState>, autoguardar = true): void {
    this.form.update((f) => ({ ...f, ...parcial }));
    if (autoguardar) this.autoguardar();
  }

  /** Guarda el estado del formulario en el servicio de contexto para restaurarlo al volver. */
  private autoguardar(): void {
    if (this.resultado()) return;
    this.contexto.borradorFormulario.set({ form: this.form(), borradorId: this.borradorId() });
  }

  onTexto(campo: 'busqueda' | 'descripcionNuevo' | 'justificacion', e: Event): void {
    const v = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.set(campo === 'busqueda' ? { busqueda: v, productoId: null } : { [campo]: v });
  }

  onNumero(campo: 'ubicacionId' | 'prioridadId' | 'presentacionId', e: Event): void {
    this.set({ [campo]: Number((e.target as HTMLSelectElement).value) });
  }

  onCantidad(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.set({ cantidad: v === '' ? null : Number(v) });
  }

  onSelect(campo: 'origen' | 'modalidadConsumo' | 'impactoClinico', e: Event): void {
    this.set({ [campo]: (e.target as HTMLSelectElement).value } as Partial<FormState>);
  }

  onNuevo(e: Event): void {
    const nuevo = (e.target as HTMLInputElement).checked;
    this.set({ esNuevo: nuevo, productoId: null, busqueda: '', descripcionNuevo: '' });
  }

  elegirProducto(id: number): void {
    const p = this.catalogo.producto(id);
    if (!p) return;
    this.set({ productoId: p.id, busqueda: `${p.codigo} — ${p.nombre}`, presentacionId: p.presentacionId });
  }

  tieneError(campo: string): boolean {
    return this.errores().includes(campo);
  }

  guardarBorrador(): void {
    this.ejecutar(() => {
      this.guardar();
      this.mensaje.set({ tipo: 'ok', texto: `Borrador guardado (${this.svc.obtener(this.borradorId()!).numero}).` });
    });
  }

  async enviar(): Promise<void> {
    let res: ResultadoEnvio | null = null;
    this.ejecutar(() => {
      const id = this.guardar();
      res = this.svc.enviar(id);
    });
    if (!res) return;
    const r: ResultadoEnvio = res;
    this.resultado.set(r);
    this.devuelto.set(null);
    this.contexto.edicionId.set(null);
    this.contexto.borradorFormulario.set(null);
    this.mensaje.set({
      tipo: 'ok',
      texto: `${r.requerimiento.numero} enviado. Estado: ${r.requerimiento.estado}.`
    });
    await this.documentarEnvio(r.requerimiento, r.existencia);
  }

  cancelar(): void {
    this.ejecutar(() => {
      const id = this.borradorId();
      if (id) {
        const r = this.svc.cancelar(id);
        this.mensaje.set({ tipo: 'ok', texto: `${r.numero} cancelado.` });
      }
      this.reiniciar(false);
    });
  }

  nueva(): void {
    this.reiniciar(true);
  }

  // ---- internos ----

  /** Crea o actualiza el borrador; devuelve su id. */
  private guardar(): string {
    const datos = this.aDatos();
    const id = this.borradorId();
    const r = id ? this.svc.editar(id, datos) : this.svc.crear(datos);
    this.borradorId.set(r.id);
    this.autoguardar();
    return r.id;
  }

  private ejecutar(accion: () => void): void {
    this.errores.set([]);
    this.mensaje.set(null);
    try {
      accion();
    } catch (e) {
      if (e instanceof ServicioError) {
        this.errores.set(e.campos ?? []);
        this.mensaje.set({ tipo: 'error', texto: e.message });
      } else {
        throw e;
      }
    }
  }

  private aDatos(): DatosRequerimiento {
    const f = this.form();
    return {
      sedeId: this.sedeId(),
      ubicacionId: f.ubicacionId,
      prioridadId: f.prioridadId,
      origen: f.origen,
      justificacion: f.justificacion,
      impactoClinico: f.impactoClinico as ImpactoClinico,
      item: {
        productoId: f.esNuevo ? null : f.productoId,
        descripcionNuevo: f.esNuevo ? f.descripcionNuevo : null,
        presentacionId: f.presentacionId,
        cantidad: f.cantidad ?? 0,
        modalidadConsumo: f.modalidadConsumo as ModalidadConsumo
      }
    };
  }

  /** Restaura el formulario autoguardado al volver a la pantalla (si no hay corrección en curso). */
  private restaurar(): void {
    const g = this.contexto.borradorFormulario();
    if (!g || this.contexto.edicionId()) return;
    const vigente = g.borradorId && this.svc.lista().some((x) => x.id === g.borradorId && x.estado === 'BORRADOR');
    this.form.set(g.form);
    this.borradorId.set(vigente ? g.borradorId : null);
  }

  private cargar(id: string): void {
    try {
      const r = this.svc.obtener(id);
      if (r.estado !== 'BORRADOR') return;
      this.borradorId.set(r.id);
      this.resultado.set(null);
      const guardado = this.contexto.borradorFormulario();
      this.form.set(guardado?.borradorId === r.id ? guardado.form : {
        ubicacionId: r.ubicacionId, prioridadId: r.prioridadId, origen: r.origen,
        busqueda: r.item.productoId ? this.catalogo.producto(r.item.productoId)?.nombre ?? '' : '',
        productoId: r.item.productoId, esNuevo: r.item.esNuevo, descripcionNuevo: r.item.descripcionNuevo ?? '',
        presentacionId: r.item.presentacionId, cantidad: r.item.cantidad, modalidadConsumo: r.item.modalidadConsumo,
        justificacion: r.justificacion, impactoClinico: r.impactoClinico
      });
      this.devuelto.set(r.devuelto ? { motivo: r.motivoDevolucion ?? '', nivel: r.nivelDevolucion } : null);
    } catch {
      this.mensaje.set({ tipo: 'error', texto: 'No se encontró el requerimiento a corregir.' });
    }
  }

  private reiniciar(limpiarMensaje: boolean): void {
    this.form.set(this.formInicial());
    this.borradorId.set(null);
    this.resultado.set(null);
    this.devuelto.set(null);
    this.errores.set([]);
    this.contexto.edicionId.set(null);
    this.contexto.borradorFormulario.set(null);
    if (limpiarMensaje) this.mensaje.set(null);
    const u = this.usuarios.actual();
    if (u.ubicacionId) this.set({ ubicacionId: u.ubicacionId }, false);
  }

  private formInicial(): FormState {
    return {
      ubicacionId: this.usuarios?.actual().ubicacionId ?? 1,
      prioridadId: 2, origen: 'NECESIDAD', busqueda: '', productoId: null, esNuevo: false,
      descripcionNuevo: '', presentacionId: 1, cantidad: null, modalidadConsumo: '', justificacion: '', impactoClinico: ''
    };
  }

  /** RULE-027: el formulario enviado queda en el expediente. */
  private async documentarEnvio(r: Requerimiento, existencia: number): Promise<void> {
    await this.svc.registrarFormulario(r, existencia);
  }
}
