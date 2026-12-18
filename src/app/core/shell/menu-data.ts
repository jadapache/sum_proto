import { MenuModule } from './models/menu.model';
import datos from './menu-data.json';

/** Árbol de menú de la aplicación; los datos viven en `menu-data.json`. */
export const MENU_MODULES: MenuModule[] = datos as MenuModule[];

/** Módulos del menú que se muestran en el prototipo: los demás están sin construir. */
export const MODULOS_VISIBLES: readonly string[] = ['sum', 'adp'];
