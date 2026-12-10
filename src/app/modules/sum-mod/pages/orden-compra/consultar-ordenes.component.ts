import { AlertaComponent } from '../../shared/alerta/alerta.component';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FILTROS_OC_VACIOS, FiltrosOrdenes, filtrarOrdenes, hayFiltrosOrdenes } from '../../domain/filtros-ordenes';
import { OrdenCompra, SEDES_ENTREGA, lineasDeOc } from '../../models/orden-compra.model';
import { CotizacionService } from '../../services/cotizacion.service';
import { EnvioOcService } from '../../services/envio-oc.service';
import { OrdenCompraService } from '../../services/orden-compra.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { BarraFiltrosComponent } from '../../shared/grilla/barra-filtros.component';
import { AccionFila, ColumnaGrilla, EventoAccion, GrillaComponent } from '../../shared/grilla/grilla.component';

const pesos = (n: number) => '$ ' + Math.round(n).toLocaleString('es-CO');
const ICONO_VER = 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z';

type EstadoEnvio = 'Enviada' | 'Enviando…' | 'Error de envío';

export interface FilaOc {
  oc: OrdenCompra;
  numero: string;
  solicitud: string;
  proveedor: string;
  proveedorId: number;
  /** Solo para buscar: una OC puede traer varios insumos y no cabe en la grilla. */
  insumo: string;
  total: number;
  sede: string;
  fecha: string;
  envio: EstadoEnvio;
  origen: 'SOLICITUD' | 'INDEPENDIENTE';
}

const CHIP_ENVIO: Record<EstadoEnvio, { fondo: string; texto: string }> = {
  Enviada: { fondo: '#dcfce7', texto: '#166534' },
  'Enviando…': { fondo: '#e0efff', texto: '#14538f' },
  'Error de envío': { fondo: '#fee2e2', texto: '#991b1b' }
};

/**
 * Orden de compra › Consultar Orden: una fila por OC emitida (con o sin solicitud). Tras emitir en «Crear Orden» llega aquí
 * con el número de la OC filtrado y el aviso del envío; «Ver orden» abre el detalle en la misma pantalla.
 */
