import { TestBed } from '@angular/core/testing';
import { AprobacionFlujoService } from '../services/aprobacion-flujo.service';
import { UsuarioService } from '../services/usuario.service';

/**
 * Solo pruebas: completa la cadena de firmas (Especialista, Jefe del Servicio, Gerencia y Analista Junior de
 * Calidad) de una solicitud enviada. Deja activo al último firmante.
 */
export async function firmarTodas(requerimientoId: string): Promise<void> {
  const flujo = TestBed.inject(AprobacionFlujoService);
  const u = TestBed.inject(UsuarioService);
  const cadena = ['especialista', 'jefe', 'gerencia', 'calidad'];
  for (let i = 0; i < cadena.length; i++) {
    u.cambiar(cadena[i]);
    await flujo.decidir(requerimientoId, i + 1, 'APROBAR');
  }
}
