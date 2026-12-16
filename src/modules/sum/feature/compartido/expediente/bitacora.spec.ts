import { describe, expect, it } from 'vitest';
import { EventoTrazabilidad } from '../../../domain/models/requerimiento.model';
import { bitacora, fraseBitacora } from './bitacora';

const ev = (p: Partial<EventoTrazabilidad>): EventoTrazabilidad => ({
  id: 'e', requerimientoId: 'r', estadoAnterior: 'PENDIENTE_APROBACION', estadoNuevo: 'PENDIENTE_APROBACION', evento: 'aprobar',
  transicionId: null, usuario: 'u', fecha: '2026-12-01T10:00:00.000Z', detalle: null, ...p
});

describe('bitácora del expediente (D-13)', () => {
  it('traduce las firmas y el cambio de estado', () => {
    expect(fraseBitacora(ev({ detalle: { nivel: 1 } }))).toBe('Especialista firmó el nivel 1');
    expect(fraseBitacora(ev({ detalle: { nivelActual: 2 } }))).toBe('Jefe del Servicio firmó el nivel 2');
    expect(fraseBitacora(ev({ estadoNuevo: 'APROBADO', detalle: { nivel: 3 } }))).toBe('Gerencia firmó el nivel 3 — pasa a Aprobado');
    expect(fraseBitacora(ev({ evento: 'rechazar', estadoNuevo: 'DEVUELTO', detalle: { nivel: 2, motivo: 'Falta la cantidad' } })))
      .toBe('Jefe del Servicio devolvió la solicitud — pasa a Devuelto: Falta la cantidad');
  });

  it('crear, editar y eventos de compras en lenguaje natural, sin nombres técnicos de estado', () => {
    expect(fraseBitacora(ev({ evento: 'crear', estadoAnterior: null, estadoNuevo: 'BORRADOR' }))).toBe('Se creó la solicitud');
    expect(fraseBitacora(ev({ evento: 'editar', detalle: { motivo: 'Se modificó la cantidad del ítem 1 (de 2 a 3 unidades)' } })))
      .toBe('Se modificó la cantidad del ítem 1 (de 2 a 3 unidades)');
    expect(fraseBitacora(ev({ evento: 'verificar', estadoAnterior: 'APROBADO', estadoNuevo: 'VERIFICADO' }))).toBe('Planeación decidió cotizar — pasa a Verificado');
    expect(fraseBitacora(ev({ evento: 'adjudicar', estadoAnterior: 'EN_COMPARATIVO', estadoNuevo: 'ADJUDICADO' }))).toBe('Se adjudicó el proveedor — pasa a Cotizado');
    expect(fraseBitacora(ev({ evento: 'algoNuevo' }))).toBe('Se registró: algo nuevo');
  });

  it('ordena del más reciente al más antiguo; a igual hora, el último registrado primero', () => {
    const l = bitacora([
      ev({ id: 'a', evento: 'crear', estadoAnterior: null, estadoNuevo: 'BORRADOR', fecha: '2026-12-01T08:00:00.000Z' }),
      ev({ id: 'b', evento: 'enviar', estadoAnterior: 'BORRADOR', fecha: '2026-12-01T08:00:00.000Z' }),
      ev({ id: 'c', detalle: { nivel: 1 }, fecha: '2026-12-01T09:00:00.000Z' })
    ]);
    expect(l.map((x) => x.id)).toEqual(['c', 'b', 'a']);
  });
});