@Component({
  selector: 'app-consultar-ordenes',
  standalone: true,
  imports: [AlertaComponent, BarraFiltrosComponent, GrillaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css'],
  styles: `:host { display: flex; flex-direction: column; gap: 16px; }`,
  template: `
    @if (ctx.mensajeOrdenes(); as m) { <app-alerta tipo="ok" data-testid="mensaje-ordenes">{{ m }}</app-alerta> }
    <app-barra-filtros (buscar)="buscar()" (limpiar)="limpiar()">
      <label class="bf-campo">N.º de OC
        <input type="text" placeholder="Ej. 14" maxlength="12" data-testid="f-numero" [value]="borrador().numero" (input)="editar({ numero: valor($event) })" />
      </label>
      <label class="bf-campo bf-campo--ancho">Buscar
        <input type="text" placeholder="Solicitud, insumo o proveedor" maxlength="80" data-testid="f-q" [value]="borrador().q" (input)="editar({ q: valor($event) })" />
      </label>
      <label class="bf-campo">Proveedor
        <select data-testid="f-proveedor" (change)="editar({ proveedorId: valor($event) ? +valor($event) : null })">
          <option value="" [selected]="borrador().proveedorId === null">Todos</option>
          @for (p of proveedores; track p.id) { <option [value]="p.id" [selected]="p.id === borrador().proveedorId">{{ p.nombre }}</option> }
        </select>
      </label>
      <label class="bf-campo">Sede
        <select data-testid="f-sede" (change)="editar({ sede: valor($event) })">
          <option value="" [selected]="!borrador().sede">Todas</option>
          @for (s of sedes; track s) { <option [value]="s" [selected]="s === borrador().sede">{{ s }}</option> }
        </select>
      </label>
      <label class="bf-campo">Origen
        <select data-testid="f-origen" (change)="editar({ origen: $any(valor($event)) })">
          <option value="" [selected]="!borrador().origen">Todos</option>
          <option value="SOLICITUD" [selected]="borrador().origen === 'SOLICITUD'">Con solicitud</option>
          <option value="INDEPENDIENTE" [selected]="borrador().origen === 'INDEPENDIENTE'">Sin solicitud</option>
        </select>
      </label>
    </app-barra-filtros>

    @if (!ocultarGrilla()) {
    <app-grilla titulo="Órdenes de compra" [columnas]="columnas" [filas]="filas()" [idDe]="idDe" [accionDe]="accionDe"
      [ordenPorDefecto]="porDefecto" [vacio]="hayFiltros() ? 'No hay órdenes de compra para los filtros indicados.' : 'No hay órdenes de compra emitidas.'"
      (abrir)="ver($event)" (accion)="ver($event.fila)" />
    }
  `
})
export class ConsultarOrdenesComponent {
  /** Con el detalle de una OC abierto debajo, la lista se oculta y quedan solo los filtros. */
  readonly ocultarGrilla = input(false);
  readonly ctx = inject(RequerimientoContextService);
  private readonly svc = inject(OrdenCompraService);
  private readonly cot = inject(CotizacionService);
  private readonly envios = inject(EnvioOcService);

  readonly proveedores = this.cot.proveedores();
  readonly sedes = Object.keys(SEDES_ENTREGA);
  /** Lo escrito en la barra; solo se aplica al pulsar «Buscar» (o Enter). */
  readonly borrador = signal<FiltrosOrdenes>({ ...this.ctx.filtrosOrdenes() });
  readonly filtros = this.ctx.filtrosOrdenes;
  readonly hayFiltros = computed(() => hayFiltrosOrdenes(this.filtros()));

  readonly columnas: readonly ColumnaGrilla<FilaOc>[] = [
    { clave: 'numero', titulo: 'OC', tipo: 'enlace', valor: (f) => f.numero, orden: (f) => Number(f.numero) },
    { clave: 'solicitud', titulo: 'Solicitud', valor: (f) => f.solicitud, orden: (f) => Number(f.solicitud) || 0 },
    { clave: 'proveedor', titulo: 'Proveedor', valor: (f) => f.proveedor },
    { clave: 'total', titulo: 'Valor total', valor: (f) => pesos(f.total), orden: (f) => f.total },
    { clave: 'sede', titulo: 'Sede', valor: (f) => f.sede },
    { clave: 'fecha', titulo: 'Fecha', valor: (f) => f.fecha, orden: (f) => f.oc.fecha },
    { clave: 'envio', titulo: 'Envío', tipo: 'chip', valor: (f) => f.envio, chip: (f) => CHIP_ENVIO[f.envio] }
  ];
  readonly idDe = (f: FilaOc) => f.oc.id;
  readonly accionDe = (): AccionFila => ({ texto: 'Ver orden', icono: ICONO_VER });
  /** Sin orden elegido: la más reciente primero. */
  readonly porDefecto = (a: FilaOc, b: FilaOc) => b.oc.fecha.localeCompare(a.oc.fecha);

  private readonly todas = computed<FilaOc[]>(() => {
    this.envios.envios();
    return this.svc.ordenes().filter((o) => o.estado === 'EMITIDA' && !!o.numero).map((oc) => ({
      oc, numero: oc.numero!, solicitud: oc.requerimientoNumero ?? 'Sin solicitud',
      proveedor: this.cot.proveedor(oc.proveedorId)?.nombre ?? String(oc.proveedorId), proveedorId: oc.proveedorId,
      insumo: lineasDeOc(oc).length > 1 ? lineasDeOc(oc).map((l) => l.insumo).join(', ') : oc.insumo,
      total: oc.valorTotal, sede: oc.sedeEntregaId ?? '', fecha: oc.fecha.slice(0, 10),
      envio: this.estadoEnvio(oc), origen: oc.requerimientoId ? 'SOLICITUD' as const : 'INDEPENDIENTE' as const
    }));
  });
  readonly filas = computed(() => filtrarOrdenes(this.todas(), this.filtros()));

  constructor() {
    // Si otra pantalla fija los filtros (p. ej. al emitir), la barra los refleja.
    effect(() => this.borrador.set({ ...this.ctx.filtrosOrdenes() }));
  }

  valor(e: Event): string { return (e.target as HTMLInputElement | HTMLSelectElement).value; }
  editar(parcial: Partial<FiltrosOrdenes>): void { this.borrador.update((b) => ({ ...b, ...parcial })); }
  buscar(): void { this.ctx.ocConsultaId.set(null); this.ctx.mensajeOrdenes.set(''); this.ctx.filtrosOrdenes.set({ ...this.borrador() }); }
  limpiar(): void { this.ctx.ocConsultaId.set(null); this.ctx.mensajeOrdenes.set(''); this.ctx.filtrosOrdenes.set({ ...FILTROS_OC_VACIOS }); }
  ver(f: FilaOc | EventoAccion<FilaOc>['fila']): void { this.ctx.ocConsultaId.set(f.oc.id); }

  /** Misma lectura que el detalle: sin registro de envío una OC de demo cuenta como enviada. */
  private estadoEnvio(oc: OrdenCompra): EstadoEnvio {
    const envio = this.envios.envioDe(oc.requerimientoId ?? oc.id);
    if (envio?.estado === 'ERROR') return 'Error de envío';
    return envio || oc.requerimientoId?.startsWith('demo-') ? 'Enviada' : 'Enviando…';
  }
}
