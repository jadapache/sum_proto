import { Injectable, signal } from '@angular/core';
import { BorradorFormulario } from '../models/form-solicitud';
import { FILTROS_VACIOS, FiltrosBandeja } from '../domain/bandeja';

/**
 * Contexto compartido entre pantallas (el shell muestra un solo formulario a la vez, D-009).
 * Contiene el REQ-ID seleccionado, el requerimiento en corrección y el expediente abierto.
 */
@Injectable({ providedIn: 'root' })
export class RequerimientoContextService {
  /** Requerimiento BORRADOR a corregir en CrearSolicitud (modo corrección, FEATURE-029). */
  readonly edicionId = signal<string | null>(null);
  /** Último requerimiento seleccionado en cualquier pantalla. */
  readonly seleccionadoId = signal<string | null>(null);
  /** Expediente abierto en el drawer (uno a la vez, UI-L-13). */
  readonly expedienteAbiertoId = signal<string | null>(null);

  /** Autoguardado del formulario Crear solicitud: se restaura al volver a la pantalla. */
  readonly borradorFormulario = signal<BorradorFormulario | null>(null);

  /** Filtros por bandeja: se restauran al volver a la opción (A22, una pantalla a la vez). */
  readonly filtrosConsulta = signal<FiltrosBandeja>({ ...FILTROS_VACIOS });
  readonly filtrosMis = signal<FiltrosBandeja>({ ...FILTROS_VACIOS });

  abrirExpediente(id: string): void {
    this.seleccionadoId.set(id);
    this.expedienteAbiertoId.set(id);
  }

  cerrarExpediente(): void {
    this.expedienteAbiertoId.set(null);
  }
}
