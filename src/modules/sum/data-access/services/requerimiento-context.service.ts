import { Injectable, signal } from '@angular/core';
import { BorradorFormulario } from '../../domain/models/form-solicitud';
import { FILTROS_OC_VACIOS, FiltrosOrdenes } from '../../domain/filtros-ordenes';
import { FILTROS_REQ_VACIOS, FiltrosRequerimientos } from '../../domain/filtros-requerimientos';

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

  /** Filtros de Requerimientos › Consultar; se restauran al volver a la pantalla (WI-032). */
  readonly filtrosRequerimientos = signal<FiltrosRequerimientos>({ ...FILTROS_REQ_VACIOS });
  /** Hora de referencia de las listas; «Actualizar» la renueva. */
  readonly reloj = signal(Date.now());
  /** Pestaña activa de la pantalla Requerimientos. */
  /** Requerimiento abierto en el espacio de Cotizaciones (null = lista). */
  readonly cotizacionAbiertaId = signal<string | null>(null);
  readonly pestanaRequerimientos = signal<'REQUERIMIENTO' | 'CONSULTAR'>('CONSULTAR');
  /** Requerimiento con el que se abre «Orden de compra» desde «Generar OC» (WI-040). */
  readonly ocRequerimientoId = signal<string | null>(null);
  /** Pestaña activa de Orden de compra: Crear Orden o Consultar Orden (por defecto, como Requerimientos, la consulta). */
  readonly pestanaOrdenes = signal<'CREAR' | 'CONSULTAR'>('CONSULTAR');
  /** Filtros de Consultar Orden; al emitir, Crear Orden los fija al número de la OC creada. */
  readonly filtrosOrdenes = signal<FiltrosOrdenes>({ ...FILTROS_OC_VACIOS });
  /** Aviso de la última OC emitida, que se muestra en Consultar Orden. */
  readonly mensajeOrdenes = signal('');
  /** OC emitida abierta en modo consulta («Ver orden existente», WI-040). */
  readonly ocConsultaId = signal<string | null>(null);
  /** Requerimiento con el que se abre «Recepción de Compra» desde «Recibir mercancía» (WI-041). */
  readonly recepcionRequerimientoId = signal<string | null>(null);

  abrirExpediente(id: string): void {
    this.seleccionadoId.set(id);
    this.expedienteAbiertoId.set(id);
  }

  cerrarExpediente(): void {
    this.expedienteAbiertoId.set(null);
  }
}
