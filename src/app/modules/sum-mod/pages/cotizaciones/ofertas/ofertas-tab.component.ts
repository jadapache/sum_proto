import { ACTORES_COMPRAS } from '../../../models/enums';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CotizacionService } from '../../../services/cotizacion.service';
import { RequerimientoContextService } from '../../../services/requerimiento-context.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { ServicioError } from '../../../services/servicio-error';
import { UsuarioService } from '../../../services/usuario.service';
import { etiquetaEstado } from '../../../domain/migracion-estados';

/** Pestaña Ofertas (API-010/011): registra cotizaciones de proveedores invitados y cierra la recepción. */
@Component({
  selector: 'app-ofertas-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mensaje(); as m) {
      <div class="msg" [class.error]="m.tipo === 'error'" [class.ok]="m.tipo === 'ok'" data-testid="mensaje-ofertas">{{ m.texto }}</div>
    }
    @if (!puedeActuar()) {
      <div class="msg aviso" data-testid="aviso-rol">Vista de solo lectura: solo Compras registra ofertas.</div>
    }
    <div class="content-card">
      @if (enCotizacion().length) {
        <label class="campo campo-sel">Requerimiento en cotización
          <select data-testid="sel-req" (change)="elegir($event)">
            <option value="">Seleccione…</option>
            @for (r of enCotizacion(); track r.id) { <option [value]="r.id" [selected]="r.id === reqId()">{{ r.numero }}</option> }
          </select>
        </label>
        @if (reqId(); as id) {
          <div class="etiqueta">Ofertas recibidas ({{ ofertas().length }})</div>
          <table class="data-table" data-testid="tabla-ofertas">
            <thead><tr><th>Proveedor</th><th class="n-num">Valor unit.</th><th class="n-num">IVA %</th><th class="n-num">Desc. %</th><th>Pago</th><th class="n-num">Entrega (d)</th><th>Garantía</th><th>Soporte</th><th class="n-num">Validez (d)</th></tr></thead>
            <tbody>
              @for (o of ofertas(); track o.id) {
                <tr data-testid="fila-oferta">
                  <td>{{ nombreProv(o.proveedorId) }}</td><td class="n-num">{{ o.valorUnitario }}</td><td class="n-num">{{ o.ivaPct }}</td><td class="n-num">{{ o.descuentoPct }}</td>
                  <td>{{ o.formaPago }}</td><td class="n-num">{{ o.tiempoEntregaDias }}</td><td>{{ o.garantia }}</td><td data-testid="soporte-oferta">{{ o.soporte || "—" }}</td><td class="n-num">{{ o.validezDias }}</td>
                </tr>
              } @empty {
                <tr><td colspan="8" class="vacio-fila" data-testid="sin-ofertas">Aún no hay ofertas registradas.</td></tr>
              }
            </tbody>
          </table>
          @if (puedeActuar()) {
            <div class="form-oferta" data-testid="form-oferta">
              <div class="campo ancho2 selector-prov">
                <label>Proveedor
                  <input type="text" autocomplete="off" data-testid="sel-proveedor" placeholder="Buscar proveedor por nombre, NIT o correo"
                    [value]="provAbierto() ? provConsulta() : nombreElegido()" (focus)="abrirProv()" (blur)="provAbierto.set(false)" (input)="onProvConsulta($event)" />
                </label>
                @if (provAbierto()) {
                  <div class="lista-prov" data-testid="lista-proveedores" (mousedown)="$event.preventDefault()">
                    @for (p of provSugeridos(); track p.id) {
                      <button type="button" class="opcion-prov" data-testid="opcion-proveedor" (click)="elegirProv(p.id)">
                        <span class="nom">{{ p.nombre }}</span><span class="det">{{ p.id === 999 ? 'Solo para pruebas' : 'NIT ' + p.nit + ' · ' + p.correo }}</span>
                      </button>
                    } @empty { <p class="vacio" data-testid="sin-proveedores">Sin proveedores que coincidan.</p> }
                  </div>
                }
              </div>
              <label class="campo">Valor unitario<input data-testid="in-valor" type="number" min="0" (input)="set('valorUnitario', $event)" /></label>
              <label class="campo">Forma de pago<input data-testid="in-pago" placeholder="Ej. 30 días" (input)="set('formaPago', $event)" /></label>
              <label class="campo">IVA (%)<input data-testid="in-iva" type="number" min="0" max="100" value="19" (input)="set('ivaPct', $event)" /></label>
              <label class="campo">Descuento (%)<input data-testid="in-desc" type="number" min="0" max="100" value="0" (input)="set('descuentoPct', $event)" /></label>
              <label class="campo">Entrega (días)<input data-testid="in-entrega" type="number" min="1" (input)="set('tiempoEntregaDias', $event)" /></label>
              <label class="campo">Validez (días)<input data-testid="in-validez" type="number" min="1" (input)="set('validezDias', $event)" /></label>
              <label class="campo ancho4">Garantía<input data-testid="in-garantia" placeholder="Ej. 12 meses" (input)="set('garantia', $event)" /></label>
              <label class="campo ancho4">Soporte (archivo de la cotización)<input data-testid="in-soporte" placeholder="Ej. cotizacion-proveedor.pdf" (input)="set('soporte', $event)" /></label>
              <div class="acciones-form">
                <button type="button" class="btn-sec" data-testid="btn-cerrar" (click)="cerrar(id)">Cerrar ofertas</button>
                <button type="button" class="pri" data-testid="btn-registrar" (click)="registrar(id)">Registrar oferta</button>
              </div>
            </div>
          }
        }
      } @else {
        <p class="vacio vacio-card" data-testid="sin-cotizacion">No hay requerimientos en cotización.</p>
      }
    </div>
  `,
  styleUrls: ['../../../shared/estilos/pantalla.css', '../cotizaciones.css'],
  styles: [`
    .selector-prov { position: relative; }
    .selector-prov input { width: 100%; box-sizing: border-box; }
    .lista-prov { position: absolute; z-index: 30; left: 0; right: 0; top: 100%; max-height: 240px; overflow-y: auto; border: 1px solid #dee1e4; border-radius: 10px; background: #fff; box-shadow: 0 8px 24px rgba(15, 23, 42, .12); }
    .opcion-prov { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 7px 12px; cursor: pointer; }
    .opcion-prov:hover { background: #f1f5f9; }
    .opcion-prov .nom { display: block; font-size: 12px; font-weight: 600; color: #24354e; }
    .opcion-prov .det { font-size: 12px; color: #5e5e5e; }
  `]
})
export class OfertasTabComponent {
  private readonly reqs = inject(RequerimientoService);
  private readonly cot = inject(CotizacionService);
  private readonly usuarios = inject(UsuarioService);
  readonly ctx = inject(RequerimientoContextService);

  readonly reqId = signal<string | null>(null);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  private form: Record<string, string> = { ivaPct: '19', descuentoPct: '0' };

  readonly provAbierto = signal(false);
  readonly provConsulta = signal('');
  readonly provElegido = signal<number | null>(null);

  readonly puedeActuar = computed(() => ACTORES_COMPRAS.includes(this.usuarios.actor()));
  readonly enCotizacion = computed(() => this.reqs.activas().filter((r) => r.etapa === 'EN_COTIZACION'));
  readonly ofertas = computed(() => { const id = this.reqId(); return id ? this.cot.ofertas().filter((o) => o.requerimientoId === id) : []; });
  readonly invitados = computed(() => {
    const id = this.reqId();
    const rfq = id ? this.cot.rfqs().find((x) => x.requerimientoId === id) : undefined;
    return (rfq?.proveedorIds ?? []).map((p) => this.cot.proveedor(p)!).filter(Boolean);
  });

  readonly nombreElegido = computed(() => {
    const id = this.provElegido();
    return id === null ? '' : id === 999 ? 'Proveedor no invitado (prueba)' : this.nombreProv(id);
  });

  /** Autofiltro entre los proveedores invitados a la RFQ (sin tildes ni mayúsculas); incluye el no invitado de prueba. */
  readonly provSugeridos = computed(() => {
    const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const q = norm(this.provConsulta().trim());
    const lista = [...this.invitados(), { id: 999, nombre: 'Proveedor no invitado (prueba)', nit: '', correo: '' }];
    return lista.filter((p) => !q || norm(`${p.nombre} ${p.nit} ${p.correo}`).includes(q));
  });

  abrirProv(): void {
    this.provConsulta.set('');
    this.provAbierto.set(true);
  }

  onProvConsulta(e: Event): void {
    this.provConsulta.set((e.target as HTMLInputElement).value);
  }

  elegirProv(id: number): void {
    this.provElegido.set(id);
    this.form['proveedorId'] = String(id);
    this.provAbierto.set(false);
  }

  nombreProv(id: number): string { return this.cot.proveedor(id)?.nombre ?? String(id); }

  elegir(e: Event): void {
    this.reqId.set((e.target as HTMLSelectElement).value || null);
    this.provElegido.set(null);
    delete this.form['proveedorId'];
  }
  set(campo: string, e: Event): void { this.form[campo] = (e.target as HTMLInputElement).value; }

  async registrar(id: string): Promise<void> {
    this.mensaje.set(null);
    const f = this.form;
    try {
      await this.cot.registrarOferta(id, {
        proveedorId: Number(f['proveedorId']), valorUnitario: Number(f['valorUnitario']),
        ivaPct: Number(f['ivaPct']), descuentoPct: Number(f['descuentoPct']), formaPago: f['formaPago'] ?? '',
        tiempoEntregaDias: Number(f['tiempoEntregaDias']), garantia: f['garantia'] ?? '', validezDias: Number(f['validezDias']), soporte: f['soporte'] ?? null
      });
      this.mensaje.set({ tipo: 'ok', texto: 'Oferta registrada y agregada al expediente.' });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }

  cerrar(id: string): void {
    this.mensaje.set(null);
    try {
      const r = this.cot.cerrarOfertas(id);
      this.reqId.set(null);
      this.mensaje.set({ tipo: 'ok', texto: `Ofertas cerradas. ${r.numero} pasa a ${etiquetaEstado(r.estado, !!r.cancelacion)}.` });
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      this.mensaje.set({ tipo: 'error', texto: `${e.code}: ${e.message}` });
    }
  }
}
