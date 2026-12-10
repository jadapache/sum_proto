import { AlertaComponent } from '../../shared/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FORMAS_FACTURACION, FormaFacturacion, ImpactoClinico, ModalidadConsumo, NIVELES_PRIORIDAD, NivelPrioridad, SOLICITUD_POR, SedeId, SolicitudPor, TIPOS_PRODUCTO, TipoProductoSolicitud, codigoTipoProducto } from '../../models/enums';
import { mencionaCirugia } from '../../domain/cirugia';
import { FormSolicitud as FormState, LineaForm, lineaVacia } from '../../models/form-solicitud';
import { ContactoServicio, Requerimiento } from '../../models/requerimiento.model';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { AtencionPaciente, CONTACTO_DEMO, JEFES_SERVICIO, PRIORIDAD_POR_DEFECTO, PRIORIDAD_POR_NIVEL } from '../../data/seed.mock';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';
import { DatosItem, DatosRequerimiento, RequerimientoService, ResultadoEnvio } from '../../services/requerimiento.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';

/**
 * UI-L-02 Crear solicitud (FEATURE-001, FEATURE-002/003). Pestaña «Requerimiento» de Suministros › Insumos › Requerimientos
 * (mnu_req_proc_csl, D-003). Modo corrección (FEATURE-029) vía
 * `RequerimientoContextService.edicionId`. Las reglas se validan también en el servicio.
 */
import { etiquetaEstado } from '../../domain/migracion-estados';

/** Jefe del Servicio de la ubicación; sin dato, vacío (el panel lo marca como «Falta información por ingresar»). */
const jefeDe = (ubicacionId: number) => JEFES_SERVICIO[ubicacionId] ?? { jefeNombre: '', jefeCelular: '', jefeCorreo: '' };

const CAMPOS_LINEA: (keyof LineaForm)[] = ['busqueda', 'productoId', 'esNuevo', 'descripcionNuevo', 'presentacionId', 'cantidad', 'modalidadConsumo', 'especificaciones', 'nombrePaciente', 'formaFacturacion', 'cantidadMensual'];

