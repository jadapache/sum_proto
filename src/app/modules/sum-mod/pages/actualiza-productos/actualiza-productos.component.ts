import { ACTORES_COMPRAS } from '../../models/enums';
import { CampoFechaComponent } from '../../../../shared/components/filtros/campo-fecha.component';
import { desdeFile, ArchivoEntrada } from '../../domain/pdf';
import { NIVELES_RIESGO, NivelRiesgo, udiObligatorio } from '../../models/documentacion-sanitaria.model';
import { DocumentacionSanitariaService } from '../../services/documentacion-sanitaria.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SEDES_ACTIVACION } from '../../models/catalogacion.model';
import { CatalogacionService } from '../../services/catalogacion.service';
import { CatalogoService } from '../../services/catalogo.service';
import { ComparativoService } from '../../services/comparativo.service';
import { CotizacionService } from '../../services/cotizacion.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { ServicioError } from '../../services/servicio-error';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../../shared/expediente/expediente-drawer.component';
import { etiquetaEstado } from '../../domain/migracion-estados';
import { resumenItems } from '../../domain/items-requerimiento';

/**
 * FEATURE-015..017 Actualiza productos (mnu_sum_conf_actp): desde ADJUDICADO se continúa (catalogación o
 * asociación de proveedor) y el Auxiliar de Compras crea el código activándolo en todas las sedes.
 * Regla de codificación manual con validación de unicidad (Q-011 abierta).
 */
