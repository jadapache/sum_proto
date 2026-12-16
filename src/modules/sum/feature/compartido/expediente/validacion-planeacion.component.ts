import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { HOMOLOGOS } from '../../../data-access/data/seed.mock';
import { FORMAS_FACTURACION, codigoTipoProducto } from '../../../domain/models/enums';
import { Requerimiento } from '../../../domain/models/requerimiento.model';
import { CatalogoService } from '../../../data-access/services/catalogo.service';
import { InventarioService } from '../../../data-access/services/inventario.service';
import { RevisionService } from '../../../data-access/services/revision.service';
import { ServicioError } from '../../../data-access/services/servicio-error';
import { UsuarioService } from '../../../data-access/services/usuario.service';
import { ExistenciasModalComponent } from './existencias-modal.component';

/**
 * «Insumos solicitados» del expediente con la validación de Planeación por insumo (WI-035, tableros Detalle /
 * DetalleExistencias / DetalleHomologo): datos de cada insumo, existencia (con lupa al modal), producto homólogo
 * (desplegable con filtro) y «¿Cubre la necesidad?». El resumen «Validación de Planeación» y «Confirmar validación»
 * aparecen desde Aprobado; «Confirmar» decide: todos cubren → Atendido sin compra; si no → Verificado.
 * Solo Planeación edita, y solo mientras el requerimiento está Aprobado; para los demás es de solo lectura.
 */
