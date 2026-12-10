import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { DropdownComponent } from '../../../../../shared/ui/dropdown/dropdown.component';
import { aOpciones } from '../../../../../shared/ui/dropdown/opcion-dropdown';
import { valorDe } from '../../../../../shared/utils/dom';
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
  imports: [ModalComponent, DropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal data-testid="registrar-oferta-modal" titulo="Registrar oferta" [ancho]="720" (cerrar)="cancelar.emit()">
          <label class="ui-campo">Proveedor
            <input type="text" readonly data-testid="ro-proveedor" [value]="proveedor()" />
          </label>
          @if (lineas().length > 1) {
            @for (l of lineas(); track $index) {
              <label class="ui-campo"><span>Valor unitario <span class="req" aria-hidden="true">*</span></span> · {{ l.texto }} (× {{ l.cantidad }})
                <input type="number" min="0" [attr.data-testid]="'ro-valor-' + $index" [class.ui-mal]="mal('preciosLinea.' + $index)" (input)="setPrecio($index, $event)" />
              </label>
            }
          }
          <div class="ro-fila">
            @if (lineas().length <= 1) {
              <label class="ui-campo"><span>Valor unitario <span class="req" aria-hidden="true">*</span></span>
                <input type="number" min="0" data-testid="ro-valor" [class.ui-mal]="mal('valorUnitario')" (input)="set('valorUnitario', $event)" />
              </label>
            }
            <label class="ui-campo"><span>IVA (%) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="0" max="100" data-testid="ro-iva" [value]="datos['ivaPct']" [class.ui-mal]="mal('ivaPct')" (input)="set('ivaPct', $event)" />
            </label>
            <label class="ui-campo"><span>Descuento (%) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="0" max="100" data-testid="ro-descuento" [value]="datos['descuentoPct']" [class.ui-mal]="mal('descuentoPct')" (input)="set('descuentoPct', $event)" />
            </label>
          </div>
          <div class="ro-fila">
            <app-dropdown etiqueta="Forma de pago" [requerido]="true" todos="Selecciona…" testid="ro-pago" [opciones]="opcionesPago" [valor]="datos['formaPago']" [invalido]="mal('formaPago')" (valorChange)="datos['formaPago'] = $event" />
            <label class="ui-campo"><span>Entrega (días) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="1" data-testid="ro-entrega" [class.ui-mal]="mal('tiempoEntregaDias')" (input)="set('tiempoEntregaDias', $event)" />
            </label>
            <label class="ui-campo"><span>Validez (días) <span class="req" aria-hidden="true">*</span></span>
              <input type="number" min="1" data-testid="ro-validez" [class.ui-mal]="mal('validezDias')" (input)="set('validezDias', $event)" />
            </label>
          </div>
          <div class="ro-fila">
            <label class="ui-campo">Garantía
              <input type="text" maxlength="80" data-testid="ro-garantia" [class.ui-mal]="mal('garantia')" (input)="setTexto('garantia', $event)" />
            </label>
            <label class="ui-campo">Soporte
              <input type="text" maxlength="120" data-testid="ro-soporte" (input)="setTexto('soporte', $event)" />
            </label>
          </div>
          @if (error(); as e) { <p class="ui-error" data-testid="ro-error">{{ e }}</p> }
        <ng-container modal-pie>
          <button type="button" class="ui-btn" data-testid="ro-cancelar" (click)="cancelar.emit()">Cancelar</button>
          <button type="button" class="ui-btn ui-btn--pri" data-testid="ro-registrar" (click)="registrar()">Registrar oferta</button>
        </ng-container>
    </app-modal>
  `,
  styles: `
    .ro-fila { display: flex; gap: 14px; } .ro-fila > .ui-campo, .ro-fila > app-dropdown { flex: 1; }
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
  readonly opcionesPago = aOpciones(MODALIDADES_PAGO, (m) => m, (m) => m);
  readonly datos: Record<string, number | string | null> = { ivaPct: 19, descuentoPct: 0, formaPago: '', garantia: '', soporte: null };
  readonly error = signal('');
  readonly campos = signal<string[]>([]);

  set(campo: string, e: Event): void {
    const v = valorDe(e);
    this.datos[campo] = v === '' ? null : Number(v);
  }
  setPrecio(i: number, e: Event): void {
    const v = valorDe(e);
    this.precios[i] = v === '' ? null : Number(v);
  }
  setTexto(campo: string, e: Event): void { this.datos[campo] = valorDe(e); }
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