@Component({
  selector: 'app-actualiza-productos',
  standalone: true,
  imports: [ExpedienteDrawerComponent, CampoFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../shared/estilos/pantalla.css', '../cotizaciones/cotizaciones.css'],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-left">
          <h2 class="page-title">Actualiza productos</h2>
          <div class="breadcrumbs">Suministros / Configuración / <span class="active-crumb">Actualiza productos</span></div>
        </div>
      </div>
      <div class="content-body">
        @if (mensaje(); as m) {
          <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-cat">{{ m.texto }}</div>
        }
        <div class="msg aviso" data-testid="aviso-q011">Regla de codificación pendiente (Q-011): el código se digita y se valida su unicidad.</div>

        <div class="content-card">
          <h3 class="card-title">Adjudicados por continuar ({{ adjudicados().length }})</h3>
          @for (f of adjudicados(); track f.req.id) {
            <div class="req-cab" data-testid="fila-adjudicado">
              <button type="button" class="link titulo" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button>
              <span class="meta">{{ f.insumo }} · {{ f.proveedor }}</span>
              <span class="espacio"></span>
              <span class="chip">{{ f.req.items[0].productoId ? 'Insumo codificado: asociar proveedor' : 'Insumo nuevo: crear código' }}</span>
              @if (puedeContinuar()) { <button type="button" class="pri" data-testid="btn-continuar" (click)="continuar(f.req.id)">Continuar</button> }
            </div>
          } @empty { <p class="vacio" data-testid="sin-adjudicados">No hay requerimientos adjudicados.</p> }
        </div>

        <div class="content-card">
          <h3 class="card-title">En catalogación ({{ enCatalogacion().length }})</h3>
          @if (!esAnalista()) { <div class="msg aviso" data-testid="aviso-rol">Solo el Auxiliar de Compras crea códigos.</div> }
          @for (f of enCatalogacion(); track f.req.id) {
            <div class="tarjeta-req" data-testid="fila-catalogacion">
              <div class="req-cab">
                <button type="button" class="link titulo" (click)="ctx.abrirExpediente(f.req.id)">{{ f.req.numero }}</button>
                <span class="meta">{{ f.insumo }} · proveedor adjudicado: {{ f.proveedor }}</span>
              </div>
              @if (esAnalista()) {
                @if (!f.req.items[0].productoId) {
                  <div class="form-oferta" data-testid="form-soportes" style="margin-top:0;padding-top:0;border-top:0">
                    <p class="vacio ancho4" data-testid="estado-soportes">Soportes sanitarios (obligatorios para crear el código): {{ completa(f.req.id) ? 'completos' : 'incompletos' }}@if (doc(f.req.id); as d) { · riesgo {{ d.nivelRiesgo }} · INVIMA {{ d.invimaNumero }} (vigente hasta {{ d.invimaVigencia }}) }</p>
                    <label class="campo">Nivel de riesgo
                      <select data-testid="sel-riesgo" (change)="setRiesgo($event)">
                        @for (n of niveles; track n) { <option [value]="n" [selected]="n === riesgo()">{{ n }}</option> }
                      </select>
                    </label>
                    <label class="campo">Registro INVIMA<input data-testid="in-invima" (input)="set('invimaNumero', $event)" /></label>
                    <app-campo-fecha etiqueta="Vigencia INVIMA" testid="in-vigencia" [value]="form['invimaVigencia'] ?? ''" (valueChange)="setValor('invimaVigencia', $event)" />
                    <label class="campo">UDI @if (udiRequerido()) { (obligatorio) }<input data-testid="in-udi" (input)="set('udi', $event)" /></label>
                    <label class="campo ancho2">Ficha técnica (PDF)<input data-testid="in-ficha" type="file" accept="application/pdf,.pdf" (change)="archivo($event)" /></label>
                    <label class="prov ancho2"><input data-testid="chk-verificado" type="checkbox" (change)="verificado.set(!verificado())" />
                      <span><span class="nom">Verificación manual en el portal INVIMA</span><span class="det">Registro verificado por el analista</span></span></label>
                    <div class="acciones-form"><button type="button" class="btn-sec" data-testid="btn-cargar-doc" (click)="cargarSoportes(f.req.id)">Guardar soportes sanitarios</button></div>
                  </div>
                }
                <div class="form-oferta" style="margin-top:0;padding-top:0;border-top:0">
                  <label class="campo">Código<input data-testid="in-codigo" (input)="set('codigo', $event)" /></label>
                  <label class="campo">Código de barras<input data-testid="in-barras" (input)="set('codigoBarras', $event)" /></label>
                  <label class="campo ancho2">Nombre<input data-testid="in-nombre" [value]="f.insumo" (input)="set('nombre', $event)" /></label>
                  <p class="vacio ancho4">Se activará en {{ sedes }} y se asociará al proveedor adjudicado en una sola operación.</p>
                  <div class="acciones-form"><button type="button" class="pri" data-testid="btn-crear-codigo" (click)="crear(f.req.id, f.insumo, f.req.items[0].presentacionId)">Crear código</button></div>
                </div>
              }
            </div>
          } @empty { <p class="vacio" data-testid="sin-catalogacion">No hay requerimientos en catalogación.</p> }
        </div>

        <div class="content-card">
          <h3 class="card-title">Códigos creados ({{ svc.productos().length }})</h3>
          @if (svc.productos().length) {
            <table class="data-table" data-testid="tabla-codigos">
              <thead><tr><th>Código</th><th>Código de barras</th><th>Nombre</th><th>Riesgo</th><th>Sedes</th><th>Proveedor</th></tr></thead>
              <tbody>
                @for (p of svc.productos(); track p.id) {
                  <tr data-testid="fila-codigo">
                    <td>{{ p.codigo }}</td><td>{{ p.codigoBarras ?? '—' }}</td><td>{{ p.nombre }}</td><td>{{ p.nivelRiesgo ?? '—' }}</td>
                    <td>{{ sedesTexto(p.id) }}</td><td>{{ proveedorTexto(p.id) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else { <p class="vacio" data-testid="sin-codigos">Aún no se han creado códigos.</p> }
        </div>
      </div>
    </div>
    <app-expediente-drawer />
  `
})
export class ActualizaProductosComponent {
  readonly svc = inject(CatalogacionService);
  private readonly comparativo = inject(ComparativoService);
  private readonly cot = inject(CotizacionService);
  private readonly catalogo = inject(CatalogoService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly sedes = SEDES_ACTIVACION.join(', ');
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly form: Record<string, string> = {};
  private readonly sanitaria = inject(DocumentacionSanitariaService);
  readonly niveles = NIVELES_RIESGO;
  readonly riesgo = signal<NivelRiesgo>('IIA');
  readonly verificado = signal(false);
  readonly udiRequerido = computed(() => udiObligatorio(this.riesgo()));
  private ficha: ArchivoEntrada | null = null;

  readonly esAnalista = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly puedeContinuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly adjudicados = computed(() => this.svc.adjudicados().map((r) => this.fila(r)));
  readonly enCatalogacion = computed(() => this.svc.enCatalogacion().map((r) => this.fila(r)));

  private fila(r: import('../../models/requerimiento.model').Requerimiento) {
    const provId = this.comparativo.seleccionDe(r.id)?.proveedorId;
    return {
      req: r,
      insumo: resumenItems(r, (id) => this.catalogo.producto(id)?.nombre),
      proveedor: provId ? this.cot.proveedor(provId)?.nombre ?? String(provId) : 'Sin adjudicar'
    };
  }

  sedesTexto(id: number): string { return this.svc.sedesDe(id).map((s) => s.sedeId).join(', '); }
  proveedorTexto(id: number): string {
    return this.svc.proveedoresDe(id).map((p) => this.cot.proveedor(p.proveedorId)?.nombre ?? String(p.proveedorId)).join(', ');
  }
  set(campo: string, e: Event): void { this.form[campo] = (e.target as HTMLInputElement).value; }
  setValor(campo: string, valor: string): void { this.form[campo] = valor; }
  setRiesgo(e: Event): void { this.riesgo.set((e.target as HTMLSelectElement).value as NivelRiesgo); }
  doc(id: string) { return this.sanitaria.documentaciones().find((d) => d.requerimientoId === id); }
  completa(id: string): boolean { this.sanitaria.documentaciones(); return this.sanitaria.estaCompleta(id); }

  async archivo(e: Event): Promise<void> {
    const f = (e.target as HTMLInputElement).files?.[0];
    this.ficha = f ? await desdeFile(f) : null;
  }

  async cargarSoportes(id: string): Promise<void> {
    this.mensaje.set(null);
    try {
      await this.sanitaria.cargarDocumentacion(id, {
        nivelRiesgo: this.riesgo(), invimaNumero: this.form['invimaNumero'] ?? '', invimaVigencia: this.form['invimaVigencia'] ?? '',
        invimaVerificado: this.verificado(), udi: this.form['udi'] ?? null, fichaTecnica: this.ficha as ArchivoEntrada
      });
      this.mensaje.set({ tipo: 'ok', texto: 'Soportes sanitarios guardados y agregados al expediente.' });
    } catch (e) { this.error(e); }
  }

  continuar(id: string): void {
    this.mensaje.set(null);
    try {
      const r = this.svc.continuar(id);
      this.mensaje.set({ tipo: 'ok', texto: `${r.numero} pasa a ${etiquetaEstado(r.estado, !!r.cancelacion)}.` });
    } catch (e) { this.error(e); }
  }

  async crear(id: string, nombreDefecto: string, presentacionId: number): Promise<void> {
    this.mensaje.set(null);
    try {
      const p = await this.svc.crearCodigo(id, {
        codigo: this.form['codigo'] ?? '', codigoBarras: this.form['codigoBarras'] ?? null,
        nombre: this.form['nombre'] ?? nombreDefecto, presentacionId
      });
      this.mensaje.set({ tipo: 'ok', texto: `Código ${p.codigo} creado y activado en ${this.sedes}. El requerimiento pasa a EN_ORDEN_COMPRA.` });
    } catch (e) { this.error(e); }
  }

  private error(e: unknown): void {
    if (!(e instanceof ServicioError)) throw e;
    this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
  }
}