@Component({
  selector: 'app-validacion-planeacion',
  standalone: true,
  imports: [ExistenciasModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="vp" data-testid="validacion-planeacion">
      <h4>Insumos solicitados</h4>
      <div class="vp-caja">
        <table class="vp-tabla" data-testid="vp-insumos">
          <tr>
            <th rowspan="2">#</th><th rowspan="2">Nombre del producto requerido</th><th rowspan="2">Marca y especificaciones</th>
            <th rowspan="2">Nombre del paciente</th><th rowspan="2" class="n">Cantidad</th><th rowspan="2">Presentación</th>
            <th rowspan="2">Forma de facturación</th><th colspan="2" class="c">Consumo constante</th><th rowspan="2" class="n">Existencia</th>
            <th rowspan="2">Producto homólogo</th><th rowspan="2" class="c">¿Cubre la necesidad?</th>
          </tr>
          <tr><th class="c sub">Sí / No</th><th class="n sub">Cant. mensual</th></tr>
          @for (f of filas(); track f.linea) {
            <tr data-testid="fila-item">
              <td>{{ f.linea + 1 }}</td>
              <td>{{ f.nombre }}@if (f.nuevo) { <span class="vp-chip">No codificado</span> }
                @if (f.codigo) { <div class="vp-cod">{{ f.codigo }}</div> }</td>
              <td class="vp-gris">{{ f.especificaciones || '—' }}</td>
              <td>{{ f.paciente || '—' }}</td>
              <td class="n">{{ f.cantidad }}</td>
              <td>{{ f.presentacion }}</td>
              <td>{{ f.facturacion }}</td>
              <td class="c">{{ f.constante ? 'Sí' : 'No' }}</td>
              <td class="n">{{ f.constante && f.mensual !== null ? f.mensual : '—' }}</td>
              <td class="n">
                @if (f.productoId) {
                  <span class="vp-exist"><b data-testid="vp-existencia">{{ f.existencia }}</b>
                    <button type="button" class="vp-lupa" data-testid="vp-lupa" aria-label="Ver existencias y antecedentes" (click)="verExistencias.set(f.productoId)">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#226cb6" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>
                    </button></span>
                } @else { — }
              </td>
              <td class="vp-homologo">
                @if (editable()) {
                  <button type="button" class="vp-select" data-testid="vp-homologo-boton" [class.abierto]="abierta() === f.linea" [class.vacio]="!f.homologoNombre"
                    (click)="alternar(f.linea, $event)">{{ f.homologoNombre || 'Sin homólogo' }} <span class="vp-flecha">{{ abierta() === f.linea ? '▴' : '▾' }}</span></button>
                  @if (abierta() === f.linea) {
                    <div class="vp-lista" data-testid="vp-homologos" [style.top.px]="posLista().top" [style.bottom.px]="posLista().bottom" [style.left.px]="posLista().left" [style.max-height.px]="posLista().alto">
                      <div class="vp-filtro">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#5e5e5e" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>
                        <input type="text" data-testid="vp-homologo" placeholder="Buscar homólogo" autocomplete="off" [value]="consulta()" (input)="consulta.set($any($event.target).value)" />
                      </div>
                      <button type="button" class="vp-op vp-sin" data-testid="vp-sin-homologo" (click)="elegirHomologo(f.linea, null)">Sin homólogo</button>
                      @for (h of homologosFiltrados(); track h.id) {
                        <button type="button" class="vp-op" data-testid="vp-homologo-opcion" [attr.data-nombre]="h.nombre" [class.sel]="h.nombre === f.homologoNombre" (click)="elegirHomologo(f.linea, h.id)">
                          <span class="vp-op-txt"><span class="vp-op-nom">{{ h.nombre }}</span><span class="vp-cod">{{ h.codigo }}</span></span>
                          <span class="vp-disp" [class.sin]="h.disponible <= 0">{{ h.disponible > 0 ? h.disponible + ' disp.' : 'Sin existencia' }}</span>
                        </button>
                      } @empty { <p class="vp-vacio">{{ f.homologos.length ? 'Sin coincidencias.' : 'No hay productos para elegir.' }}</p> }
                    </div>
                  }
                } @else { <span data-testid="vp-homologo-valor">{{ f.homologoNombre || 'Sin homólogo' }}</span> }
              </td>
              <td class="c">
                @if (editable()) {
                  <span class="vp-sino">
                    <button type="button" data-testid="vp-cubre-si" [class.on]="f.cubre === true" (click)="cubre(f.linea, true)">Sí</button>
                    <button type="button" data-testid="vp-cubre-no" [class.on]="f.cubre === false" (click)="cubre(f.linea, false)">No</button>
                  </span>
                } @else { {{ f.cubre === true ? 'Sí' : f.cubre === false ? 'No' : '—' }} }
              </td>
            </tr>
          }
        </table>
      </div>
      @if (conResumen()) {
        <div class="vp-resumen" data-testid="vp-resumen">
          <div class="vp-res-txt">
            <b>Validación de Planeación</b><span class="vp-gris">{{ resumen().validados }} de {{ resumen().total }} insumos validados</span>
            <span class="vp-pill si">Sí cubre {{ resumen().cubren }}</span><span class="vp-pill no">No cubre {{ resumen().noCubren }}</span>
            <span class="vp-pill sv">Sin validar {{ resumen().sinValidar }}</span>
          </div>
          @if (editable()) {
            <button type="button" class="vp-confirmar" data-testid="vp-confirmar" [disabled]="resumen().sinValidar > 0" (click)="confirmar()">Confirmar validación</button>
          }
        </div>
      }
      @if (error()) { <p class="vp-error" data-testid="vp-error">{{ error() }}</p> }
      @if (verExistencias(); as pid) { <app-existencias-modal [productoId]="pid" (cerrar)="verExistencias.set(null)" /> }
    </section>
  `,
  styles: `
    .vp h4 { margin: 0 0 6px; font-size: 13px; }
    .vp-caja { border: 1px solid #dee1e4; border-radius: 12px; overflow: auto; }
    .vp-tabla { width: 100%; min-width: 1500px; border-collapse: collapse; }
    .vp-tabla th { text-align: left; padding: 10px 12px; font-size: 13px; font-weight: 700; color: #14304f; background: #d7e5f2; border-bottom: 1px solid #dee1e4; white-space: nowrap; }
    .vp-tabla th.sub { font-size: 12px; padding: 6px 12px; }
    .vp-tabla td { padding: 10px 12px; font-size: 12.5px; border-bottom: 1px solid #dee1e4; vertical-align: middle; white-space: nowrap; }
    .vp-tabla .n { text-align: right; } .vp-tabla .c { text-align: center; }
    .vp-cod { font-size: 11.5px; color: #5e5e5e; margin-top: 2px; }
    .vp-gris { color: #5e5e5e; }
    .vp-chip { margin-left: 6px; padding: 1px 8px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 10px; font-weight: 600; }
    .vp-exist { display: inline-flex; align-items: center; gap: 8px; } .vp-exist b { font-weight: 600; }
    .vp-lupa { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 9px; border: 1px solid #dee1e4; background: #fff; cursor: pointer; padding: 0; }
    .vp-homologo { position: relative; }
    .vp-select { display: inline-flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 170px; height: 30px; padding: 0 10px;
      border: 1px solid #dee1e4; border-radius: 10px; background: #fff; font: inherit; font-size: 12px; color: #24354e; cursor: pointer; }
    .vp-select.vacio { color: #6b7480; } .vp-select.abierto { border: 1.5px solid #226cb6; box-shadow: 0 0 0 3px #d7e5f2; }
    .vp-flecha { color: #5e5e5e; }
    .vp-lista { position: fixed; z-index: 1700; width: 380px; overflow-y: auto; background: #fff; border: 1px solid #dee1e4; border-radius: 14px;
      box-shadow: 0 16px 40px rgba(13, 21, 32, .25); white-space: normal; }
    .vp-filtro { display: flex; align-items: center; gap: 8px; margin: 10px; padding: 0 12px; height: 36px; border: 1.5px solid #226cb6; border-radius: 12px; }
    .vp-filtro input { flex: 1; border: 0; outline: 0; font: inherit; font-size: 13px; color: #24354e; }
    .vp-cab { padding: 0 14px 6px; font-size: 11.5px; color: #5e5e5e; }
    .vp-op { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 14px; border: 0; border-top: 1px solid #eceef0;
      background: #fff; font: inherit; text-align: left; cursor: pointer; }
    .vp-op:hover, .vp-op.sel { background: #eaf2fb; }
    .vp-op-txt { display: flex; flex-direction: column; gap: 1px; } .vp-op-nom { font-size: 13px; color: #14304f; font-weight: 500; } .vp-op.sel .vp-op-nom { font-weight: 600; }
    .vp-disp { padding: 2px 9px; border-radius: 9px; font-size: 11px; font-weight: 600; background: #d4edda; color: #166534; white-space: nowrap; }
    .vp-disp.sin { background: #e3e8ee; color: #334155; }
    .vp-sin { font-size: 13px; color: #5e5e5e; }
    .vp-vacio { padding: 6px 14px; margin: 0; font-size: 12px; color: #5e5e5e; }
    .vp-sino { display: inline-flex; gap: 4px; }
    .vp-sino button { height: 28px; padding: 0 10px; border-radius: 9px; border: 1px solid #dee1e4; background: #fff; font: inherit; font-size: 12px; color: #24354e; cursor: pointer; }
    .vp-sino button.on { border-color: #226cb6; background: #226cb6; color: #fff; font-weight: 600; }
    .vp-resumen { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 12px; padding: 12px 16px;
      border: 1px solid #a8c8e4; border-radius: 14px; background: #f6faff; }
    .vp-res-txt { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12.5px; color: #24354e; } .vp-res-txt b { font-weight: 600; }
    .vp-pill { padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; }
    .vp-pill.si { background: #d4edda; color: #166534; } .vp-pill.no { background: #d7e5f2; color: #094e95; } .vp-pill.sv { background: #e3e8ee; color: #334155; }
    .vp-confirmar { display: inline-flex; align-items: center; height: 34px; padding: 0 14px; border-radius: 12px; font: inherit; font-size: 13px; font-weight: 500;
      background: #226cb6; color: #fff; border: 1px solid #226cb6; cursor: pointer; }
    .vp-confirmar:disabled { background: #e3e8ee; color: #8a94a3; border-color: #e3e8ee; cursor: not-allowed; }
    .vp-error { color: #b91c1c; font-size: 12px; }
  `
})
export class ValidacionPlaneacionComponent {
  private readonly revision = inject(RevisionService);
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);
  private readonly usuarios = inject(UsuarioService);

  readonly req = input.required<Requerimiento>();
  readonly abierta = signal<number | null>(null);
  readonly consulta = signal('');
  readonly verExistencias = signal<number | null>(null);
  readonly error = signal('');

  /** Solo Planeación edita, y solo con el requerimiento Aprobado. */
  readonly editable = computed(() => this.usuarios.actor() === 'ACT-11' && this.req().etapa === 'APROBADO' && !this.req().cancelacion);
  /** El resumen de la validación existe desde la revisión de Planeación (Aprobado en adelante). */
  readonly conResumen = computed(() => !['BORRADOR', 'ENVIADO', 'PENDIENTE_APROBACION', 'DEVUELTO', 'RECHAZADO'].includes(this.req().etapa));
  readonly resumen = computed(() => { this.revision.registros(); return this.revision.resumenValidacion(this.req().id); });

  readonly filas = computed(() => {
    this.revision.registros();
    const r = this.req();
    const val = this.revision.insumosDe(r.id);
    return r.items.map((it, linea) => {
      const p = it.productoId ? this.catalogo.producto(it.productoId) : undefined;
      const homologos = p ? this.homologosDe(p.id, r.tipoProducto ?? 'INSUMO') : [];
      const v = val[linea] ?? { homologoId: null, cubre: null };
      return {
        linea, productoId: it.productoId, nuevo: it.productoId === null, nombre: p?.nombre ?? it.descripcionNuevo ?? '', codigo: p?.codigo ?? '',
        especificaciones: it.especificaciones ?? '', paciente: it.formaFacturacion === 'VENTA_PACIENTE' ? (it.nombrePaciente ?? '') : '', cantidad: it.cantidad,
        presentacion: this.catalogo.presentaciones().find((x) => x.id === it.presentacionId)?.nombre ?? '',
        facturacion: FORMAS_FACTURACION.find((x) => x.id === it.formaFacturacion)?.nombre ?? '—',
        constante: it.modalidadConsumo === 'CONSTANTE', mensual: it.cantidadMensual ?? null,
        existencia: p ? this.inventario.existenciaTotal(p.id) : 0, homologos,
        homologoNombre: this.catalogo.producto(v.homologoId ?? -1)?.nombre ?? '', cubre: v.cubre
      };
    });
  });
  readonly homologosFiltrados = computed(() => {
    const f = this.filas().find((x) => x.linea === this.abierta());
    const t = this.consulta().trim().toLowerCase();
    return (f?.homologos ?? []).filter((h) => !t || h.nombre.toLowerCase().includes(t) || h.codigo.toLowerCase().includes(t));
  });

  /** Todos los productos del tipo (menos el propio); los homólogos registrados (`HOMOLOGOS`) van primero y «Sin homólogo» se ofrece arriba. */
  private homologosDe(productoId: number, tipo: Parameters<typeof codigoTipoProducto>[0]) {
    const registrados = HOMOLOGOS[productoId] ?? [];
    return this.catalogo.productos(codigoTipoProducto(tipo)).filter((p) => p.id !== productoId)
      .sort((a, b) => Number(registrados.includes(b.id)) - Number(registrados.includes(a.id)) || a.nombre.localeCompare(b.nombre))
      .map((p) => ({ id: p.id, nombre: p.nombre, codigo: p.codigo, disponible: this.inventario.existenciaTotal(p.id) }));
  }

  /** Posición de la lista en la ventana: la tabla tiene scroll y recortaría una lista absoluta. */
  constructor() {
    // La lista es fija en la ventana: si se desplaza el panel o la tabla, se cierra para no quedar flotando lejos del campo.
    const alDesplazar = (e: Event) => {
      if (this.abierta() === null) return;
      if (e.target instanceof Element && e.target.closest('.vp-lista')) return;
      this.abierta.set(null);
    };
    document.addEventListener('scroll', alDesplazar, true);
    window.addEventListener('resize', alDesplazar);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('scroll', alDesplazar, true);
      window.removeEventListener('resize', alDesplazar);
    });
  }

  readonly posLista = signal<{ top: number | null; bottom: number | null; left: number; alto: number }>({ top: 0, bottom: null, left: 0, alto: 360 });

  alternar(linea: number, ev?: Event): void {
    this.consulta.set('');
    const r = (ev?.currentTarget as HTMLElement | null)?.getBoundingClientRect();
    if (r) {
      // Abre hacia donde haya más espacio en la ventana y se desplaza por dentro si no cabe.
      const abajo = window.innerHeight - r.bottom - 12;
      const arriba = r.top - 12;
      const left = Math.max(8, r.right - 380);
      this.posLista.set(abajo >= 260 || abajo >= arriba
        ? { top: r.bottom + 4, bottom: null, left, alto: Math.min(360, abajo) }
        : { top: null, bottom: window.innerHeight - r.top + 4, left, alto: Math.min(360, arriba) });
    }
    this.abierta.update((a) => (a === linea ? null : linea));
  }
  elegirHomologo(linea: number, id: number | null): void {
    this.ejecutar(() => this.revision.validarInsumo(this.req().id, linea, { homologoId: id }));
    this.abierta.set(null);
  }
  cubre(linea: number, v: boolean): void { this.ejecutar(() => this.revision.validarInsumo(this.req().id, linea, { cubre: v })); }
  confirmar(): void { this.ejecutar(() => this.revision.confirmarValidacion(this.req().id)); }

  private ejecutar(fn: () => unknown): void {
    this.error.set('');
    try { fn(); } catch (e) { this.error.set(e instanceof ServicioError || e instanceof Error ? e.message : 'No se pudo guardar.'); }
  }
}
