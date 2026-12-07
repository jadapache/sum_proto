import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { AtajosService } from '../../../../core/atajos/atajos.service';
import { AccionId, accionDeFila } from '../../domain/accion-fila';
import { FiltroEstado, OPCIONES_ESTADO } from '../../domain/bandeja';
import {
  FILTROS_REQ_VACIOS, FiltrosRequerimientos, OPCIONES_PERIODO, PeriodoRequerimientos, aplicarFiltrosRequerimientos, filtrosActivos
} from '../../domain/filtros-requerimientos';
import { resumenItems } from '../../domain/items-requerimiento';
import { NIVELES_PRIORIDAD, NivelPrioridad, TIPOS_PRODUCTO, ordenNivelPrioridad } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { AccionFila, ColumnaGrilla, EventoAccion, GrillaComponent } from '../../shared/grilla/grilla.component';
import { BarraFiltrosComponent } from '../../shared/grilla/barra-filtros.component';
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
  REVISAR: 'mnu_sum_proc_soli_spen',
  GESTIONAR_COTIZACION: 'mnu_sum_proc_comp_coti',
  SOLICITAR_CODIGO: 'mnu_sum_conf_actp',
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
  imports: [BarraFiltrosComponent, GrillaComponent, FiltroAccionComponent],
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
      <app-filtro-accion bf-extra etiqueta="Requieren mi acción" [contador]="contadorAccion()" [activo]="filtros().requierenAccion"
        (activoChange)="aplicar({ requierenAccion: $event })" />
    </app-barra-filtros>

    <app-grilla titulo="Requerimientos" [columnas]="columnas" [filas]="filas()" [idDe]="idDe" [seleccionable]="true"
      [accionDe]="accionDe" [ordenPorDefecto]="porDefecto"
      [vacio]="hayFiltros() ? 'No hay requerimientos para los filtros indicados.' : 'No hay requerimientos registrados.'"
      (abrir)="abrirExpediente($event)" (accion)="ejecutar($event)" />
  `,
  styles: `
    app-consultar-requerimientos { display: flex; flex-direction: column; gap: 16px; }
  `
})
export class ConsultarRequerimientosComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly exp = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);
  private readonly atajos = inject(AtajosService);
  private readonly ctx = inject(RequerimientoContextService);

  readonly estados = OPCIONES_ESTADO;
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
    return accionDeFila(r, u.actor, u.usuario, u.ubicacionId, r.items.every((i) => i.productoId !== null));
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
    const destino = DESTINO[a.id];
    if (destino) this.atajos.irA(destino);
    else this.ctx.abrirExpediente(e.fila.req.id);
  }
}
