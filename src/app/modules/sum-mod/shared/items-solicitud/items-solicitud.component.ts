import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Requerimiento } from '../../models/requerimiento.model';
import { CatalogoService } from '../../services/catalogo.service';
import { InventarioService } from '../../services/inventario.service';

/**
 * Grid de insumos solicitados, como en el formato R-DCS 101-01 (D-014). Solo lectura: se usa al ver una solicitud
 * pendiente (firmas, revisión, expediente) y en el resultado del envío. Con `conExistencia` agrega la existencia en sede.
 */
@Component({
  selector: 'app-items-solicitud',
  standalone: true,
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="items-solicitud" data-testid="items-solicitud">
      <div class="etiqueta">Insumos solicitados ({{ filas().length }}) · Formato R-DCS 101-01</div>
      <table class="data-table" data-testid="tabla-items">
        <thead>
          <tr><th>#</th><th>Nombre del producto requerido</th><th>Marca y especificaciones</th><th class="n-num">Precio estimado</th><th>Nombre del paciente</th><th class="n-num">Cantidad</th><th>Presentación</th><th>Forma de facturación</th><th>Consumo constante</th><th class="n-num">Cant. mensual</th>@if (conExistencia()) { <th class="n-num">Existencia en sede</th> }</tr>
        </thead>
        <tbody>
          @for (f of filas(); track f.n) {
            <tr data-testid="fila-item">
              <td>{{ f.n }}</td>
              <td>{{ f.insumo }}@if (f.nuevo) { <span class="chip">no codificado</span> }</td>
              <td>{{ f.especificaciones }}</td>
              <td class="n-num">{{ f.precio === null ? '—' : (f.precio | number) }}</td>
              <td>{{ f.paciente }}</td>
              <td class="n-num">{{ f.cantidad | number }}</td>
              <td>{{ f.presentacion }}</td>
              <td>{{ f.facturacion }}</td>
              <td>{{ f.modalidad }}</td>
              <td class="n-num">{{ f.cantidadMensual ?? '—' }}</td>
              @if (conExistencia()) { <td class="n-num">{{ f.existencia | number }}</td> }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .items-solicitud { overflow-x: auto; max-width: 100%; }
    .etiqueta { font-size: 12px; font-weight: 600; color: #24354e; margin: 4px 0; }
    .data-table { width: 100%; min-width: 880px; border-collapse: collapse; font-size: 12px; background: #fff; }
    .data-table th, .data-table td { border: 1px solid #dee1e4; padding: 6px 8px; text-align: left; }
    .data-table th { background: #f1f5f9; color: #24354e; }
    .n-num { text-align: right !important; }
    .chip { margin-left: 6px; padding: 1px 6px; border-radius: 10px; background: #fef3c7; color: #92400e; font-size: 10px; }
  `]
})
export class ItemsSolicitudComponent {
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);

  readonly req = input.required<Pick<Requerimiento, 'items' | 'sedeId'>>();
  readonly conExistencia = input(false);

  readonly filas = computed(() => {
    const r = this.req();
    return r.items.map((i, idx) => ({
      n: idx + 1,
      insumo: i.productoId ? this.catalogo.producto(i.productoId)?.nombre ?? String(i.productoId) : i.descripcionNuevo ?? '',
      nuevo: i.esNuevo,
      especificaciones: i.especificaciones ?? '',
      presentacion: this.catalogo.presentaciones().find((p) => p.id === i.presentacionId)?.nombre ?? '',
      cantidad: i.cantidad,
      modalidad: i.modalidadConsumo === 'CONSTANTE' ? 'Sí' : 'No',
      precio: i.precioEstimado ?? null,
      cantidadMensual: i.cantidadMensual ?? null,
      facturacion: i.formaFacturacion === 'VENTA_PACIENTE' ? 'Venta a paciente' : 'Consumo',
      paciente: i.nombrePaciente ?? '',
      existencia: i.productoId ? this.inventario.existenciaTotal(i.productoId, r.sedeId) : 0
    }));
  });
}
