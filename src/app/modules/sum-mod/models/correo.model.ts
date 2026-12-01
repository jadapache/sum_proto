/** Correo simulado del outbox (D-002: sin envío real). Lo reutiliza WI-007. */
export interface CorreoOutbox {
  id: string;
  requerimientoId: string | null;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  fecha: string;
  usuario: string;
  estado: 'SIMULADO';
}
