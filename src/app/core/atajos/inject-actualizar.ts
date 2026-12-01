import { DestroyRef, inject } from '@angular/core';
import { AtajosService } from './atajos.service';

/**
 * Registra la acción «Actualizar» de la pantalla para `F5` mientras la pantalla exista (se quita al destruirse).
 * Se llama desde el constructor de la pantalla.
 */
export function injectAccionActualizar(accion: () => void): void {
  const quitar = inject(AtajosService).registrarActualizar(accion);
  inject(DestroyRef).onDestroy(quitar);
}
