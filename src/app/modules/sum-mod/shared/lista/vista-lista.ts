import { computed, signal } from '@angular/core';

export interface FiltroLista {
  q: string;
  desde: string;
  hasta: string;
  /** Tipos de producto elegidos (selección múltiple); vacío = todos. */
  tipos: string[];
}

export const FILTRO_LISTA_VACIO: FiltroLista = { q: '', desde: '', hasta: '', tipos: [] };

/** Lo mínimo que necesita una fila para filtrarse: número, insumo y fecha de registro del requerimiento. */
export interface FilaFiltrable {
  req: { numero: string; fechaRegistro: string };
  insumo: string;
}

export type DireccionOrden = 'asc' | 'desc';
export interface OrdenLista { clave: string; dir: DireccionOrden }

/** Opciones de una lista que ordena por encabezado y/o filtra por tipo de producto. */
export interface OpcionesVista<T> {
  /** Comparador (ascendente) por clave de columna. */
  comparadores?: Record<string, (a: T, b: T) => number>;
  ordenInicial?: OrdenLista;
  /** Tipo de producto de la fila, para el filtro múltiple. */
  tipoDe?: (fila: T) => string | undefined;
}

/**
 * Filtros + paginación de una lista de trabajo (patrón de appqas, WI-014). Los filtros se editan en `borrador`
 * y se aplican con `buscar()`; `limpiar()` reinicia ambos. No cambia las filas de origen: solo las acota.
 */
export class VistaLista<T extends FilaFiltrable> {
  readonly borrador = signal<FiltroLista>({ ...FILTRO_LISTA_VACIO });
  readonly aplicado = signal<FiltroLista>({ ...FILTRO_LISTA_VACIO });
  readonly pagina = signal(1);
  readonly porPagina = signal(20);

  readonly orden = signal<OrdenLista | null>(null);

  // `any` interno: mantiene VistaLista<T> asignable a VistaLista<FilaFiltrable> (los comparadores reciben T).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readonly opciones: OpcionesVista<any>;

  constructor(private readonly origen: () => T[], opciones: OpcionesVista<T> = {}) {
    this.opciones = opciones;
    this.orden.set(opciones.ordenInicial ?? null);
  }

  readonly filtradas = computed<T[]>(() => {
    const { q, desde, hasta, tipos } = this.aplicado();
    const texto = q.trim().toLowerCase();
    const filtradas = this.origen().filter((f) => {
      const dia = f.req.fechaRegistro.slice(0, 10);
      return (
        (!texto || f.req.numero.toLowerCase().includes(texto) || f.insumo.toLowerCase().includes(texto)) &&
        (!desde || dia >= desde) &&
        (!hasta || dia <= hasta) &&
        (!tipos.length || tipos.includes(this.opciones.tipoDe?.(f) ?? ''))
      );
    });
    const o = this.orden();
    const cmp = o && this.opciones.comparadores?.[o.clave];
    if (!cmp) return filtradas;
    const signo = o.dir === 'asc' ? 1 : -1;
    // sort estable: a igual valor se conserva el orden de origen
    return filtradas.map((f, i) => ({ f, i })).sort((a, b) => signo * cmp(a.f, b.f) || a.i - b.i).map((x) => x.f);
  });

  readonly visibles = computed<T[]>(() => {
    const n = this.porPagina();
    const todas = this.filtradas();
    const p = Math.min(this.pagina(), Math.max(1, Math.ceil(todas.length / n)));
    return todas.slice((p - 1) * n, p * n);
  });

  readonly hayFiltros = computed(() => {
    const f = this.aplicado();
    return !!(f.q || f.desde || f.hasta || f.tipos.length);
  });

  readonly activos = computed(() => {
    const f = this.aplicado();
    return [f.q, f.desde, f.hasta].filter(Boolean).length + (f.tipos.length ? 1 : 0);
  });

  editar(parcial: Partial<FiltroLista>): void {
    this.borrador.update((b) => ({ ...b, ...parcial }));
  }

  /** Click en un encabezado: asc → desc → sin orden explícito (vuelve al inicial). */
  ordenar(clave: string): void {
    const o = this.orden();
    if (!o || o.clave !== clave) this.orden.set({ clave, dir: 'asc' });
    else if (o.dir === 'asc') this.orden.set({ clave, dir: 'desc' });
    else this.orden.set(this.opciones.ordenInicial ?? null);
    this.pagina.set(1);
  }

  direccionDe(clave: string): DireccionOrden | null {
    const o = this.orden();
    return o?.clave === clave ? o.dir : null;
  }

  alternarTipo(id: string): void {
    this.borrador.update((b) => ({ ...b, tipos: b.tipos.includes(id) ? b.tipos.filter((t) => t !== id) : [...b.tipos, id] }));
  }

  buscar(): void {
    this.aplicado.set({ ...this.borrador() });
    this.pagina.set(1);
  }

  limpiar(): void {
    this.borrador.set({ ...FILTRO_LISTA_VACIO });
    this.aplicado.set({ ...FILTRO_LISTA_VACIO });
    this.pagina.set(1);
  }
}
