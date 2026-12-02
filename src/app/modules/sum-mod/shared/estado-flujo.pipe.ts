import { Pipe, PipeTransform } from '@angular/core';
import { etiquetaEstado } from '../domain/migracion-estados';
import { EstadoRequerimiento } from '../models/enums';

/** Muestra el estado interno con el nombre del flujo de cinco estados (D-011). */
@Pipe({ name: 'estadoFlujo', standalone: true })
export class EstadoFlujoPipe implements PipeTransform {
  transform(estado: EstadoRequerimiento): string { return etiquetaEstado(estado); }
}
