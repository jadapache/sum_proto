import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento, SedeId } from '../../models/enums';
import { FormSolicitud as FormState, LineaForm } from '../../models/form-solicitud';
import { Requerimiento } from '../../models/requerimiento.model';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { StockPanelComponent } from '../../shared/stock-panel/stock-panel.component';
import { CatalogoService } from '../../services/catalogo.service';
import { DatosItem, DatosRequerimiento, RequerimientoService, ResultadoEnvio } from '../../services/requerimiento.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';

/**
 * UI-L-02 Crear solicitud (FEATURE-001, FEATURE-002/003). Registrado en mnu_sum_proc_soli_soli
 * y mnu_req_proc_csl (D-003): un solo formulario. Modo corrección (FEATURE-029) vía
 * `RequerimientoContextService.edicionId`. Las reglas se validan también en el servicio.
 */
import { ItemsSolicitudComponent } from '../../shared/items-solicitud/items-solicitud.component';
import { EstadoFlujoPipe } from '../../shared/estado-flujo.pipe';
import { etiquetaEstado } from '../../domain/migracion-estados';

@Component({
  selector: 'app-crear-solicitud',
  standalone: true,
  imports: [StockPanelComponent, ExpedienteDrawerComponent, EstadoFlujoPipe, ItemsSolicitudComponent],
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

  onTexto(campo: 'busqueda' | 'descripcionNuevo' | 'justificacion' | 'especificaciones', e: Event): void {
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

  /** ¿La línea en edición tiene algún dato? */
  private lineaEnEdicionConDatos(f: FormState): boolean {
    // La modalidad y las especificaciones solas no forman una línea: tras agregar una, la modalidad queda como valor previo.
    return !!(f.productoId || f.descripcionNuevo.trim() || f.cantidad != null);
  }

  /** Pasa la línea en edición al grid de insumos solicitados (R-DCS 101-01) y deja el editor listo para otra. */
  agregarLinea(): void {
    this.errores.set([]);
    this.mensaje.set(null);
    const f = this.form();
    const faltan: string[] = [];
    if (!f.esNuevo && !f.productoId) faltan.push('insumo');
    if (f.esNuevo && !f.descripcionNuevo.trim()) faltan.push('insumo');
    if (!(f.cantidad && f.cantidad > 0)) faltan.push('cantidad');
    if (!f.modalidadConsumo) faltan.push('modalidadConsumo');
    if (faltan.length) {
      this.errores.set(faltan);
      this.mensaje.set({ tipo: 'error', texto: `Completa el insumo para agregarlo: ${faltan.join(', ')}.` });
      return;
    }
    if (!f.esNuevo && f.lineas.some((l) => l.productoId === f.productoId)) {
      this.errores.set(['insumo']);
      this.mensaje.set({ tipo: 'error', texto: 'Ese insumo ya está en la lista: quítalo para cambiar su cantidad.' });
      return;
    }
    const linea: LineaForm = {
      texto: f.esNuevo ? f.descripcionNuevo.trim() : f.busqueda,
      productoId: f.esNuevo ? null : f.productoId, esNuevo: f.esNuevo, descripcionNuevo: f.esNuevo ? f.descripcionNuevo.trim() : '',
      presentacionId: f.presentacionId, cantidad: f.cantidad!, modalidadConsumo: f.modalidadConsumo as ModalidadConsumo,
      especificaciones: (f.especificaciones ?? '').trim()
    };
    this.set({ lineas: [...f.lineas, linea], busqueda: '', productoId: null, descripcionNuevo: '', cantidad: null, especificaciones: '' });
  }

  nombrePresentacion(id: number): string {
    return this.presentaciones.find((p) => p.id === id)?.nombre ?? '';
  }

  quitarLinea(indice: number): void {
    this.set({ lineas: this.form().lineas.filter((_, i) => i !== indice) });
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
    this.contexto.edicionId.set(null);
    this.contexto.borradorFormulario.set(null);
    this.mensaje.set({
      tipo: 'ok',
      texto: `${r.requerimiento.numero} enviado. Estado: ${etiquetaEstado(r.requerimiento.estado, !!r.requerimiento.cancelacion)}.`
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
      // El grid más la línea en edición (si tiene datos). Sin líneas, la edición se valida siempre.
      items: [
        ...f.lineas.map((l): DatosItem => ({
          productoId: l.productoId, descripcionNuevo: l.esNuevo ? l.descripcionNuevo : null,
          presentacionId: l.presentacionId, cantidad: l.cantidad, modalidadConsumo: l.modalidadConsumo,
          especificaciones: l.especificaciones
        })),
        ...(f.lineas.length === 0 || this.lineaEnEdicionConDatos(f)
          ? [{
              productoId: f.esNuevo ? null : f.productoId,
              descripcionNuevo: f.esNuevo ? f.descripcionNuevo : null,
              presentacionId: f.presentacionId,
              cantidad: f.cantidad ?? 0,
              modalidadConsumo: f.modalidadConsumo as ModalidadConsumo,
              especificaciones: f.especificaciones
            } satisfies DatosItem]
          : [])
      ]
    };
  }

  /** Restaura el formulario autoguardado al volver a la pantalla (si no hay corrección en curso). */
  private restaurar(): void {
    const g = this.contexto.borradorFormulario();
    if (!g || this.contexto.edicionId()) return;
    const vigente = g.borradorId && this.svc.lista().some((x) => x.id === g.borradorId && x.etapa === 'BORRADOR' && !x.cancelacion);
    this.form.set(g.form);
    this.borradorId.set(vigente ? g.borradorId : null);
  }

  private cargar(id: string): void {
    try {
      const r = this.svc.obtener(id);
      if (r.etapa !== 'BORRADOR' || r.cancelacion) return;
      this.borradorId.set(r.id);
      this.resultado.set(null);
      const guardado = this.contexto.borradorFormulario();
      // Con una sola línea se carga en el editor; con varias, todas pasan al grid.
      const unica = r.items.length === 1 ? r.items[0] : null;
      const aLinea = (i: Requerimiento['items'][number]): LineaForm => ({
        texto: i.productoId ? this.catalogo.producto(i.productoId)?.nombre ?? '' : i.descripcionNuevo ?? '',
        productoId: i.productoId, esNuevo: i.esNuevo, descripcionNuevo: i.descripcionNuevo ?? '',
        presentacionId: i.presentacionId, cantidad: i.cantidad, modalidadConsumo: i.modalidadConsumo,
        especificaciones: i.especificaciones ?? ''
      });
      this.form.set(guardado?.borradorId === r.id ? guardado.form : {
        ubicacionId: r.ubicacionId, prioridadId: r.prioridadId, origen: r.origen,
        busqueda: unica?.productoId ? this.catalogo.producto(unica.productoId)?.nombre ?? '' : '',
        productoId: unica?.productoId ?? null, esNuevo: unica?.esNuevo ?? false, descripcionNuevo: unica?.descripcionNuevo ?? '',
        presentacionId: unica?.presentacionId ?? 1, cantidad: unica?.cantidad ?? null, modalidadConsumo: unica?.modalidadConsumo ?? '', especificaciones: unica?.especificaciones ?? '',
        justificacion: r.justificacion, impactoClinico: r.impactoClinico,
        lineas: unica ? [] : r.items.map(aLinea)
      });
    } catch {
      this.mensaje.set({ tipo: 'error', texto: 'No se encontró el requerimiento a corregir.' });
    }
  }

  private reiniciar(limpiarMensaje: boolean): void {
    this.form.set(this.formInicial());
    this.borradorId.set(null);
    this.resultado.set(null);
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
      descripcionNuevo: '', presentacionId: 1, cantidad: null, modalidadConsumo: '', especificaciones: '', justificacion: '', impactoClinico: '',
      lineas: []
    };
  }

  /** RULE-027: el formulario enviado queda en el expediente. */
  private async documentarEnvio(r: Requerimiento, existencia: number): Promise<void> {
    await this.svc.registrarFormulario(r, existencia);
  }
}
