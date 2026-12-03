import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { injectAccionActualizar } from '../../../../core/atajos/inject-actualizar';
import { TarjetaResultadosComponent } from '../../../../shared/components/filtros/tarjeta-resultados.component';
import { NIVELES_PRIORIDAD, TIPOS_PRODUCTO, ordenNivelPrioridad } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { AvisoSolicitanteService } from '../../services/aviso-solicitante.service';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { CaminoRevision, RevisionService, TipoValidacion, ValidacionRevision } from '../../services/revision.service';
import { ServicioError } from '../../services/servicio-error';
import { TrazabilidadService } from '../../services/trazabilidad.service';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { FiltrosListaComponent } from '../../shared/lista/filtros-lista.component';
import { VistaLista } from '../../shared/lista/vista-lista';
import { cantidadTotal, resumenItems } from '../../domain/items-requerimiento';

/**
 * Solicitudes por verificar (D-014, mnu_sum_proc_soli_spen). El Auxiliar/Profesional Junior y la Coord. de
 * Planeación e Insumos Médicos validan existencias u homólogo; Compras registra la confirmación del servicio y
 * decide la salida: existencias (Recibido), homólogo (Enviado) o cotización.
 */
@Component({
  selector: 'app-revision-solicitudes',
  standalone: true,
  imports: [DatePipe, ExpedienteDrawerComponent, FiltrosListaComponent, TarjetaResultadosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './revision-solicitudes.component.html',
  styleUrls: ['../../shared/estilos/pantalla.css', './revision-solicitudes.component.css']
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
  private readonly aviso = inject(AvisoSolicitanteService);
  readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly seleccionId = signal<string | null>(null);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  readonly actor = this.usuarios.actor;
  readonly puedeValidar = computed(() => ['ACT-05', 'ACT-10', 'ACT-11'].includes(this.actor()));
  readonly avisoPuede = computed(() => this.actor() && this.aviso.puedeEnviar());
  readonly puedeCerrar = computed(() => ['ACT-05', 'ACT-10'].includes(this.actor()));

  readonly filas = computed(() => {
    this.revision.registros();
    return this.revision.enRevision().map((r) => ({
      req: r,
      insumo: resumenItems(r, (id) => this.catalogo.producto(id)?.nombre),
      servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? '',
      lineas: r.items.length,
      prioridad: this.prioridadDe(r),
      tipo: TIPOS_PRODUCTO.find((t) => t.id === (r.tipoProducto ?? 'INSUMO'))!
    }));
  });

  readonly tiposProducto = TIPOS_PRODUCTO;

  flecha(clave: string): string {
    const d = this.vista.direccionDe(clave);
    return d === 'asc' ? ' ▲' : d === 'desc' ? ' ▼' : '';
  }

  ariaSort(clave: string): 'ascending' | 'descending' | 'none' {
    const d = this.vista.direccionDe(clave);
    return d === 'asc' ? 'ascending' : d === 'desc' ? 'descending' : 'none';
  }

  private prioridadDe(r: Requerimiento) {
    const p = this.catalogo.prioridades().find((x) => x.id === r.prioridadId);
    const nivel = p?.nivel ?? 'BAJO';
    return { nivel, nombre: p?.nombre ?? '', etiqueta: NIVELES_PRIORIDAD.find((n) => n.id === nivel)!.nombre };
  }

  /** Orden inicial: prioridad (Crítico, Alto, Medio, Bajo) y, a igual prioridad, la más antigua primero. */
  readonly vista = new VistaLista(() => this.filas(), {
    ordenInicial: { clave: 'prioridad', dir: 'asc' },
    tipoDe: (f) => f.tipo.id,
    comparadores: {
      solicitud: (a, b) => a.req.numero.localeCompare(b.req.numero),
      prioridad: (a, b) =>
        ordenNivelPrioridad(a.prioridad.nivel) - ordenNivelPrioridad(b.prioridad.nivel) || a.req.fechaRegistro.localeCompare(b.req.fechaRegistro),
      tipo: (a, b) => a.tipo.nombre.localeCompare(b.tipo.nombre),
      servicio: (a, b) => a.servicio.localeCompare(b.servicio),
      solicitante: (a, b) => a.req.solicitanteUsuario.localeCompare(b.req.solicitanteUsuario),
      fecha: (a, b) => a.req.fechaRegistro.localeCompare(b.req.fechaRegistro),
      insumos: (a, b) => a.lineas - b.lineas,
      unidades: (a, b) => cantidadTotal(a.req) - cantidadTotal(b.req)
    }
  });
  readonly cantidadSolicitada = cantidadTotal;

  readonly seleccion = computed<Requerimiento | null>(() => this.filas().find((f) => f.req.id === this.seleccionId())?.req ?? null);

  /** Datos de la solicitud elegida, una fila por insumo con su validación de existencia y de homólogo. */
  readonly detalle = computed(() => {
    const r = this.seleccion();
    if (!r) return null;
    const sol = this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? '';
    return {
      servicio: sol,
      solicitante: r.solicitanteUsuario,
      fecha: r.fechaRegistro,
      unidades: cantidadTotal(r),
      lineas: r.items.map((i, n) => ({
        n,
        insumo: i.productoId ? this.catalogo.producto(i.productoId)?.nombre ?? String(i.productoId) : i.descripcionNuevo ?? '',
        nuevo: i.esNuevo,
        especificaciones: i.especificaciones ?? '',
        presentacion: this.catalogo.presentaciones().find((p) => p.id === i.presentacionId)?.nombre ?? '',
        cantidad: i.cantidad,
        modalidad: i.modalidadConsumo === 'CONSTANTE' ? 'Sí' : 'No',
        cantidadMensual: i.cantidadMensual ?? null,
        facturacion: i.formaFacturacion === 'VENTA_PACIENTE' ? 'Venta a paciente' : 'Consumo',
        paciente: i.nombrePaciente ?? '',
        precio: i.precioEstimado ?? null,
        existenciaSede: i.productoId ? this.inventario.existenciaTotal(i.productoId, r.sedeId) : 0,
        existencia: this.revision.estadoLinea(r.id, 'EXISTENCIA', n),
        homologo: this.revision.estadoLinea(r.id, 'HOMOLOGO', n)
      })),
      existencia: this.revision.estado(r.id, 'EXISTENCIA'),
      homologo: this.revision.estado(r.id, 'HOMOLOGO'),
      correoSolicitante: this.aviso.destinatario(r)
    };
  });

  /** Texto corto de la validación de un lado: Disponible / No disponible / Pendiente. */
  texto(v: ValidacionRevision | null): string {
    return v ? (v.disponible ? 'Disponible' : 'No disponible') : 'Pendiente';
  }

  seleccionar(id: string): void {
    this.seleccionId.set(id);
    this.mensaje.set(null);
  }

  validar(tipo: TipoValidacion, disponible: boolean, linea: number): void {
    this.ejecutar((r) => {
      this.revision.validar(r.id, tipo, disponible, '', linea);
      return `Insumo ${linea + 1}: validación de ${tipo === 'EXISTENCIA' ? 'existencia' : 'homólogo'} registrada.`;
    });
  }

  /** Aviso manual por correo al solicitante (a decisión del usuario; no se envía solo). */
  enviarCorreo(): void {
    this.ejecutar((r) => {
      const c = this.aviso.enviar(
        r, `Solicitud ${r.numero}: avance de la revisión`,
        `La solicitud ${r.numero} está en revisión de Compras. Estado de existencias y homólogo registrado en el sistema; no requiere confirmación por otro medio.`
      );
      return `Correo enviado a ${c.destinatario} (simulado).`;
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
