/** Elemento de formulario que emite `input`/`change` con un valor de texto. */
type ControlConValor = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Valor del control que originó el evento (evita `$any($event.target).value` en las plantillas). */
export function valorDe(evento: Event): string {
  return (evento.target as ControlConValor).value;
}

/** Valor numérico del control que originó el evento; `null` si está vacío. */
export function numeroDe(evento: Event): number | null {
  const valor = valorDe(evento);
  return valor === '' ? null : Number(valor);
}
