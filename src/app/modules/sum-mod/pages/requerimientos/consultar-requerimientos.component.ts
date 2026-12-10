import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { signal } from '@angular/core';
import { AtajosService } from '../../../../core/atajos/atajos.service';
import { AccionId, accionDeFila } from '../../domain/accion-fila';
import { FiltroEstado, OPCIONES_ESTADO } from '../../domain/bandeja';
import {
  FILTROS_REQ_VACIOS, FiltrosRequerimientos, OPCIONES_PERIODO, PeriodoRequerimientos, aplicarFiltrosRequerimientos, filtrosActivos
} from '../../domain/filtros-requerimientos';
import { resumenItems } from '../../domain/items-requerimiento';
import { ACTOR_NOMBRE, NIVELES_PRIORIDAD, NivelPrioridad, TIPOS_PRODUCTO, ordenNivelPrioridad } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { AprobacionFlujoService } from '../../services/aprobacion-flujo.service';
import { AprobacionService } from '../../services/aprobacion.service';
import { CatalogoService } from '../../services/catalogo.service';
import { AsignarModalComponent, AuxiliarOpcion, ConfirmacionAsignacion, FilaAsignacion } from '../../shared/asignacion/asignar-modal.component';
import { PRESENTACIONES, USUARIOS } from '../../data/seed.mock';
import { ConfirmacionFirma, FilaFirma, FirmaModalComponent } from '../../shared/aprobaciones/firma-modal.component';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { AccionFila, ColumnaGrilla, EventoAccion, GrillaComponent } from '../../shared/grilla/grilla.component';
import { AlertaComponent } from '../../shared/alerta/alerta.component';
import { BarraFiltrosComponent } from '../../shared/grilla/barra-filtros.component';
import { EnvioSolicitudCodigo, SolicitarCodigoModalComponent } from '../../shared/solicitud-codigo/solicitar-codigo-modal.component';
import { DatosProductoSolicitud, SOPORTES_VACIOS, SoportesSolicitud, UNIDADES_MEDIDA } from '../../models/solicitud-codigo.model';
import { CatalogacionService } from '../../services/catalogacion.service';
import { SolicitudCodigoService } from '../../services/solicitud-codigo.service';
import { FiltroAccionComponent } from '../../shared/grilla/filtro-accion.component';

interface FilaReq {
  req: Requerimiento;
  nivel: NivelPrioridad;
  prioridad: string;
  servicio: string;
  fecha: string;
}

/** Iconos de la acción por fila (trazos SVG de 24 px tomados del tablero Main). */
const ICONOS: Record<AccionId, string> = {
  CORREGIR_REENVIAR: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z M14 6l4 4',
  APROBAR: 'M5 12l5 5L20 7',
  REVISAR: 'M5 4h14v17H5z M9 4V3h6v1 M9 13l2 2 4-4',
  ASIGNAR: 'M2 21c0-4 3-6 7-6s7 2 7 6 M19 8v6 M16 11h6 M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  GESTIONAR_COTIZACION: 'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M12 2v3 M12 19v3 M2 12h3 M19 12h3',
  SOLICITAR_CODIGO: 'M3 12V4h8l10 10-8 8z',
  GENERAR_OC: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h6 M9 17h6',
  REVISAR_CODIGO: 'M9 4h6l1 2h3v14H5V6h3z M9 14l2 2 4-4',
  RECIBIR: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  VER_EXPEDIENTE: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
};

/** Pantalla que atiende cada acción mientras las pantallas del rediseño (WI-033 a WI-040) reemplazan a las actuales. */
const DESTINO: Partial<Record<AccionId, string>> = {
  APROBAR: 'mnu_sum_proc_soli_asol',
  GESTIONAR_COTIZACION: 'mnu_sum_proc_comp_coti',
  REVISAR_CODIGO: 'mnu_sum_conf_actp',
  GENERAR_OC: 'mnu_sum_proc_comp_orde',
  RECIBIR: 'mnu_sum_proc_inve_tran'
};

