import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HOMOLOGOS } from '../../data/seed.mock';
import { codigoTipoProducto } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';
import { RevisionService } from '../../services/revision.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { ExistenciasModalComponent } from './existencias-modal.component';

/**
 * Validación de Planeación por insumo (WI-035, tableros Detalle / DetalleExistencias / DetalleHomologo):
 * existencia (con lupa al modal), producto homólogo (lista filtrable) y «¿Cubre la necesidad?»; «Confirmar validación»
 * decide: todos cubren → Atendido sin compra; si no → Verificado. Solo edita Planeación mientras el requerimiento está Aprobado.
 */
@Component({
  selector: 'app-validacion-planeacion',
  standalone: true,
  imports: [ExistenciasModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="vp" data-testid="validacion-planeacion">
      <h4>Insumos solicitados</h4>
      <table class="vp-tabla" data-testid="vp-insumos">
        <thead><tr><th>#</th><th>Nombre del producto requerido</th><th>Cantidad</th><th>Existencia</th><th>Producto homólogo</th><th>¿Cubre la necesidad?</th></tr></thead>
        <tbody>
          @for (f of filas(); track f.linea) {
            <tr data-testid="vp-fila">
              <td>{{ f.linea + 1 }}</td>
              <td>{{ f.nombre }}@if (f.nuevo) { <span class="vp-chip">No codificado</span> }</td>
              <td>{{ f.cantidad }}</td>
              <td>
                @if (f.productoId) {
                  <span data-testid="vp-existencia">{{ f.existencia }}</span>
                  <button type="button" class="vp-lupa" data-testid="vp-lupa" aria-label="Ver existencias y antecedentes" (click)="verExistencias.set(f.productoId)">🔍</button>
                } @else { — }
              </td>
              <td class="vp-homologo">
                @if (editable()) {
                  <input type="text" data-testid="vp-homologo" placeholder="Buscar homólogo" autocomplete="off"
                    [value]="abierta() === f.linea ? consulta() : f.homologoNombre" (focus)="abrir(f.linea)" (input)="consulta.set($any($event.target).value)" (blur)="cerrarLista()" />
                  @if (abierta() === f.linea) {
                    <div class="vp-lista" data-testid="vp-homologos" (mousedown)="$event.preventDefault()">
                      <div class="vp-cab">Homólogos de {{ f.nombre }} · {{ homologosFiltrados().length }} de {{ f.homologos.length }}</div>
                      @for (h of homologosFiltrados(); track h.id) {
                        <button type="button" data-testid="vp-homologo-opcion" (click)="elegirHomologo(f.linea, h.id)">{{ h.nombre }} — {{ h.disponible > 0 ? h.disponible + ' disponibles' : 'Sin existencia' }}</button>
                      } @empty { <p class="vp-vacio">{{ f.homologos.length ? 'Sin coincidencias.' : 'Sin homólogo.' }}</p> }
                    </div>
                  }
                } @else { {{ f.homologoNombre || '—' }} }
              </td>
              <td class="vp-cubre">
                @if (editable()) {
                  <label><input type="radio" [name]="'cubre-' + f.linea" data-testid="vp-cubre-si" [checked]="f.cubre === true" (change)="cubre(f.linea, true)" /> Sí</label>
                  <label><input type="radio" [name]="'cubre-' + f.linea" data-testid="vp-cubre-no" [checked]="f.cubre === false" (change)="cubre(f.linea, false)" /> No</label>
                } @else { {{ f.cubre === true ? 'Sí' : f.cubre === false ? 'No' : '—' }} }
              </td>
            </tr>
          }
        </tbody>
      </table>
      <p class="vp-resumen" data-testid="vp-resumen">
        Validación de Planeación: {{ resumen().validados }} de {{ resumen().total }} insumos validados · Sí cubre {{ resumen().cubren }} · No cubre {{ resumen().noCubren }} · Sin validar {{ resumen().sinValidar }}
      </p>
      @if (error()) { <p class="vp-error" data-testid="vp-error">{{ error() }}</p> }
      @if (editable()) {
        <button type="button" class="vp-confirmar" data-testid="vp-confirmar" (click)="confirmar()">Confirmar validación</button>
      }
      @if (verExistencias(); as pid) { <app-existencias-modal [productoId]="pid" (cerrar)="verExistencias.set(null)" /> }
    </section>
  `,
  styles: `
    .vp h4 { margin: 12px 0 6px; font-size: 13px; }
    .vp-tabla { width: 100%; border-collapse: collapse; font-size: 12px; }
    .vp-tabla th { background: #d4e4f4; text-align: left; padding: 6px 8px; } .vp-tabla td { padding: 6px 8px; border-bottom: 1px solid #eceef0; vertical-align: top; }
    .vp-chip { margin-left: 6px; padding: 1px 8px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 10px; font-weight: 600; }
    .vp-lupa { border: 0; background: none; cursor: pointer; }
    .vp-homologo { position: relative; } .vp-homologo input { width: 100%; box-sizing: border-box; padding: 4px 8px; border: 1px solid #dee1e4; border-radius: 8px; font: inherit; }
    .vp-lista { position: absolute; z-index: 5; left: 0; right: 0; background: #fff; border: 1px solid #dee1e4; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,.12); max-height: 180px; overflow: auto; }
    .vp-lista button { display: block; width: 100%; text-align: left; padding: 6px 8px; border: 0; background: none; font: inherit; cursor: pointer; } .vp-lista button:hover { background: #eff6ff; }
    .vp-cab, .vp-vacio { padding: 6px 8px; color: #6b7480; margin: 0; }
    .vp-cubre label { margin-right: 10px; }
    .vp-resumen { margin: 10px 0; font-size: 12px; color: #24354e; } .vp-error { color: #b91c1c; font-size: 12px; }
    .vp-confirmar { height: 37px; padding: 0 16px; border-radius: 12px; border: 1px solid #226cb6; background: #226cb6; color: #fff; font: inherit; font-weight: 500; cursor: pointer; }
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
  readonly resumen = computed(() => { this.revision.registros(); return this.revision.resumenValidacion(this.req().id); });

  readonly filas = computed(() => {
    this.revision.registros();
    const r = this.req();
    const val = this.revision.insumosDe(r.id);
    return r.items.map((it, linea) => {
      const p = it.productoId ? this.catalogo.producto(it.productoId) : undefined;
      const homologos = p ? this.homologosDe(p.id, r.tipoProducto ?? 'INSUMO') : [];
      return {
        linea, productoId: it.productoId, nuevo: it.productoId === null, nombre: p?.nombre ?? it.descripcionNuevo ?? '', cantidad: it.cantidad,
        existencia: p ? this.inventario.existenciaTotal(p.id) : 0, homologos,
        homologoNombre: this.catalogo.producto(val[linea].homologoId ?? -1)?.nombre ?? '', cubre: val[linea].cubre
      };
    });
  });
  readonly homologosFiltrados = computed(() => {
    const f = this.filas().find((x) => x.linea === this.abierta());
    const t = this.consulta().trim().toLowerCase();
    return (f?.homologos ?? []).filter((h) => !t || h.nombre.toLowerCase().includes(t));
  });

  /** Homólogos: los registrados para el producto (`HOMOLOGOS`); sin registro, otros productos activos del mismo tipo. */
  private homologosDe(productoId: number, tipo: Parameters<typeof codigoTipoProducto>[0]) {
    const registrados = HOMOLOGOS[productoId];
    return this.catalogo.productos(codigoTipoProducto(tipo)).filter((p) => p.id !== productoId && (!registrados || registrados.includes(p.id)))
      .map((p) => ({ id: p.id, nombre: p.nombre, disponible: this.inventario.existenciaTotal(p.id) }));
  }

  abrir(linea: number): void { this.abierta.set(linea); this.consulta.set(''); }
  cerrarLista(): void { this.abierta.set(null); }
  elegirHomologo(linea: number, id: number): void { this.ejecutar(() => this.revision.validarInsumo(this.req().id, linea, { homologoId: id })); this.abierta.set(null); }
  cubre(linea: number, v: boolean): void { this.ejecutar(() => this.revision.validarInsumo(this.req().id, linea, { cubre: v })); }
  confirmar(): void { this.ejecutar(() => this.revision.confirmarValidacion(this.req().id)); }

  private ejecutar(fn: () => unknown): void {
    this.error.set('');
    try { fn(); } catch (e) { this.error.set(e instanceof ServicioError || e instanceof Error ? e.message : 'No se pudo guardar.'); }
  }
}
