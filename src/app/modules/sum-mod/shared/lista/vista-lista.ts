import { computed, signal } from '@angular/core';

export interface FiltroLista {
  q: string;
  desde: string;
  hasta: string;
}

export const FILTRO_LISTA_VACIO: FiltroLista = { q: '', desde: '', hasta: '' };

/** Lo mínimo que necesita una fila para filtrarse: número, insumo y fecha de registro del requerimiento. */
export interface FilaFiltrable {
  req: { numero: string; fechaRegistro: string };
  insumo: string;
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

  constructor(private readonly origen: () => T[]) {}

  readonly filtradas = computed<T[]>(() => {
    const { q, desde, hasta } = this.aplicado();
    const texto = q.trim().toLowerCase();
    return this.origen().filter((f) => {
      const dia = f.req.fechaRegistro.slice(0, 10);
      return (
        (!texto || f.req.numero.toLowerCase().includes(texto) || f.insumo.toLowerCase().includes(texto)) &&
        (!desde || dia >= desde) &&
        (!hasta || dia <= hasta)
      );
    });
  });

  readonly visibles = computed<T[]>(() => {
    const n = this.porPagina();
    const todas = this.filtradas();
    const p = Math.min(this.pagina(), Math.max(1, Math.ceil(todas.length / n)));
    return todas.slice((p - 1) * n, p * n);
  });

  readonly hayFiltros = computed(() => {
    const f = this.aplicado();
    return !!(f.q || f.desde || f.hasta);
  });

  readonly activos = computed(() => {
    const f = this.aplicado();
    return [f.q, f.desde, f.hasta].filter(Boolean).length;
  });

  editar(parcial: Partial<FiltroLista>): void {
    this.borrador.update((b) => ({ ...b, ...parcial }));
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
