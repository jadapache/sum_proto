const dos = (n: number): string => String(n).padStart(2, '0');

/** «$ 238.000»: pesos sin decimales y con punto como separador de miles. */
export const pesos = (valor: number): string =>
  '$ ' + Math.round(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Fecha local en formato `AAAA-MM-DD`. */
export function fechaIso(fecha: Date): string {
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/** Fecha local de hoy en formato `AAAA-MM-DD`. */
export const hoyIso = (): string => fechaIso(new Date());

/** `2026-11-27 09:12` en hora local, a partir de una fecha ISO. */
export function fechaConHora(iso: string): string {
  const d = new Date(iso);
  return `${fechaIso(d)} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}
