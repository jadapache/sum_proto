/** Opción de un campo de selección. */
export interface OpcionCampo {
  readonly valor: string | number;
  readonly etiqueta: string;
}

/** Convierte una lista cualquiera en opciones de selección. */
export function aOpciones<T>(
  lista: readonly T[],
  valor: (elemento: T) => string | number,
  etiqueta: (elemento: T) => string
): OpcionCampo[] {
  return lista.map((e) => ({ valor: valor(e), etiqueta: etiqueta(e) }));
}
