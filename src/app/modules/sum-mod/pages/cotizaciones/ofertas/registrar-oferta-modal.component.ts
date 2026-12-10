import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { descripcionLinea } from '../../../domain/items-requerimiento';
import { DatosOferta } from '../../../models/cotizacion.model';
import { MODALIDADES_PAGO } from '../../../models/orden-compra.model';
import { CatalogoService } from '../../../services/catalogo.service';
import { CotizacionService } from '../../../services/cotizacion.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { ServicioError } from '../../../services/servicio-error';

/**
 * Modal «Registrar oferta» (WI-043, D-16): el registro de ofertas no tiene tablero (vacío de diseño 5 del plan). Se abre desde
 * la acción de la fila del proveedor en «Seguimiento de solicitudes de cotización» y usa el estándar visual de los modales
 * del rediseño (cabecera #f6faff, radio 20, cuerpo 20 × 26, pie con Cancelar / acción primaria).
 */
@Component({
  selector: 'app-registrar-oferta-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ro-fondo" data-testid="registrar-oferta-modal" role="dialog" aria-modal="true" aria-label="Registrar oferta">
      <div class="ro-modal">
        <div class="ro-cab">
          <h3>Registrar oferta</h3>
          <button type="button" class="ro-cerrar" aria-label="Cerrar" (click)="cancelar.emit()">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#24354e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
          </button>
        </div>
        <div class="ro-cuerpo">
          <label class="ro-campo">Proveedor
            <input type="text" readonly data-testid="ro-proveedor" [value]="proveedor()" />
          </label>
          @if (lineas().length > 1) {
            @for (l of lineas(); track $index) {
              <label class="ro-campo"><span>Valor unitario <span class="req" aria-hidden="true">*</span></span> · {{ l.texto }} (× {{ l.cantidad }})
                <input type="number" min="0" [attr.data-testid]="'ro-valor-' + $index" [class.ro-mal]="mal('preciosLinea.' + $index)" (input)="setPrecio($index, $event)" />
              </label>
            }
          }
          <div class="ro-fila">
            @if (lineas().length <= 1) {
              <label class="ro-campo"><span>Valor unitario <span class="req" aria-hidden="true">*</span></span>
                <input type="number" min="0" data-testid="ro-valor" [class.ro-mal]="mal('valorUnitario')" (input)="set('valorUnitario', $event)" />
              </label>
            }
            <label class="ro-campo"><span>IVA (%) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="0" max="100" data-testid="ro-iva" [value]="datos['ivaPct']" [class.ro-mal]="mal('ivaPct')" (input)="set('ivaPct', $event)" />
            </label>
            <label class="ro-campo"><span>Descuento (%) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="0" max="100" data-testid="ro-descuento" [value]="datos['descuentoPct']" [class.ro-mal]="mal('descuentoPct')" (input)="set('descuentoPct', $event)" />
            </label>
          </div>
          <div class="ro-fila">
            <label class="ro-campo"><span>Forma de pago <span class="req" aria-hidden="true">*</span></span>
              <select data-testid="ro-pago" [class.ro-mal]="mal('formaPago')" (change)="setTexto('formaPago', $event)">
                <option value="" [selected]="!datos['formaPago']">Selecciona…</option>
                @for (m of modalidades; track m) { <option [value]="m" [selected]="datos['formaPago'] === m">{{ m }}</option> }
              </select>
            </label>
            <label class="ro-campo"><span>Entrega (días) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="1" data-testid="ro-entrega" [class.ro-mal]="mal('tiempoEntregaDias')" (input)="set('tiempoEntregaDias', $event)" />
            </label>
            <label class="ro-campo"><span>Validez (días) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="1" data-testid="ro-validez" [class.ro-mal]="mal('validezDias')" (input)="set('validezDias', $event)" />
            </label>
          </div>
          <div class="ro-fila">
            <label class="ro-campo">Garantía
              <input type="text" maxlength="80" data-testid="ro-garantia" [class.ro-mal]="mal('garantia')" (input)="setTexto('garantia', $event)" />
            </label>
            <label class="ro-campo">Soporte
              <input type="text" maxlength="120" data-testid="ro-soporte" (input)="setTexto('soporte', $event)" />
            </label>
          </div>
          @if (error(); as e) { <p class="ro-error" data-testid="ro-error">{{ e }}</p> }
        </div>
        <div class="ro-pie">
          <button type="button" class="ro-btn" data-testid="ro-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="ro-btn ro-pri" data-testid="ro-registrar" (click)="registrar()">Registrar oferta</button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .ro-fondo { position: fixed; inset: 0; background: rgba(13, 21, 32, .45); display: flex; align-items: center; justify-content: center; z-index: 1500; }
    .ro-modal { background: #fff; border-radius: 20px; box-shadow: 0 24px 60px rgba(13, 21, 32, .35); width: min(720px, 94vw); max-height: 88vh; display: flex; flex-direction: column; overflow: hidden; color: #24354e; font-size: 13px; }
    .ro-cab { display: flex; justify-content: space-between; align-items: center; padding: 20px 26px; background: #f6faff; border-bottom: 1px solid #dee1e4; border-radius: 20px 20px 0 0; }
    .ro-cab h3 { margin: 0; font-size: 20px; font-weight: 700; color: #14304f; }
    .ro-cerrar { all: unset; cursor: pointer; display: inline-flex; }
    .ro-cuerpo { padding: 20px 26px; display: flex; flex-direction: column; gap: 14px; flex: 1 1 auto; min-height: 0; overflow-y: auto; }
    .ro-fila { display: flex; gap: 14px; } .ro-fila > .ro-campo { flex: 1; }
    .ro-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 500; }
    .ro-campo input { min-height: 38px; box-sizing: border-box; padding: 0 12px; border: 1px solid #dee1e4; border-radius: 12px; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .05); font: inherit; font-size: 13px; font-weight: 400; color: #24354e; }
    .ro-campo select { min-height: 38px; box-sizing: border-box; padding: 0 12px; border: 1px solid #dee1e4; border-radius: 12px; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .05); font: inherit; font-size: 13px; font-weight: 400; color: #24354e; }
    .ro-campo select.ro-mal { border-color: #dc2626; }
    .ro-campo input[readonly] { background: #f4f5f7; color: #5e5e5e; }
    .ro-mal { border-color: #dc2626 !important; }
    .ro-error { margin: 0; color: #b91c1c; font-size: 12px; }
    .ro-cab, .ro-pie { flex: 0 0 auto; }
    .ro-pie { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 26px; border-top: 1px solid #dee1e4; }
    .ro-btn { display: inline-flex; align-items: center; height: 42px; padding: 0 14px; border-radius: 12px; border: 1px solid #dee1e4; background: #fff; color: #24354e; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
    .ro-pri { background: #226cb6; border-color: #226cb6; color: #fff; }
  `
})
export class RegistrarOfertaModalComponent {
  private readonly cot = inject(CotizacionService);

  readonly requerimientoId = input.required<string>();
  readonly proveedorId = input.required<number>();
  readonly proveedor = input.required<string>();
  readonly registrada = output<void>();
  readonly cancelar = output<void>();

  private readonly reqs = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly precios: (number | null)[] = [];
  /** Líneas del requerimiento a cotizar (WI-024): un valor unitario por insumo. */
  readonly lineas = computed(() => this.reqs.obtener(this.requerimientoId()).items.map((i) => ({
    cantidad: i.cantidad, texto: descripcionLinea(i, (id) => this.catalogo.producto(id)?.nombre)
  })));

  readonly modalidades = MODALIDADES_PAGO;
  readonly datos: Record<string, number | string | null> = { ivaPct: 19, descuentoPct: 0, formaPago: '', garantia: '', soporte: null };
  readonly error = signal('');
  readonly campos = signal<string[]>([]);

  set(campo: string, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.datos[campo] = v === '' ? null : Number(v);
  }
  setPrecio(i: number, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.precios[i] = v === '' ? null : Number(v);
  }
  setTexto(campo: string, e: Event): void { this.datos[campo] = (e.target as HTMLInputElement | HTMLSelectElement).value; }
  mal(campo: string): boolean { return this.campos().includes(campo); }

  async registrar(): Promise<void> {
    this.error.set('');
    this.campos.set([]);
    const d = this.datos;
    try {
      await this.cot.registrarOferta(this.requerimientoId(), {
        proveedorId: this.proveedorId(), valorUnitario: d['valorUnitario'] as number,
        preciosLinea: this.lineas().length > 1 ? this.lineas().map((_, i) => this.precios[i] ?? 0) : undefined, ivaPct: d['ivaPct'] as number,
        descuentoPct: d['descuentoPct'] as number, formaPago: String(d['formaPago'] ?? ''), tiempoEntregaDias: d['tiempoEntregaDias'] as number,
        garantia: String(d['garantia'] ?? ''), validezDias: d['validezDias'] as number, soporte: (d['soporte'] as string) || null
      } as DatosOferta);
      this.registrada.emit();
    } catch (e) {
      if (!(e instanceof ServicioError)) throw e;
      const campos = e.campos ?? [];
      this.error.set(e.code === 'VALIDACION' && campos.length && !campos.includes('proveedorId') ? 'Completa los campos marcados en rojo.' : e.message);
      this.campos.set(campos);
    }
  }
}