@Component({
  selector: 'app-crear-solicitud',
  standalone: true,
  imports: [AlertaComponent, ExpedienteDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './crear-solicitud.component.html',
  styleUrl: './crear-solicitud.component.css'
})
export class CrearSolicitudComponent {
  private readonly svc = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);
  readonly contexto = inject(RequerimientoContextService);
  readonly usuarios = inject(UsuarioService);

  readonly ubicaciones = this.catalogo.ubicaciones();
  /** Prioridad del tablero: Crítico, Alto, Medio, Bajo (D-09); se guarda como la prioridad del legado de ese nivel. */
  readonly niveles = NIVELES_PRIORIDAD;
  readonly presentaciones = this.catalogo.presentaciones();
  readonly tiposProducto = TIPOS_PRODUCTO;
  readonly solicitudesPor = SOLICITUD_POR;
  readonly formasFacturacion = FORMAS_FACTURACION;

  /** Dentro de la pantalla Requerimientos (WI-032): sin encabezado propio. */
  readonly incrustado = input(false);

  readonly form = signal<FormState>(this.formInicial());
  readonly errores = signal<string[]>([]);
  readonly mensaje = signal<{ tipo: 'error' | 'ok'; texto: string } | null>(null);
  readonly borradorId = signal<string | null>(null);
  readonly resultado = signal<ResultadoEnvio | null>(null);

  readonly puedeActuar = computed(() => this.usuarios.actor() === 'ACT-01');
  readonly sedeId = computed<SedeId>(
    () => this.ubicaciones.find((u) => u.id === this.form().ubicacionId)?.sedeId ?? 'HIC'
  );
  /** Fila de la grilla cuyo buscador está activo (la que muestra el desplegable y el panel de antecedentes). */
  readonly activa = signal(0);
  /** Desplegable del buscador de la fila activa: código, nombre, existencia local y existencias en consignación. */
  readonly resultadosBusqueda = computed(() => {
    const l = this.form().lineas[this.activa()];
    if (!l || l.esNuevo || !l.busqueda.trim() || l.productoId) return [];
    const sede = this.sedeId();
    return this.catalogo.productos(codigoTipoProducto(this.form().tipoProducto), l.busqueda).map((producto) => ({
      producto,
      local: this.inventario.existenciaTotal(producto.id, sede),
      consignacion: this.inventario.existenciaConsignacion(producto.id, sede),
      ultimaCompra: [...this.inventario.antecedentes(producto.id)].sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null
    }));
  });
  /** El panel de la atención aparece cuando la justificación menciona una cirugía. */
  readonly esCirugia = computed(() => mencionaCirugia(this.form().justificacion));
  /** Datos del paciente de la atención ingresada. */
  readonly atencion = computed(() => this.catalogo.atencion(this.form().numeroAtencion));
  /** Nivel de la prioridad elegida. */
  readonly nivel = computed<NivelPrioridad>(() => this.catalogo.prioridades().find((p) => p.id === this.form().prioridadId)?.nivel ?? 'MEDIO');
  /** Fila que llena el buscador de la card «Insumos solicitados»: la activa si aún no tiene insumo; si no, la primera vacía. */
  readonly lineaDestino = computed(() => {
    const lineas = this.form().lineas;
    const libre = (l: LineaForm) => !l.esNuevo && !l.productoId;
    if (libre(lineas[this.activa()] ?? lineas[0])) return Math.min(this.activa(), lineas.length - 1);
    const i = lineas.findIndex(libre);
    return i >= 0 ? i : lineas.length;
  });
  readonly productoActivoId = computed(() => this.form().lineas[this.activa()]?.productoId ?? null);
  readonly productoSeleccionado = computed(() => {
    const id = this.productoActivoId();
    return id ? this.catalogo.producto(id) ?? null : null;
  });
  readonly enModoCorreccion = computed(() => !!this.contexto.edicionId());
  /** Bloquea el formulario tras enviar o si el estado ya no es BORRADOR. */
  readonly bloqueado = computed(() => !this.puedeActuar());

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
        if (u.ubicacionId && !this.borradorId() && !this.contexto.borradorFormulario()) this.set({ ubicacionId: u.ubicacionId, contactos: { ...(this.form().contactos ?? CONTACTO_DEMO), ...jefeDe(u.ubicacionId) } }, false);
      });
    });
  }

  /**
   * Cambia campos del formulario; los cambios del usuario se autoguardan (A22). Los campos de insumo
   * (busqueda, cantidad, etc.) se aplican a la fila activa de la grilla.
   */
  set(parcial: Partial<FormState & LineaForm>, autoguardar = true): void {
    const linea: Partial<LineaForm> = {};
    const general: Partial<FormState> = {};
    for (const [k, v] of Object.entries(parcial)) {
      if (CAMPOS_LINEA.includes(k as keyof LineaForm)) (linea as Record<string, unknown>)[k] = v;
      else (general as Record<string, unknown>)[k] = v;
    }
    if (Object.keys(general).length) this.form.update((f) => ({ ...f, ...general }));
    if (Object.keys(linea).length) this.actualizarLinea(this.activa(), linea, false);
    if (autoguardar) this.autoguardar();
  }

  /** Edita una fila de la grilla; al identificar el insumo de la última fila se agrega otra vacía debajo. */
  actualizarLinea(i: number, parcial: Partial<LineaForm>, autoguardar = true): void {
    this.form.update((f) => {
      let lineas = f.lineas.map((l, k) => (k === i ? { ...l, ...parcial } : l));
      if (this.identificada(lineas[lineas.length - 1])) lineas = [...lineas, lineaVacia()];
      return { ...f, lineas };
    });
    if (autoguardar) this.autoguardar();
  }

  activar(i: number): void {
    this.activa.set(i);
  }

  private identificada(l: LineaForm | undefined): boolean {
    return !!l && (!!l.productoId || !!l.descripcionNuevo.trim());
  }

  /** ¿La fila tiene algún dato? Las filas vacías no se envían. */
  private tieneDatos(l: LineaForm): boolean {
    return !!(l.productoId || l.busqueda.trim() || l.descripcionNuevo.trim() || l.cantidad != null || l.especificaciones.trim());
  }

  /** Guarda el estado del formulario en el servicio de contexto para restaurarlo al volver. */
  private autoguardar(): void {
    this.contexto.borradorFormulario.set({ form: this.form(), borradorId: this.borradorId() });
  }

  onJustificacion(e: Event): void {
    this.set({ justificacion: (e.target as HTMLTextAreaElement).value });
  }

  onNumero(campo: 'ubicacionId' | 'prioridadId', e: Event): void {
    const valor = Number((e.target as HTMLSelectElement).value);
    if (campo === 'ubicacionId') this.set({ ubicacionId: valor, contactos: { ...(this.form().contactos ?? CONTACTO_DEMO), ...jefeDe(valor) } });
    else this.set({ prioridadId: valor });
  }

  onNivel(e: Event): void {
    this.set({ prioridadId: PRIORIDAD_POR_NIVEL[(e.target as HTMLSelectElement).value as NivelPrioridad] });
  }

  /** Buscador de la card: escribe en la fila destino (si no hay fila libre, agrega una). */
  onBusquedaCard(e: Event): void {
    const i = this.lineaDestino();
    if (i >= this.form().lineas.length) this.form.update((f) => ({ ...f, lineas: [...f.lineas, lineaVacia()] }));
    this.onBusqueda(i, e);
  }

  productoDe(id: number | null) {
    return id ? this.catalogo.producto(id) ?? null : null;
  }

  /** «Agregar insumo»: deja lista una fila vacía y lleva el foco al buscador. */
  agregarInsumo(buscador?: HTMLInputElement): void {
    const i = this.form().lineas.findIndex((l) => !l.esNuevo && !l.productoId && !l.busqueda.trim());
    if (i < 0) this.form.update((f) => ({ ...f, lineas: [...f.lineas, lineaVacia()] }));
    this.activa.set(i < 0 ? this.form().lineas.length - 1 : i);
    buscador?.focus();
  }

  onContacto(campo: keyof ContactoServicio, e: Event): void {
    this.set({ contactos: { ...(this.form().contactos ?? CONTACTO_DEMO), [campo]: (e.target as HTMLInputElement).value } });
  }

  readonly solicitanteAbierto = signal(false);
  /** Faltan celular o correo del solicitante o del Jefe del Servicio. */
  readonly faltaContacto = computed(() => {
    const c = this.form().contactos;
    return !c || ![c.jefeNombre, c.jefeCelular, c.jefeCorreo, c.solicitanteNombre, c.solicitanteCelular, c.solicitanteCorreo].every((x) => x?.trim());
  });

  readonly consultaAtencion = signal('');
  readonly atencionNoEncontrada = signal(false);
  readonly listadoAbierto = signal(false);
  readonly listado = signal<AtencionPaciente[]>([]);
  readonly elegida = signal('');

  /** Lupa del campo «Paciente»: un Id de atención exacto la trae directo; si no, abre el listado por cliente (nombre o documento). */
  buscarAtencion(): void {
    const q = this.consultaAtencion().trim();
    this.atencionNoEncontrada.set(false);
    if (!q) { this.set({ numeroAtencion: '' }); return; }
    const a = this.catalogo.atencion(q);
    if (a) { this.set({ numeroAtencion: a.numero }); this.consultaAtencion.set(a.nombre); return; }
    const lista = this.catalogo.buscarAtenciones(q);
    this.atencionNoEncontrada.set(lista.length === 0);
    this.listado.set(lista);
    this.elegida.set('');
    this.listadoAbierto.set(lista.length > 0);
  }

  readonly consultaModal = signal('');
  /** Lupa: abre siempre el buscador de pacientes, con lo escrito en el campo como filtro inicial. */
  abrirBuscador(): void {
    this.atencionNoEncontrada.set(false);
    this.consultaModal.set(this.consultaAtencion().trim());
    this.listado.set(this.catalogo.buscarAtenciones(this.consultaModal()));
    this.elegida.set('');
    this.listadoAbierto.set(true);
  }
  filtrarModal(q: string): void {
    this.consultaModal.set(q);
    this.listado.set(this.catalogo.buscarAtenciones(q.trim()));
  }

  seleccionarAtencion(): void {
    this.set({ numeroAtencion: this.elegida() });
    this.consultaAtencion.set(this.atencion()?.nombre ?? '');
    this.listadoAbierto.set(false);
  }

  fechaIngreso(iso: string): string {
    const d = new Date(iso);
    const dos = (n: number) => String(n).padStart(2, '0');
    const h = d.getHours() % 12 || 12;
    return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${h}:${dos(d.getMinutes())} ${d.getHours() < 12 ? 'a.m.' : 'p.m.'}`;
  }

  /** Cambia el tipo de producto: los productos ya elegidos de otro tipo se descartan. */
  onTipoProducto(e: Event): void {
    const tipo = (e.target as HTMLSelectElement).value as TipoProductoSolicitud;
    this.form.update((f) => ({
      ...f,
      tipoProducto: tipo,
      lineas: f.lineas.map((l) => (l.productoId || l.busqueda ? { ...l, productoId: null, busqueda: '' } : l))
    }));
    this.autoguardar();
  }

  onSelect(campo: 'solicitudPor', e: Event): void {
    this.set({ [campo]: (e.target as HTMLSelectElement).value } as Partial<FormState>);
  }

  onFacturacion(i: number, forma: FormaFacturacion): void {
    this.actualizarLinea(i, { formaFacturacion: forma });
  }

  /** «Producto para consumo constante»: Sí = modalidad Constante (pide cantidad mensual); No = Puntual. */
  onConstante(i: number, si: boolean): void {
    this.actualizarLinea(i, si ? { modalidadConsumo: 'CONSTANTE' } : { modalidadConsumo: 'PUNTUAL', cantidadMensual: null });
  }

  onCantidadMensual(i: number, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.actualizarLinea(i, { cantidadMensual: v === '' ? null : Number(v) });
  }

  onBusqueda(i: number, e: Event): void {
    this.activa.set(i);
    this.actualizarLinea(i, { busqueda: (e.target as HTMLInputElement).value, productoId: null });
  }

  onDescripcion(i: number, e: Event): void {
    this.activa.set(i);
    this.actualizarLinea(i, { descripcionNuevo: (e.target as HTMLInputElement).value });
  }

  onEspecificaciones(i: number, e: Event): void {
    this.actualizarLinea(i, { especificaciones: (e.target as HTMLInputElement).value });
  }

  onCantidad(i: number, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.actualizarLinea(i, { cantidad: v === '' ? null : Number(v) });
  }

  readonly presAbierta = signal<number | null>(null);
  readonly presQuery = signal('');
  readonly presentacionesFiltradas = computed(() => {
    const q = this.presQuery().trim().toLowerCase();
    return q ? this.presentaciones.filter((p) => p.nombre.toLowerCase().includes(q)) : this.presentaciones;
  });

  abrirPresentacion(i: number): void {
    this.presQuery.set('');
    this.presAbierta.set(i);
  }

  cerrarPresentacion(): void {
    this.presAbierta.set(null);
  }

  onPresQuery(e: Event): void {
    this.presQuery.set((e.target as HTMLInputElement).value);
  }

  elegirPresentacion(i: number, id: number): void {
    this.actualizarLinea(i, { presentacionId: id });
    this.presAbierta.set(null);
  }

  onNuevo(i: number, e: Event): void {
    this.activa.set(i);
    // Conserva el nombre al cambiar de modo: el del producto (o lo escrito) pasa a la descripción libre y viceversa.
    const l = this.form().lineas[i];
    const nuevo = (e.target as HTMLInputElement).checked;
    const nombre = (l.productoId ? this.catalogo.producto(l.productoId)?.nombre : '') || l.busqueda.trim() || l.descripcionNuevo.trim();
    if (nuevo) {
      this.actualizarLinea(i, { esNuevo: true, productoId: null, busqueda: '', descripcionNuevo: nombre });
      return;
    }
    const existente = this.catalogo.productos(codigoTipoProducto(this.form().tipoProducto)).find((p) => p.nombre.toLowerCase() === nombre.toLowerCase());
    this.actualizarLinea(i, { esNuevo: false, productoId: existente?.id ?? null, busqueda: existente ? existente.nombre : nombre, descripcionNuevo: '' });
  }

  /** Elige el producto del desplegable en la fila indicada (por defecto, la activa). */
  elegirProducto(id: number, i = this.activa()): void {
    const p = this.catalogo.producto(id);
    if (!p) return;
    if (this.form().lineas.some((l, k) => k !== i && l.productoId === id)) {
      this.errores.set(['insumo']);
      this.mensaje.set({ tipo: 'error', texto: 'Ese insumo ya está en la lista: ajusta la cantidad de su fila.' });
      return;
    }
    this.errores.set([]);
    this.mensaje.set(null);
    this.actualizarLinea(i, { productoId: p.id, busqueda: `${p.codigo} — ${p.nombre}`, presentacionId: p.presentacionId });
  }

  quitarLinea(indice: number): void {
    this.form.update((f) => {
      const lineas = f.lineas.filter((_, i) => i !== indice);
      return { ...f, lineas: lineas.length ? lineas : [lineaVacia()] };
    });
    this.activa.set(0);
    this.autoguardar();
  }

  /** Marca en rojo un campo de la fila solo si hay error de ese campo, la fila tiene datos y el campo está vacío. */
  marca(l: LineaForm, campo: 'insumo' | 'cantidad' | 'modalidadConsumo' | 'cantidadMensual' | 'formaFacturacion'): boolean {
    if (!this.errores().includes(campo)) return false;
    if (!this.tieneDatos(l) && this.form().lineas.filter((x) => this.tieneDatos(x)).length > 0) return false;
    if (campo === 'insumo') return !this.identificada(l);
    if (campo === 'cantidad') return !(l.cantidad && l.cantidad > 0);
    if (campo === 'formaFacturacion') return !l.formaFacturacion;
    if (campo === 'cantidadMensual') return l.modalidadConsumo === 'CONSTANTE' && !(l.cantidadMensual && l.cantidadMensual > 0);
    return !l.modalidadConsumo;
  }

  nombrePresentacion(id: number): string {
    return this.presentaciones.find((p) => p.id === id)?.nombre ?? '';
  }

  tieneError(campo: string): boolean {
    return this.errores().includes(campo);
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
    this.reiniciar(false);
    this.mensaje.set({
      tipo: 'ok',
      texto: `${r.requerimiento.numero} enviado. Estado: ${etiquetaEstado(r.requerimiento.estado, !!r.requerimiento.cancelacion)}.`
    });
    await this.documentarEnvio(r.requerimiento, r.existencia);
    // Vuelve a Consultar con el requerimiento nuevo y su expediente abierto.
    this.contexto.pestanaRequerimientos.set('CONSULTAR');
    this.contexto.abrirExpediente(r.requerimiento.id);
  }

  cancelar(): void {
    this.ejecutar(() => {
      const id = this.borradorId();
      if (id) {
        const r = this.svc.cancelar(id);
        this.mensaje.set({ tipo: 'ok', texto: `${r.numero} cancelado.` });
      }
      this.reiniciar(false);
      this.contexto.pestanaRequerimientos.set('CONSULTAR');
    });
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
      origen: 'NECESIDAD',
      solicitudPor: f.solicitudPor,
      tipoProducto: f.tipoProducto,
      numeroAtencion: f.numeroAtencion || null,
      justificacion: f.justificacion,
      contactos: f.contactos,
      impactoClinico: this.catalogo.prioridades().find((p) => p.id === f.prioridadId)?.impacto ?? 'MEDIO',
      // Las filas vacías de la grilla no se envían; sin ninguna fila con datos se valida una vacía.
      items: (f.lineas.some((l) => this.tieneDatos(l)) ? f.lineas.filter((l) => this.tieneDatos(l)) : [lineaVacia()]).map(
        (l): DatosItem => ({
          productoId: l.esNuevo ? null : l.productoId,
          descripcionNuevo: l.esNuevo ? l.descripcionNuevo : null,
          presentacionId: l.presentacionId,
          cantidad: l.cantidad ?? 0,
          modalidadConsumo: l.modalidadConsumo as ModalidadConsumo,
          especificaciones: l.especificaciones,
          nombrePaciente: l.nombrePaciente.trim() || this.atencion()?.nombre || null,
          formaFacturacion: l.formaFacturacion || undefined,
          cantidadMensual: l.modalidadConsumo === 'CONSTANTE' ? l.cantidadMensual : null
        })
      )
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
      const guardado = this.contexto.borradorFormulario();
      const aLinea = (i: Requerimiento['items'][number]): LineaForm => {
        const p = i.productoId ? this.catalogo.producto(i.productoId) : undefined;
        return {
          busqueda: p ? `${p.codigo} — ${p.nombre}` : '',
          productoId: i.productoId, esNuevo: i.esNuevo, descripcionNuevo: i.descripcionNuevo ?? '',
          presentacionId: i.presentacionId, cantidad: i.cantidad, modalidadConsumo: i.modalidadConsumo,
          especificaciones: i.especificaciones ?? '',
          nombrePaciente: i.nombrePaciente ?? '', formaFacturacion: i.formaFacturacion ?? '', cantidadMensual: i.cantidadMensual ?? null
        };
      };
      this.form.set(guardado?.borradorId === r.id ? guardado.form : {
        ubicacionId: r.ubicacionId, prioridadId: r.prioridadId, solicitudPor: r.solicitudPor ?? 'NUEVO',
        tipoProducto: r.tipoProducto ?? 'INSUMO', numeroAtencion: r.atencion?.numero ?? '',
        justificacion: r.justificacion,
        contactos: r.contactos ?? CONTACTO_DEMO,
        lineas: [...r.items.map(aLinea), lineaVacia()]
      });
      this.activa.set(0);
    } catch {
      this.mensaje.set({ tipo: 'error', texto: 'No se encontró el requerimiento a corregir.' });
    }
  }

  private reiniciar(limpiarMensaje: boolean): void {
    this.form.set(this.formInicial());
    this.borradorId.set(null);
    this.errores.set([]);
    this.contexto.edicionId.set(null);
    this.contexto.borradorFormulario.set(null);
    this.activa.set(0);
    this.consultaAtencion.set('');
    this.atencionNoEncontrada.set(false);
    if (limpiarMensaje) this.mensaje.set(null);
    const u = this.usuarios.actual();
    if (u.ubicacionId) this.set({ ubicacionId: u.ubicacionId, contactos: { ...CONTACTO_DEMO, ...jefeDe(u.ubicacionId) } }, false);
  }

  private formInicial(): FormState {
    const ubicacionId = this.usuarios?.actual().ubicacionId ?? 1;
    return {
      ubicacionId,
      prioridadId: PRIORIDAD_POR_DEFECTO, solicitudPor: 'NUEVO', tipoProducto: 'INSUMO', numeroAtencion: '', justificacion: '',
      // Solicitante de la sesión y Jefe del Servicio de la ubicación (D-11).
      contactos: { ...CONTACTO_DEMO, ...jefeDe(ubicacionId) },
      lineas: [lineaVacia()]
    };
  }

  /** RULE-027: el formulario enviado queda en el expediente. */
  private async documentarEnvio(r: Requerimiento, existencia: number): Promise<void> {
    await this.svc.registrarFormulario(r, existencia);
  }
}
