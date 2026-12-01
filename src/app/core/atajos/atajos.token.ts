import { InjectionToken } from '@angular/core';
import { AtajoPantalla } from './atajos.model';

/**
 * Atajos de acceso a pantallas de todos los módulos. Se provee en `app.config.ts` (no se importa el registro desde
 * el servicio para evitar un ciclo de importaciones con las pantallas, que registran su acción Actualizar).
 */
export const ATAJOS_PANTALLA = new InjectionToken<readonly AtajoPantalla[]>('ATAJOS_PANTALLA');
