/** ¿La justificación menciona una cirugía? Sin distinguir mayúsculas ni tildes. Activa el panel de la atención del paciente. */
export function mencionaCirugia(texto: string | null | undefined): boolean {
  return (texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('cirugia');
}
