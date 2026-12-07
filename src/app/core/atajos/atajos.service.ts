import { Injectable, Injector, computed, inject, runInInjectionContext, signal } from '@angular/core';
import { formatForDisplay, injectHotkeys } from '@tanstack/angular-hotkeys';
import { MenuItem, MenuModule } from '../shell/models/menu.model';
import {
  AnfitrionAtajos, AtajoPantalla, ComandoPantalla, ComandoVigente, ContextoAtajos, GrupoCatalogo, TeclaAtajo
} from './atajos.model';
import { ATAJOS_PANTALLA } from './atajos.token';

const CONTEXTO_VACIO: ContextoAtajos = { modulo: null, moduloNombre: '', pantalla: null, pantallaTitulo: '' };

/** ¿La app corre como aplicación instalada (ventana propia)? Ahí el navegador no reserva `Ctrl+T`. */
export function esAplicacionInstalada(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

/**
 * Comandos y atajos de teclado (mockup anterior, D-009 enmendada). Tres niveles con ámbito: transversales,
 * módulo activo y pantalla activa. Solo están registrados los vigentes; con el catálogo abierto solo
 * funcionan `F1` y `Esc`. El shell le pasa el contexto y el anfitrión (abrir pantallas, enfocar el buscador).
 */
@Injectable({ providedIn: 'root' })
export class AtajosService {
  private readonly injector = inject(Injector);

  readonly contexto = signal<ContextoAtajos>(CONTEXTO_VACIO);
  readonly catalogoAbierto = signal(false);
  /** Modo de ejecución: instalada (PWA) o pestaña del navegador. */
  readonly instalada = signal(esAplicacionInstalada());

  private anfitrion: AnfitrionAtajos | null = null;
  private readonly _actualizar = signal<(() => void) | null>(null);
  private readonly _porPantalla = signal<Record<string, ComandoPantalla[]>>({});

  /** Atajos de acceso a pantallas, declarados por cada módulo. */
  readonly atajosPantalla: readonly AtajoPantalla[] = inject(ATAJOS_PANTALLA, { optional: true }) ?? [];

  /** Comandos que aplican ahora (los del catálogo), en orden: transversales, módulo activo, pantalla activa. */
  readonly aplicables = computed<ComandoVigente[]>(() => {
    const lista: ComandoVigente[] = [
      this.cmd('catalogo', 'transversal', 'Catálogo de atajos', 'Mostrar u ocultar el catálogo de atajos y comandos', ['F1'], () => this.alternarCatalogo()),
      this.cmd('cerrar', 'transversal', 'Cerrar', 'Cerrar el catálogo de atajos', ['Escape'], () => this.catalogoAbierto.set(false))
    ];

    lista.push(
      this.cmd('buscar', 'transversal', 'Búsqueda global', 'Enfocar el buscador del encabezado', ['Control+B'], () => this.anfitrion?.enfocarBusqueda()),
      this.cmd('actualizar', 'transversal', 'Actualizar vista', 'Actualizar la pantalla activa (reemplaza el refresco del navegador)', ['F5'], (e) => this.ejecutarActualizar(e))
    );

    const ctx = this.contexto();
    for (const a of this.atajosPantalla.filter((x) => x.modulo === ctx.modulo)) {
      const teclas = this.teclasVigentes(a.teclas);
      if (!teclas.length) continue;
      lista.push(this.cmd(a.id, 'modulo', a.titulo, a.descripcion, teclas, () => this.abrir(a)));
    }

    if (ctx.pantalla) {
      for (const c of this._porPantalla()[ctx.pantalla] ?? []) {
        const teclas = this.teclasVigentes(c.teclas);
        if (!teclas.length || c.vigente?.() === false) continue;
        lista.push(this.cmd(c.id, 'pantalla', c.titulo, c.descripcion, teclas, () => c.ejecutar()));
      }
    }
    return lista;
  });

  /** Comandos activos: con el catálogo abierto solo funcionan `F1` y `Esc`. */
  readonly vigentes = computed<ComandoVigente[]>(() =>
    this.catalogoAbierto() ? this.aplicables().filter((c) => c.id === 'catalogo' || c.id === 'cerrar') : this.aplicables()
  );

  /** Catálogo agrupado como en el mockup anterior (con «Sin atajo» cuando un grupo está vacío). */
  readonly catalogo = computed<GrupoCatalogo[]>(() => {
    const ctx = this.contexto();
    const por = (a: ComandoVigente['ambito']) =>
      this.aplicables().filter((c) => c.ambito === a).map((c) => ({ id: c.id, titulo: c.titulo, descripcion: c.descripcion, tecla: this.etiqueta(c.teclas[0]) }));
    return [
      { ambito: 'transversal', titulo: '1. Transversales', vacio: null, items: por('transversal') },
      {
        ambito: 'modulo', titulo: `2. Módulo activo: ${ctx.moduloNombre || 'ninguno'}`,
        vacio: 'Este módulo no tiene atajos', items: por('modulo')
      },
      {
        ambito: 'pantalla', titulo: `3. Pantalla activa: ${ctx.pantallaTitulo || 'ninguna'}`,
        vacio: 'Sin ventana activa o sin atajos de ventana', items: por('pantalla')
      }
    ];
  });

  constructor() {
    // Re-registra los atajos cuando cambia el contexto, el catálogo o los comandos de pantalla.
    injectHotkeys(() => this.vigentes().flatMap((c) => c.teclas.map((tecla) => ({
      hotkey: tecla as never,
      callback: (e: KeyboardEvent) => c.ejecutar(e),
      options: { preventDefault: c.id !== 'actualizar' && c.id !== 'cerrar', ignoreInputs: false, conflictBehavior: 'allow' as const }
    }))) as never);
  }

  /** Lo llama el shell una vez para conectar la apertura de pantallas y el buscador. */
  conectar(anfitrion: AnfitrionAtajos): void {
    this.anfitrion = anfitrion;
  }

  alternarCatalogo(): void {
    this.catalogoAbierto.update((v) => !v);
  }

  cerrarCatalogo(): void {
    this.catalogoAbierto.set(false);
  }

  /** Registra la acción «Actualizar» de la pantalla activa para `F5`; devuelve la función para quitarla. */
  registrarActualizar(accion: () => void): () => void {
    this._actualizar.set(accion);
    return () => { if (this._actualizar() === accion) this._actualizar.set(null); };
  }

  /** Registra comandos de la pantalla `pantalla` (vigentes mientras esa pantalla esté activa). */
  registrarComandos(pantalla: string, comandos: ComandoPantalla[]): () => void {
    this._porPantalla.update((m) => ({ ...m, [pantalla]: [...(m[pantalla] ?? []), ...comandos] }));
    return () => this._porPantalla.update((m) => ({ ...m, [pantalla]: (m[pantalla] ?? []).filter((c) => !comandos.includes(c)) }));
  }

  /** Etiqueta de la tecla vigente de una pantalla para mostrarla en el menú (`Ctrl+S`), o undefined si no tiene. */
  atajoDe(formId: string, modulo: string): string | undefined {
    const a = this.atajosPantalla.find((x) => x.formId === formId && x.modulo === modulo);
    const t = a ? this.teclasVigentes(a.teclas)[0] : undefined;
    return t ? this.etiqueta(t) : undefined;
  }

  /** Copia del menú con el atajo de cada opción (el `menu-data.ts` no se edita). */
  decorarMenu(modulos: MenuModule[]): MenuModule[] {
    const decorar = (items: MenuItem[], modulo: string): MenuItem[] => items.map((it) => {
      const hijos = it.children?.length ? decorar(it.children, modulo) : it.children;
      const atajo = this.atajoDe(it.id, modulo);
      return { ...it, children: hijos, ...(atajo ? { shortcut: atajo } : {}) };
    });
    return modulos.map((m) => ({ ...m, items: decorar(m.items, m.code) }));
  }

  etiqueta(tecla: string): string {
    try {
      return formatForDisplay(tecla as never);
    } catch {
      return tecla;
    }
  }

  teclasVigentes(teclas: TeclaAtajo[]): string[] {
    const pwa = this.instalada();
    return teclas.filter((t) => (!t.soloPwa || pwa) && (!t.soloPestana || !pwa)).map((t) => t.tecla);
  }

  private cmd(
    id: string, ambito: ComandoVigente['ambito'], titulo: string, descripcion: string, teclas: string[],
    ejecutar: (e: KeyboardEvent) => void
  ): ComandoVigente {
    return { id, ambito, titulo, descripcion, teclas, ejecutar };
  }

  /** Abre otra pantalla del módulo (p. ej. desde la acción de una fila); el título lo toma el registro de formularios. */
  irA(formId: string): void {
    this.anfitrion?.abrirPantalla(formId, '');
  }

  private abrir(a: AtajoPantalla): void {
    if (a.preparar) runInInjectionContext(this.injector, a.preparar);
    this.anfitrion?.abrirPantalla(a.formId, a.titulo);
  }

  /** `F5`: ejecuta la acción registrada y evita el refresco del navegador; sin acción, deja el refresco nativo. */
  private ejecutarActualizar(e: KeyboardEvent): void {
    const accion = this._actualizar();
    if (!accion) return;
    e.preventDefault();
    accion();
  }
}
