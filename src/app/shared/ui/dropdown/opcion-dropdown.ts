/** Opción de una lista desplegable. */
export interface OpcionDropdown {
  readonly valor: string | number;
  readonly etiqueta: string;
  readonly deshabilitada?: boolean;
}

/** Convierte una lista cualquiera en opciones de lista desplegable. */
export function aOpciones<T>(
  lista: readonly T[],
  valor: (elemento: T) => string | number,
  etiqueta: (elemento: T) => string
): OpcionDropdown[] {
  return lista.map((e) => ({ valor: valor(e), etiqueta: etiqueta(e) }));
}
