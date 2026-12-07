const HORA_MS = 3_600_000;

/**
 * Tiempo transcurrido en la etapa actual (WI-031): «5 horas» si pasó menos de un día; desde 24 h,
 * «1 día y 8 horas» (o solo «2 días» si no sobran horas).
 */
export function tiempoEnEtapa(desdeIso: string, ahora = Date.now()): string {
  const horas = Math.max(0, Math.floor((ahora - new Date(desdeIso).getTime()) / HORA_MS));
  const h = (n: number) => `${n} ${n === 1 ? 'hora' : 'horas'}`;
  if (horas < 24) return h(horas);
  const dias = Math.floor(horas / 24);
  const resto = horas % 24;
  const d = `${dias} ${dias === 1 ? 'día' : 'días'}`;
  return resto ? `${d} y ${h(resto)}` : d;
}
