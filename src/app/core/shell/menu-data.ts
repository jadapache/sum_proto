import { MenuModule } from './models/menu.model';
import datos from './menu-data.json';

/** Árbol de menú de la aplicación; los datos viven en `menu-data.json`. */
export const MENU_MODULES: MenuModule[] = datos as MenuModule[];
