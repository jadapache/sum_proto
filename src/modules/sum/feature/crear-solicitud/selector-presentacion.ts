import { Signal, computed, signal } from '@angular/core';

export interface OpcionPresentacion { id: number; nombre: string }

/** Selector de presentación de una fila de insumos: qué fila lo tiene abierto y el texto con el que se filtra. */
export class SelectorPresentacion {
  readonly fila = signal<number | null>(null);
  readonly consulta = signal('');
  readonly filtradas: Signal<readonly OpcionPresentacion[]>;

  constructor(private readonly presentaciones: readonly OpcionPresentacion[]) {
    this.filtradas = computed(() => {
      const q = this.consulta().trim().toLowerCase();
      return q ? this.presentaciones.filter((p) => p.nombre.toLowerCase().includes(q)) : this.presentaciones;
    });
  }

  abrir(i: number): void {
    this.consulta.set('');
    this.fila.set(i);
  }

  cerrar(): void {
    this.fila.set(null);
  }

  nombre(id: number): string {
    return this.presentaciones.find((p) => p.id === id)?.nombre ?? '';
  }
}
