export interface MenuItem {
  id: string;
  name: string;
  orden?: string;
  url?: string;
  icon?: string;
  shortcut?: string;
  /** Pantalla con ruta pero sin entrada en el árbol ni en el buscador (WI-043: el árbol sigue al tablero Menu). */
  oculto?: boolean;
  children?: MenuItem[];
}

/** Árbol sin las entradas ocultas. */
export function menuVisible(items: MenuItem[]): MenuItem[] {
  return items.filter((i) => !i.oculto).map((i) => (i.children ? { ...i, children: menuVisible(i.children) } : i));
}

export interface MenuModule {
  code: string;
  name: string;
  items: MenuItem[];
}
