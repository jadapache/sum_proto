import { TestBed } from '@angular/core/testing';
import { RevisionOfertaService } from '../services/revision-oferta.service';
import { UsuarioService } from '../services/usuario.service';

/**
 * Solo pruebas: completa la revisión de una oferta en Cotización (concepto favorable de la Coord. y del
 * Especialista, y confirmación del servicio) y devuelve al usuario que estaba activo.
 */
export function revisarOferta(requerimientoId: string, ofertaId: string): void {
  const rev = TestBed.inject(RevisionOfertaService);
  const u = TestBed.inject(UsuarioService);
  const previo = u.actual().usuario;
  u.cambiar('coordinacion');
  rev.emitirConcepto(requerimientoId, ofertaId, true);
  u.cambiar('especialista');
  rev.emitirConcepto(requerimientoId, ofertaId, true);
  u.cambiar('compras');
  rev.confirmarServicio(requerimientoId, ofertaId, 'WHATSAPP', 'Servicio confirma la oferta');
  u.cambiar(previo);
}
