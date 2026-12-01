/** Niveles del catálogo de atajos (mockup anterior): transversal, módulo activo y pantalla activa. */
export type AmbitoAtajo = 'transversal' | 'modulo' | 'pantalla';

/**
 * Una tecla para un comando. `soloPwa`: solo cuando la app corre instalada (ventana propia, sin pestañas del
 * navegador), p. ej. `Ctrl+T`, que en una pestaña normal el navegador reserva. `soloPestana`: lo contrario.
 */
export interface TeclaAtajo {
  /** Formato de TanStack Hotkeys: `Control+S`, `Alt+T`, `F5`, `Escape`. */
  tecla: string;
  soloPwa?: boolean;
  soloPestana?: boolean;
}

/** Acceso directo a una pantalla del módulo activo (se declara junto al registro de pantallas de cada módulo). */
export interface AtajoPantalla {
  id: string;
  /** Código del módulo del menú (`sum`, `adm`, …): el atajo solo está vigente con ese módulo activo. */
  modulo: string;
  /** Id de la pantalla en `APP_FORMS`. */
  formId: string;
  titulo: string;
  descripcion: string;
  teclas: TeclaAtajo[];
  /** Se ejecuta (en contexto de inyección) antes de abrir la pantalla, p. ej. para preaplicar un filtro. */
  preparar?: () => void;
}

/** Comando de acción de una pantalla (se registra mientras la pantalla está activa). */
export interface ComandoPantalla {
  id: string;
  titulo: string;
  descripcion: string;
  teclas: TeclaAtajo[];
  ejecutar: () => void;
  /** Si devuelve false el atajo se oculta y se deshabilita (p. ej. según el rol o la selección). */
  vigente?: () => boolean;
}

/** Comando ya resuelto para registrar y mostrar en el catálogo. */
export interface ComandoVigente {
  id: string;
  ambito: AmbitoAtajo;
  titulo: string;
  descripcion: string;
  /** Teclas vigentes según el modo (instalada o pestaña); la primera es la que se muestra. */
  teclas: string[];
  ejecutar: (evento: KeyboardEvent) => void;
}

/** Quien abre pantallas y enfoca el buscador: lo implementa el shell. */
export interface AnfitrionAtajos {
  abrirPantalla(formId: string, titulo: string): void;
  enfocarBusqueda(): void;
}

/** Dónde está el usuario, para decidir qué atajos están vigentes. */
export interface ContextoAtajos {
  modulo: string | null;
  moduloNombre: string;
  pantalla: string | null;
  pantallaTitulo: string;
}

export interface GrupoCatalogo {
  ambito: AmbitoAtajo;
  titulo: string;
  vacio: string | null;
  items: { id: string; titulo: string; descripcion: string; tecla: string }[];
}
