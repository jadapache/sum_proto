import { Pipe, PipeTransform } from '@angular/core';
import { etiquetaEstado } from '../domain/migracion-estados';
import { Requerimiento } from '../domain/models/requerimiento.model';

/** Muestra el estado oficial de la solicitud (uno de los cinco, o «Cancelada») según D-011. */
@Pipe({ name: 'estadoFlujo', standalone: true })
export class EstadoFlujoPipe implements PipeTransform {
  transform(r: Pick<Requerimiento, 'estado' | 'cancelacion'>): string { return etiquetaEstado(r.estado, !!r.cancelacion); }
}
