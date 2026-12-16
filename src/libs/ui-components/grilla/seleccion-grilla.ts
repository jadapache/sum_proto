import { computed, signal } from '@angular/core';

/** Selección múltiple de filas por id (WI-031): todos, parcial o ninguno. */
export class SeleccionGrilla {
  private readonly _ids = signal<ReadonlySet<string>>(new Set());
  readonly ids = this._ids.asReadonly();
  readonly cantidad = computed(() => this._ids().size);

  estaSeleccionado(id: string): boolean { return this._ids().has(id); }

  alternar(id: string): void {
    const s = new Set(this._ids());
    if (!s.delete(id)) s.add(id);
    this._ids.set(s);
  }

  /** «Seleccionar todos» actúa sobre todas las filas del resultado, no solo las de la página. */
  alternarTodos(todos: readonly string[]): void {
    this._ids.set(this.todosSeleccionados(todos) ? new Set() : new Set(todos));
  }

  todosSeleccionados(todos: readonly string[]): boolean {
    return todos.length > 0 && todos.every((i) => this._ids().has(i));
  }

  /** Descarta las que ya no están en el resultado (cambio de filtro o de datos). */
  conservar(vigentes: readonly string[]): void {
    const v = new Set(vigentes);
    const s = new Set([...this._ids()].filter((i) => v.has(i)));
    if (s.size !== this._ids().size) this._ids.set(s);
  }

  limpiar(): void { this._ids.set(new Set()); }
}
