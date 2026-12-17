import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FORMAS_FACTURACION, FormaFacturacion } from '../../domain/models/enums';
import { LineaForm } from '../../domain/models/form-solicitud';
import { CampoLineaMarcable, campoLineaMarcado } from '../../data-access/logica-con-servicios/solicitud-form';
import { CatalogoService } from '../../data-access/services/catalogo.service';
import { valorDe } from '@sahi/common';
import { SelectorPresentacion } from './selector-presentacion';

export interface EdicionLinea { indice: number; cambios: Partial<LineaForm> }
export interface CambioNuevo { indice: number; esNuevo: boolean }

/** Tabla editable de insumos solicitados: solo presentación y eventos de fila; la lógica del formulario vive en el padre. */
@Component({
  selector: 'app-tabla-insumos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tabla-insumos.component.html',
  styleUrl: './tabla-insumos.component.css'
})
export class TablaInsumosComponent {
  private readonly catalogo = inject(CatalogoService);

  readonly lineas = input.required<readonly LineaForm[]>();
  readonly activa = input(0);
  readonly errores = input<readonly string[]>([]);

  readonly activar = output<number>();
  readonly editar = output<EdicionLinea>();
  readonly cambioNuevo = output<CambioNuevo>();
  readonly quitar = output<number>();

  protected readonly formasFacturacion = FORMAS_FACTURACION;
  protected readonly presentacion = new SelectorPresentacion(this.catalogo.presentaciones());
  protected readonly valor = valorDe;

  protected productoDe(id: number | null) {
    return id ? this.catalogo.producto(id) ?? null : null;
  }

  protected marca(l: LineaForm, campo: CampoLineaMarcable): boolean {
    return campoLineaMarcado(l, campo, this.errores(), this.lineas());
  }

  protected numero(e: Event): number | null {
    const v = valorDe(e);
    return v === '' ? null : Number(v);
  }

  protected facturacion(indice: number, forma: FormaFacturacion): void {
    this.editar.emit({ indice, cambios: { formaFacturacion: forma } });
  }

  /** «Producto para consumo constante»: Sí = modalidad Constante (pide cantidad mensual); No = Puntual. */
  protected constante(indice: number, si: boolean): void {
    this.editar.emit({ indice, cambios: si ? { modalidadConsumo: 'CONSTANTE' } : { modalidadConsumo: 'PUNTUAL', cantidadMensual: null } });
  }

  protected elegirPresentacion(indice: number, id: number): void {
    this.editar.emit({ indice, cambios: { presentacionId: id } });
    this.presentacion.cerrar();
  }
}
