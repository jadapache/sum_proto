import { Type } from '@angular/core';
import { InicioViewComponent } from './components/inicio-view.component';
import { APL_MOD_FORMS } from '../../modules/apl-mod/apl-mod.registry';
import { CON_MOD_FORMS } from '../../modules/con-mod/con-mod.registry';
import { ADM_MOD_FORMS } from '../../modules/adm-mod/adm-mod.registry';
import { SUM_MOD_FORMS } from '../../modules/sum-mod/sum-mod.registry';

export interface FormDefinition {
  id: string;
  title: string;
  /** Carga diferida de la pantalla: cada una se descarga al abrirla por primera vez. */
  loadComponent: () => Promise<Type<unknown>>;
  width: number;
  height: number;
}

export const APP_FORMS: Record<string, FormDefinition> = {
  inicio: {
    id: 'inicio',
    title: 'Inicio - Bienvenido',
    loadComponent: () => Promise.resolve(InicioViewComponent),
    width: 720,
    height: 480
  },
  ...CON_MOD_FORMS,
  ...APL_MOD_FORMS,
  ...ADM_MOD_FORMS,
  ...SUM_MOD_FORMS
};

/** Pantalla registrada para una opción del menú, o null si la opción aún no tiene componente. */
export function getForm(id: string): FormDefinition | null {
  return APP_FORMS[id] ?? null;
}

/** ¿La opción tiene pantalla? Las que no, se muestran inhabilitadas (no hay ventana genérica de relleno). */
export function tieneFormulario(id: string): boolean {
  return id in APP_FORMS;
}