const dos = (n: number) => String(n).padStart(2, '0');
/** `2026-11-27 09:12` en hora local. */
export function fechaConHora(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** Requerimientos › Consultar (WI-032): una fila por requerimiento, con la acción que le corresponde al rol. */
@Component({
  selector: 'app-consultar-requerimientos',
  standalone: true,
  imports: [AlertaComponent, BarraFiltrosComponent, GrillaComponent, FiltroAccionComponent, FirmaModalComponent, AsignarModalComponent, SolicitarCodigoModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-barra-filtros (buscar)="buscar()" (limpiar)="limpiar()">
      <label class="bf-campo bf-campo--ancho">Buscar
        <input type="text" placeholder="ID o insumo" maxlength="80" data-testid="f-q" [value]="borrador().q" (input)="editar({ q: valor($event) })" />
      </label>
      <label class="bf-campo">Estado
        <select data-testid="f-estado" (change)="editar({ estado: $any(valor($event)) })">
          <option value="" [selected]="!borrador().estado">Todos</option>
          @for (e of estados; track e.valor) { <option [value]="e.valor" [selected]="e.valor === borrador().estado">{{ e.etiqueta }}</option> }
        </select>
      </label>
      <label class="bf-campo">Tipo de producto
        <select data-testid="f-tipo" (change)="editar({ tipo: valor($event) })">
          <option value="" [selected]="!borrador().tipo">Todos</option>
          @for (t of tipos; track t.id) { <option [value]="t.id" [selected]="t.id === borrador().tipo">{{ t.nombre }}</option> }
        </select>
      </label>
      <label class="bf-campo">Servicio
        <select data-testid="f-servicio" (change)="editar({ servicioId: valor($event) ? +valor($event) : null })">
          <option value="" [selected]="borrador().servicioId === null">Todos</option>
          @for (u of servicios; track u.id) { <option [value]="u.id" [selected]="u.id === borrador().servicioId">{{ u.nombre }}</option> }
        </select>
      </label>
      <label class="bf-campo">Período
        <select data-testid="f-periodo" (change)="editar({ periodo: $any(valor($event)) })">
          @for (p of periodos; track p.valor) { <option [value]="p.valor" [selected]="p.valor === borrador().periodo">{{ p.etiqueta }}</option> }
        </select>
      </label>
      <app-filtro-accion bf-extra [etiqueta]="etiquetaAccion()" [contador]="contadorAccion()" [activo]="filtros().requierenAccion"
        (activoChange)="aplicar({ requierenAccion: $event })" />
    </app-barra-filtros>

    @if (resultadoFirma(); as m) {
      <app-alerta [tipo]="m.fallos.length ? 'error' : 'ok'" [class.rq-resultado--mal]="m.fallos.length" data-testid="resultado-firma">{{ m.texto }}@for (f of m.fallos; track f) { <br>{{ f }} }</app-alerta>
    }

    <app-grilla titulo="Requerimientos" [columnas]="columnas" [filas]="filas()" [idDe]="idDe" [seleccionable]="true" [seleccionableDe]="seleccionableDe"
      [accionDe]="accionDe" [ordenPorDefecto]="porDefecto" columnaPorDefecto="prioridad"
      [vacio]="hayFiltros() ? 'No hay requerimientos para los filtros indicados.' : 'No hay requerimientos registrados.'"
      (abrir)="abrirExpediente($event)" (accion)="ejecutar($event)" (seleccionCambia)="seleccionados.set($event)">
      <div grilla-barra class="rq-masiva" data-testid="barra-masiva">
        @if (aprobables().length) {
          <span data-testid="barra-masiva-texto">{{ seleccionados().length }} de {{ marcables() }} seleccionadas · se aprobarán como {{ nombreNivel() }}{{ esFinal() ? ' (aprobación final)' : '' }}</span>
          <div class="rq-masiva__botones">
            <button type="button" class="rq-btn rq-btn--peligro" data-testid="rechazar-seleccionadas" (click)="abrirFirma(aprobables(), true)">Rechazar seleccionadas</button>
            <button type="button" class="rq-btn rq-btn--pri" data-testid="aprobar-seleccionadas" (click)="abrirFirma(aprobables(), false)">Aprobar seleccionadas</button>
          </div>
        } @else if (asignables().length) {
          <span data-testid="barra-masiva-texto">{{ seleccionados().length }} de {{ marcables() }} seleccionadas · se asignarán al auxiliar de compras que elijas</span>
          <div class="rq-masiva__botones">
            <button type="button" class="rq-btn rq-btn--pri" data-testid="asignar-seleccionadas" (click)="abrirAsignar(asignables())">Asignar auxiliar</button>
          </div>
        } @else {
          <span data-testid="barra-masiva-texto">{{ seleccionados().length }} de {{ marcables() }} seleccionadas · ninguna espera tu acción</span>
        }
      </div>
    </app-grilla>
    @if (asignacion(); as ids) {
      <app-asignar-modal [filas]="filasAsignacion()" [auxiliares]="auxiliares()" (confirmar)="asignar($event)" (cancelar)="asignacion.set(null)" />
    }
    @if (firma(); as fm) {
      <app-firma-modal [filas]="filasFirma()" [firmante]="firmante()" [rechazo]="fm.rechazo" [error]="errorFirma()"
        (confirmar)="firmar($event)" (cancelar)="firma.set(null)" />
    }
    @if (solicitandoCodigo(); as id) {
      <app-solicitar-codigo-modal [iniciales]="soportesDe(id)" [producto]="productoDe(id)" [observacion]="observacionDe(id)" [insumo]="insumoDe(id)" [error]="errorCodigo()"
        (confirmar)="solicitarCodigo($event)" (cancelar)="solicitandoCodigo.set(null)" />
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 16px; }
    .rq-masiva { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 13px; }
    .rq-masiva > span { font-weight: 500; color: #094e95; }
    .rq-masiva__botones { display: flex; gap: 8px; }
    .rq-btn { height: 34px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .rq-btn--pri { background: #226cb6; border-color: #226cb6; color: #fff; }
    .rq-btn--peligro { color: #b91c1c; border-color: #fecaca; }
  `
})
export class ConsultarRequerimientosComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly exp = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);
  private readonly atajos = inject(AtajosService);
  private readonly ctx = inject(RequerimientoContextService);
  private readonly flujo = inject(AprobacionFlujoService);
  private readonly aprobacion = inject(AprobacionService);
  private readonly catalogacion = inject(CatalogacionService);
  private readonly solicitudes = inject(SolicitudCodigoService);

  /** Requerimiento cuyo código solicita el Auxiliar (modal «Solicitar código»). */
  readonly solicitandoCodigo = signal<string | null>(null);
  readonly errorCodigo = signal('');

  readonly seleccionados = signal<readonly string[]>([]);
  /** Solo las filas con acción masiva (aprobar o asignar) se pueden marcar; el resto solo permite «Ver expediente». */
  readonly marcables = computed(() => this.filas().filter((f) => this.seleccionableDe(f)).length);
  readonly seleccionableDe = (f: FilaReq): boolean => ['APROBAR', 'ASIGNAR'].includes(this.accionDeReq(f.req).id);
  readonly firma = signal<{ ids: string[]; rechazo: boolean } | null>(null);
  readonly errorFirma = signal('');
  readonly asignacion = signal<string[] | null>(null);

  readonly etiquetaAccion = computed(() => (this.usuarios.actor() === 'ACT-05' ? 'Mis asignadas' : 'Requieren mi acción'));
  /** Filas seleccionadas que esperan asignación de auxiliar. */
  readonly asignables = computed(() =>
    this.filas().filter((f) => this.seleccionados().includes(f.req.id) && this.accionDeReq(f.req).id === 'ASIGNAR')
  );
  readonly filasAsignacion = computed<FilaAsignacion[]>(() => {
    const ids = this.asignacion() ?? [];
    return this.filas().filter((f) => ids.includes(f.req.id)).map((f) => ({
      id: f.req.id, numero: f.req.numero, prioridad: f.prioridad, servicio: f.servicio, fecha: f.fecha,
      estado: 'Verificado', insumos: f.req.items.length
    }));
  });
  /** Auxiliares de Compras con los requerimientos que ya gestionan (asignados y no cerrados). */
  readonly auxiliares = computed<AuxiliarOpcion[]>(() => {
    this.ctx.reloj();
    return USUARIOS.filter((u) => u.actor === 'ACT-05').map((u) => ({
      usuario: u.usuario, nombre: u.nombre,
      enGestion: this.reqs.lista().filter((r) => r.auxiliarId === u.usuario && r.etapa !== 'CERRADO' && !r.cancelacion).length
    }));
  });
  readonly resultadoFirma = signal<{ texto: string; fallos: string[] } | null>(null);

  /** Nivel de firma del usuario actual (null si su rol no firma). */
  private readonly miNivel = computed(() => {
    const actor = this.usuarios.actor();
    return this.aprobacion.nivelesActivos().find((n) => this.aprobacion.configDe(n)?.rol === actor) ?? null;
  });
  readonly nombreNivel = computed(() => {
    const n = this.miNivel();
    return n ? (this.aprobacion.configDe(n)?.nombre.replace(/^Aprobación (del |de )?/, '') ?? '') : '';
  });
  readonly esFinal = computed(() => {
    const n = this.miNivel();
    return n !== null && n === Math.max(...this.aprobacion.nivelesActivos());
  });
  /** Filas seleccionadas que esperan la firma del usuario. */
  readonly aprobables = computed(() =>
    this.filas().filter((f) => this.seleccionados().includes(f.req.id) && this.accionDeReq(f.req).id === 'APROBAR')
  );
  readonly filasFirma = computed<FilaFirma[]>(() => {
    const ids = this.firma()?.ids ?? [];
    return this.filas().filter((f) => ids.includes(f.req.id)).map((f) => ({ id: f.req.id, numero: f.req.numero, prioridad: f.prioridad, servicio: f.servicio, fecha: f.fecha }));
  });
  readonly firmante = computed(() => {
    // Usuario de sesión · rol, como el tablero («usuario2039 · Gerencia», D-06).
    return `${this.usuarios.sesion} · ${ACTOR_NOMBRE[this.usuarios.actor()]}`;
  });

  /** Los nueve estados del tablero (D-03); las canceladas no son un estado del filtro. */
  readonly estados = OPCIONES_ESTADO.filter((e) => e.valor !== 'CANCELADA');
  readonly tipos = TIPOS_PRODUCTO;
  readonly periodos = OPCIONES_PERIODO;
  readonly servicios = this.catalogo.ubicaciones();

  readonly filtros = this.ctx.filtrosRequerimientos;
  /** Filtros en edición: se aplican al pulsar Buscar (o Enter). */
  readonly borrador = linkedSignal<FiltrosRequerimientos>(() => this.filtros());
  readonly hayFiltros = computed(() => filtrosActivos(this.filtros()) > 0 || this.filtros().requierenAccion);

  readonly idDe = (f: FilaReq) => f.req.id;
  readonly columnas: ColumnaGrilla<FilaReq>[] = [
    { clave: 'id', titulo: 'Id\nReq.', tipo: 'enlace', valor: (f) => f.req.numero, orden: (f) => Number(f.req.numero) || f.req.numero },
    { clave: 'prioridad', titulo: 'Prioridad', valor: (f) => f.prioridad, orden: (f) => ordenNivelPrioridad(f.nivel) },
    { clave: 'servicio', titulo: 'Servicio', valor: (f) => f.servicio },
    { clave: 'fecha', titulo: 'Fecha\nSolicitud', valor: (f) => f.fecha },
    { clave: 'estado', titulo: 'Estado', tipo: 'estado', valor: (f) => f.req.estado }
  ];
  /** Sin orden elegido: prioridad (crítico primero) y, a igual prioridad, la más antigua primero. */
  readonly porDefecto = (a: FilaReq, b: FilaReq) =>
    ordenNivelPrioridad(a.nivel) - ordenNivelPrioridad(b.nivel) || a.req.fechaRegistro.localeCompare(b.req.fechaRegistro);

  private accionDeReq(r: Requerimiento) {
    const u = this.usuarios.actual();
    this.solicitudes.lista();
    return accionDeFila(r, u.actor, u.usuario, u.ubicacionId, r.items.every((i) => i.productoId !== null), this.solicitudes.devueltaAlAuxiliar(r.id) || (r.etapa === 'EN_CATALOGACION' && this.catalogacion.lineaPorSolicitar(r) !== null));
  }

  private readonly visibles = computed(() => {
    this.ctx.reloj();
    const actor = this.usuarios.actor();
    return this.reqs.lista().filter((r) => this.exp.puedeVer(r, actor));
  });

  readonly contadorAccion = computed(() => this.visibles().filter((r) => this.accionDeReq(r).requiere).length);

  readonly filas = computed<FilaReq[]>(() => {
    const lista = aplicarFiltrosRequerimientos(
      this.visibles(), this.filtros(), this.ctx.reloj(), (r) => this.textoInsumo(r), (r) => this.accionDeReq(r).requiere
    );
    return lista.map((r) => {
      const nivel = this.catalogo.prioridades().find((x) => x.id === r.prioridadId)?.nivel ?? 'BAJO';
      return {
        req: r, nivel, prioridad: NIVELES_PRIORIDAD.find((n) => n.id === nivel)!.nombre,
        servicio: this.servicios.find((x) => x.id === r.ubicacionId)?.nombre ?? '', fecha: fechaConHora(r.fechaRegistro)
      };
    });
  });

  readonly accionDe = (f: FilaReq): AccionFila => {
    const a = this.accionDeReq(f.req);
    return { texto: a.texto, icono: ICONOS[a.id] };
  };

  private textoInsumo(r: Requerimiento): string {
    return resumenItems(r, (id) => this.catalogo.producto(id)?.nombre);
  }

  valor(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  editar(parcial: Partial<FiltrosRequerimientos>): void {
    this.borrador.update((f) => ({ ...f, ...parcial }));
  }

  /** Botón «Buscar» / Enter: aplica los filtros editados. */
  buscar(): void {
    this.filtros.update((f) => ({ ...this.borrador(), requierenAccion: f.requierenAccion }));
  }

  /** Aplica de inmediato (el filtro rápido no espera a «Buscar»). */
  aplicar(parcial: Partial<FiltrosRequerimientos>): void {
    this.filtros.update((f) => ({ ...f, ...parcial }));
  }

  limpiar(): void {
    this.filtros.set({ ...FILTROS_REQ_VACIOS });
  }

  abrirAsignar(filas: FilaReq[]): void {
    this.resultadoFirma.set(null);
    this.asignacion.set(filas.map((f) => f.req.id));
  }

  /** Asigna cada requerimiento por separado e informa «X de N asignados». */
  asignar(c: ConfirmacionAsignacion): void {
    const ids = this.asignacion() ?? [];
    const fallos: string[] = [];
    let ok = 0;
    for (const id of ids) {
      try { this.reqs.asignar(id, c.auxiliarId, c.fecha); ok++; } catch (e) {
        fallos.push(`${this.reqs.obtener(id).numero}: ${e instanceof Error ? e.message : 'No se pudo asignar.'}`);
      }
    }
    this.asignacion.set(null);
    this.seleccionados.set([]);
    this.ctx.reloj.set(Date.now());
    this.resultadoFirma.set({ texto: `${ok} de ${ids.length} asignados.`, fallos });
  }

  abrirFirma(filas: FilaReq[], rechazo: boolean): void {
    this.errorFirma.set('');
    this.resultadoFirma.set(null);
    this.firma.set({ ids: filas.map((f) => f.req.id), rechazo });
  }

  /** Firma cada requerimiento por separado: una falla no detiene las demás. */
  async firmar(c: ConfirmacionFirma): Promise<void> {
    const fm = this.firma();
    if (!fm) return;
    const nivel = this.miNivel();
    const fallos: string[] = [];
    let ok = 0;
    for (const id of fm.ids) {
      const r = this.reqs.obtener(id);
      try {
        await this.flujo.decidir(id, r.nivelAprobacionActual ?? nivel ?? 0, fm.rechazo ? 'RECHAZAR' : 'APROBAR', c.observacion);
        ok++;
      } catch (e) {
        fallos.push(`${r.numero}: ${e instanceof Error ? e.message : 'No se pudo firmar.'}`);
      }
    }
    this.firma.set(null);
    this.seleccionados.set([]);
    this.ctx.reloj.set(Date.now());
    const verbo = fm.rechazo ? 'rechazadas' : 'aprobadas';
    this.resultadoFirma.set({ texto: `${ok} de ${fm.ids.length} ${verbo}.`, fallos });
  }

  /** Insumo por solicitar: la primera línea sin código con solicitud faltante o devuelta (WI-024). */
  private lineaCodigo(id: string): number { return this.catalogacion.lineaPorSolicitar(this.reqs.obtener(id)) ?? 0; }
  soportesDe(id: string): SoportesSolicitud { return this.solicitudes.deRequerimiento(id, this.lineaCodigo(id))?.soportes ?? SOPORTES_VACIOS; }
  observacionDe(id: string): string { return this.solicitudes.deRequerimiento(id, this.lineaCodigo(id))?.devolucion?.observacion ?? ''; }
  /** Nombre del insumo en el título del modal; solo cuando la solicitud trae varios insumos. */
  insumoDe(id: string): string {
    const r = this.reqs.obtener(id);
    return r.items.length > 1 ? r.items[this.lineaCodigo(id)]?.descripcionNuevo ?? '' : '';
  }

  /** Crea (o reenvía, si fue devuelta) la solicitud de código con sus soportes. */
  /** Datos del producto con que arranca el formulario: los ya enviados (solicitud devuelta) o los del insumo. */
  productoDe(id: string): DatosProductoSolicitud {
    const r = this.reqs.obtener(id);
    const linea = this.lineaCodigo(id);
    const s = this.solicitudes.deRequerimiento(id, linea);
    const item = r.items[linea];
    const tipo = r.tipoProducto ?? 'INSUMO';
    return {
      nombre: s?.producto ?? item?.descripcionNuevo ?? '',
      tipo: s?.tipo ?? (tipo === 'INSUMO' ? 'Insumo médico' : TIPOS_PRODUCTO.find((t) => t.id === tipo)?.nombre ?? 'Insumo médico'),
      nivelRiesgo: s?.nivelRiesgo ?? 'I',
      presentacionId: s?.presentacionId ?? item?.presentacionId ?? PRESENTACIONES[0].id,
      unidadMedida: s?.unidadMedida || UNIDADES_MEDIDA[0]
    };
  }
  solicitarCodigo(envio: EnvioSolicitudCodigo): void {
    const id = this.solicitandoCodigo();
    if (!id) return;
    try {
      this.catalogacion.solicitarCodigo(id, envio.soportes, this.lineaCodigo(id), envio.datos);
      this.ctx.reloj.set(Date.now());
      // Con varios insumos sin código, el modal se reabre para el siguiente (WI-024).
      if (this.catalogacion.lineaPorSolicitar(this.reqs.obtener(id)) === null) this.solicitandoCodigo.set(null);
      else { this.solicitandoCodigo.set(null); queueMicrotask(() => this.solicitandoCodigo.set(id)); }
    } catch (e) {
      this.errorCodigo.set(e instanceof Error ? e.message : 'No se pudo solicitar el código.');
    }
  }

  abrirExpediente(f: FilaReq): void {
    this.ctx.abrirExpediente(f.req.id);
  }

  ejecutar(e: EventoAccion<FilaReq>): void {
    const a = this.accionDeReq(e.fila.req);
    this.ctx.seleccionadoId.set(e.fila.req.id);
    if (a.id === 'CORREGIR_REENVIAR') {
      this.ctx.edicionId.set(e.fila.req.id);
      this.ctx.pestanaRequerimientos.set('REQUERIMIENTO');
      return;
    }
    if (a.id === 'ASIGNAR') {
      this.abrirAsignar([e.fila]);
      return;
    }
    if (a.id === 'SOLICITAR_CODIGO') {
      this.resultadoFirma.set(null);
      this.errorCodigo.set('');
      this.solicitandoCodigo.set(e.fila.req.id);
      return;
    }
    if (a.id === 'APROBAR') {
      this.abrirFirma([e.fila], false);
      return;
    }
    if (a.id === 'GENERAR_OC') {
      this.ctx.ocConsultaId.set(null);
      this.ctx.ocRequerimientoId.set(e.fila.req.id);
    }
    if (a.id === 'RECIBIR') this.ctx.recepcionRequerimientoId.set(e.fila.req.id);
    const destino = DESTINO[a.id];
    if (destino) this.atajos.irA(destino);
    else this.ctx.abrirExpediente(e.fila.req.id);
  }
}
