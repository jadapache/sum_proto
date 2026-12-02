import { TestBed } from '@angular/core/testing';
import { RequerimientoService } from '../services/requerimiento.service';
import { RevisionService } from '../services/revision.service';
import { UsuarioService } from '../services/usuario.service';

/**
 * Solo pruebas: lleva una solicitud Aprobada a Verificada (validación de existencias de Compras y de la Coord.
 * de Planeación, con el tipo de compra ya asignado) y devuelve al usuario que estaba activo.
 */
export function verificar(requerimientoId: string): void {
  const rev = TestBed.inject(RevisionService);
  const u = TestBed.inject(UsuarioService);
  const previo = u.actual().usuario;
  u.cambiar('coordinacion');
  rev.validar(requerimientoId, 'EXISTENCIA', false);
  u.cambiar('compras');
  rev.validar(requerimientoId, 'EXISTENCIA', false);
  rev.cerrar(requerimientoId, 'COTIZACION');
  u.cambiar(previo);
}
