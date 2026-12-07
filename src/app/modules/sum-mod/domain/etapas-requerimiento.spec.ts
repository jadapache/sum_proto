import { describe, expect, it } from 'vitest';
import { Etapa } from '../models/enums';
import {
  ContextoTransicion,
  EventoRequerimiento,
  EtapasRequerimiento as SM,
  TransicionError
} from './etapas-requerimiento';

interface Caso {
  tr: string;
  origen: Etapa;
  evento: EventoRequerimiento;
  ctx: ContextoTransicion;
  destino: Etapa;
}

const casos: Caso[] = [
  { tr: 'TR-01', origen: 'BORRADOR', evento: 'enviar', ctx: { datosCompletos: true }, destino: 'ENVIADO' },
  { tr: 'TR-02', origen: 'BORRADOR', evento: 'cancelar', ctx: {}, destino: 'BORRADOR' },
  { tr: 'TR-10b', origen: 'APROBADO', evento: 'atenderSinCompra', ctx: { cubreTodo: true }, destino: 'ATENDIDO' },
  { tr: 'TR-02b', origen: 'PENDIENTE_APROBACION', evento: 'cancelar', ctx: { motivo: 'Ya no se requiere' }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-04', origen: 'ENVIADO', evento: 'stockEvaluado', ctx: { existencia: 3, cantidadSolicitada: 10 }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-06', origen: 'PENDIENTE_APROBACION', evento: 'aprobar', ctx: { nivelActual: 1, nivelesActivos: [1, 2, 3] }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-07', origen: 'PENDIENTE_APROBACION', evento: 'aprobar', ctx: { nivelActual: 3, nivelesActivos: [1, 2, 3] }, destino: 'APROBADO' },
  { tr: 'TR-08a', origen: 'PENDIENTE_APROBACION', evento: 'rechazar', ctx: { nivelActual: 1, nivelesActivos: [1, 2, 3], motivo: 'Falta especificación' }, destino: 'DEVUELTO' },
  { tr: 'TR-08a', origen: 'PENDIENTE_APROBACION', evento: 'rechazar', ctx: { nivelActual: 2, nivelesActivos: [1, 2, 3], motivo: 'Falta especificación' }, destino: 'DEVUELTO' },
  { tr: 'TR-08b', origen: 'PENDIENTE_APROBACION', evento: 'rechazar', ctx: { nivelActual: 3, nivelesActivos: [1, 2, 3], motivo: 'No presupuestado' }, destino: 'RECHAZADO' },
  { tr: 'TR-09', origen: 'DEVUELTO', evento: 'corregirReenviar', ctx: { datosCompletos: true, nivelesActivos: [1, 2, 3] }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-10d', origen: 'APROBADO', evento: 'verificar', ctx: { planeacionValidada: true }, destino: 'VERIFICADO' },
  { tr: 'TR-10e', origen: 'VERIFICADO', evento: 'asignar', ctx: { auxiliarId: 'compras' }, destino: 'VERIFICADO' },
  { tr: 'TR-10', origen: 'VERIFICADO', evento: 'enviarRFQ', ctx: { rfqValida: true }, destino: 'EN_COTIZACION' },
  { tr: 'TR-12', origen: 'EN_COTIZACION', evento: 'cerrarRecepcionOfertas', ctx: { cantidadOfertas: 1 }, destino: 'EN_COMPARATIVO' },
  { tr: 'TR-14', origen: 'EN_COMPARATIVO', evento: 'adjudicar', ctx: { seleccionEsMenorValor: true }, destino: 'ADJUDICADO' },
  { tr: 'TR-14', origen: 'EN_COMPARATIVO', evento: 'adjudicar', ctx: { seleccionEsMenorValor: false, justificacion: 'Mejor calidad' }, destino: 'ADJUDICADO' },
  { tr: 'TR-18', origen: 'ADJUDICADO', evento: 'continuar', ctx: { tieneCodigoActivo: false }, destino: 'EN_CATALOGACION' },
  { tr: 'TR-19', origen: 'ADJUDICADO', evento: 'continuar', ctx: { tieneCodigoActivo: true }, destino: 'EN_ORDEN_COMPRA' },
  { tr: 'TR-20', origen: 'EN_CATALOGACION', evento: 'completarCatalogacion', ctx: { catalogacionCompleta: true }, destino: 'EN_ORDEN_COMPRA' },
  { tr: 'TR-21', origen: 'EN_ORDEN_COMPRA', evento: 'emitirOC', ctx: { ocValida: true }, destino: 'OC_EMITIDA' },
  { tr: 'TR-22', origen: 'OC_EMITIDA', evento: 'envioExitoso', ctx: {}, destino: 'OC_ENVIADA' },
  { tr: 'TR-23', origen: 'OC_EMITIDA', evento: 'envioFallido', ctx: { intentos: 3, maxIntentos: 3 }, destino: 'ERROR_ENVIO' },
  { tr: 'TR-24', origen: 'ERROR_ENVIO', evento: 'reenviar', ctx: {}, destino: 'OC_EMITIDA' },
  { tr: 'TR-25', origen: 'OC_ENVIADA', evento: 'recibir', ctx: { acumuladoRecibido: 4, cantidadOC: 10 }, destino: 'RECEPCION_PARCIAL' },
  { tr: 'TR-25', origen: 'RECEPCION_PARCIAL', evento: 'recibir', ctx: { acumuladoRecibido: 8, cantidadOC: 10 }, destino: 'RECEPCION_PARCIAL' },
  { tr: 'TR-26', origen: 'OC_ENVIADA', evento: 'recibir', ctx: { acumuladoRecibido: 10, cantidadOC: 10 }, destino: 'CERRADO' },
  { tr: 'TR-26', origen: 'RECEPCION_PARCIAL', evento: 'recibir', ctx: { acumuladoRecibido: 10, cantidadOC: 10 }, destino: 'CERRADO' }
];

function error(fn: () => unknown): TransicionError {
  try {
    fn();
  } catch (e) {
    return e as TransicionError;
  }
  throw new Error('Se esperaba TransicionError');
}

describe('EtapasRequerimiento (A16/A17)', () => {
  it.each(casos)('$tr: $origen --$evento--> $destino', ({ tr, origen, evento, ctx, destino }) => {
    const r = SM.transicionar(origen, evento, ctx);
    expect(r.transicionId).toBe(tr);
    expect(r.destino).toBe(destino);
  });

  it('cubre las transiciones vigentes (WI-030: TR-08a/b, TR-09 y TR-10e; sin sobrecosto ni tipo de compra)', () => {
    const ids = new Set(casos.map((c) => c.tr));
    const definidos = new Set(SM.transiciones.map((t) => t.id));
    expect([...definidos].sort()).toEqual([...ids].sort());
    expect(definidos.size).toBe(24);
  });

  it('rechaza eventos no permitidos en el estado (p. ej. aprobar un BORRADOR)', () => {
    const e = error(() => SM.transicionar('BORRADOR', 'aprobar', { nivelActual: 1 }));
    expect(e.code).toBe('TRANSICION_NO_PERMITIDA');
  });

  it('los estados terminales no admiten ningún evento', () => {
    for (const estado of ['ATENDIDO', 'CERRADO', 'RECHAZADO'] as const) {
      expect(SM.eventosDisponibles(estado)).toEqual([]);
      expect(SM.actorPendiente(estado)).toEqual([]);
    }
  });

  it('TR-01 exige datos completos (RULE-001)', () => {
    expect(error(() => SM.transicionar('BORRADOR', 'enviar', { datosCompletos: false })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  it('rechazar exige observación (TR-08a/b)', () => {
    expect(error(() => SM.transicionar('PENDIENTE_APROBACION', 'rechazar', { nivelActual: 1, nivelesActivos: [1, 2, 3], motivo: '  ' })).code).toBe('MOTIVO_OBLIGATORIO');
    expect(error(() => SM.transicionar('PENDIENTE_APROBACION', 'rechazar', { nivelActual: 3, nivelesActivos: [1, 2, 3], motivo: '' })).code).toBe('MOTIVO_OBLIGATORIO');
  });

  describe('WI-030: rechazo con observación; el Servicio cancela', () => {
    it('Pendiente en firma admite aprobar, rechazar y cancelar', () => {
      expect(SM.eventosDisponibles('PENDIENTE_APROBACION').sort()).toEqual(['aprobar', 'cancelar', 'rechazar']);
    });

    it('Especialista y Jefe devuelven; Gerencia rechaza y cierra', () => {
      const devuelve = SM.transicionar('PENDIENTE_APROBACION', 'rechazar', { nivelActual: 2, nivelesActivos: [1, 2, 3], motivo: 'x' });
      expect(devuelve.actor).toEqual(['ACT-12', 'ACT-13']);
      expect(SM.transicionar('PENDIENTE_APROBACION', 'rechazar', { nivelActual: 3, nivelesActivos: [1, 2, 3], motivo: 'x' }).actor).toEqual(['ACT-04']);
    });

    it('el Servicio corrige y reenvía un Devuelto: vuelve a Pendiente en el nivel 1', () => {
      const r = SM.transicionar('DEVUELTO', 'corregirReenviar', { datosCompletos: true, nivelesActivos: [1, 2, 3] });
      expect(r.nivelAprobacion).toBe(1);
      expect(r.actor).toEqual(['ACT-01']);
    });

    it('la cancelación también procede en En Revisión y en Cotización, pero no después de emitir la OC', () => {
      expect(SM.transicionar('APROBADO', 'cancelar', { motivo: 'x' }).cancelacion).toBe(true);
      expect(SM.transicionar('EN_COMPARATIVO', 'cancelar', { motivo: 'x' }).cancelacion).toBe(true);
      expect(SM.eventosDisponibles('OC_EMITIDA')).not.toContain('cancelar');
    });

    it('TR-02b: cancelar en Pendiente exige motivo y lo ejecuta solo el Servicio', () => {
      expect(error(() => SM.transicionar('PENDIENTE_APROBACION', 'cancelar', { motivo: ' ' })).code).toBe('MOTIVO_OBLIGATORIO');
      const r = SM.transicionar('PENDIENTE_APROBACION', 'cancelar', { motivo: 'Ya no se requiere' });
      expect(r.destino).toBe('PENDIENTE_APROBACION'); // la etapa se conserva
      expect(r.cancelacion).toBe(true);
      expect(r.actor).toEqual(['ACT-01']);
    });
  });

  it('TR-10d: Verificado exige la validación de Planeación; la RFQ no sale de Aprobado', () => {
    expect(error(() => SM.transicionar('APROBADO', 'verificar', { planeacionValidada: false })).code).toBe('CONDICION_NO_CUMPLIDA');
    expect(error(() => SM.transicionar('APROBADO', 'enviarRFQ', { rfqValida: true })).code).toBe('TRANSICION_NO_PERMITIDA');
  });

  it('TR-10b: atender sin compra exige que todos los insumos queden cubiertos', () => {
    expect(error(() => SM.transicionar('APROBADO', 'atenderSinCompra', { cubreTodo: false })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  it('TR-10e: asignar exige un auxiliar y lo hace solo el Jefe de Compras', () => {
    expect(error(() => SM.transicionar('VERIFICADO', 'asignar', { auxiliarId: null })).code).toBe('CONDICION_NO_CUMPLIDA');
    expect(SM.transicionar('VERIFICADO', 'asignar', { auxiliarId: 'compras' }).actor).toEqual(['ACT-15']);
  });

  it('TR-14: adjudicar fuera del menor valor exige justificación (sin aprobación adicional)', () => {
    expect(error(() => SM.transicionar('EN_COMPARATIVO', 'adjudicar', { seleccionEsMenorValor: false, justificacion: '' })).code).toBe('MOTIVO_OBLIGATORIO');
    expect(SM.transicionar('EN_COMPARATIVO', 'adjudicar', { seleccionEsMenorValor: false, justificacion: 'Calidad' }).destino).toBe('ADJUDICADO');
  });

  it('TR-12 exige al menos una oferta', () => {
    expect(error(() => SM.transicionar('EN_COTIZACION', 'cerrarRecepcionOfertas', { cantidadOfertas: 0, esInsumoNuevo: false })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  it('TR-23 no falla el envío antes de agotar reintentos', () => {
    expect(error(() => SM.transicionar('OC_EMITIDA', 'envioFallido', { intentos: 1, maxIntentos: 3 })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  describe('niveles de aprobación configurables (RULE-029)', () => {
    it('con niveles [1,2,3] el nivel 2 avanza al 3', () => {
      const r = SM.transicionar('PENDIENTE_APROBACION', 'aprobar', { nivelActual: 2, nivelesActivos: [1, 2, 3] });
      expect(r.transicionId).toBe('TR-06');
      expect(r.nivelAprobacion).toBe(3);
    });
    it('con nivel adicional inactivo [1,2] el 2 es final', () => {
      expect(SM.transicionar('PENDIENTE_APROBACION', 'aprobar', { nivelActual: 2, nivelesActivos: [1, 2] }).destino).toBe('APROBADO');
    });
    it('TR-04 inicia en el primer nivel activo', () => {
      expect(SM.transicionar('ENVIADO', 'stockEvaluado', { existencia: 0, cantidadSolicitada: 1, nivelesActivos: [1, 2] }).nivelAprobacion).toBe(1);
    });
  });

  describe('actor pendiente (RULE-028, D-005)', () => {
    it('1 Especialista, 2 Jefe del Servicio, 3 Gerencia (WI-030)', () => {
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 1)).toEqual(['ACT-12']);
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 2)).toEqual(['ACT-13']);
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 3)).toEqual(['ACT-04']);
    });
    it('todo estado no terminal tiene actor pendiente', () => {
      expect(SM.actorPendiente('APROBADO')).toEqual(['ACT-11']);
      expect(SM.actorPendiente('VERIFICADO')).toEqual(['ACT-15', 'ACT-05']);
      expect(SM.actorPendiente('EN_COTIZACION')).toEqual(['ACT-05']);
      expect(SM.actorPendiente('EN_CATALOGACION')).toEqual(['ACT-16']);
      expect(SM.actorPendiente('DEVUELTO')).toEqual(['ACT-01']);
      expect(SM.actorPendiente('OC_ENVIADA')).toEqual(['ACT-02']);
    });
  });
});
