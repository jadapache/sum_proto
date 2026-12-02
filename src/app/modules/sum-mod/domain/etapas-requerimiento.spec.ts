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
  { tr: 'TR-10b', origen: 'APROBADO', evento: 'confirmarExistencia', ctx: { existenciaValidada: true, servicioConfirmo: true }, destino: 'ATENDIDO' },
  { tr: 'TR-10c', origen: 'APROBADO', evento: 'confirmarHomologo', ctx: { homologoValidado: true, servicioConfirmo: true }, destino: 'EN_ORDEN_COMPRA' },
  { tr: 'TR-02b', origen: 'PENDIENTE_APROBACION', evento: 'cancelar', ctx: { motivo: 'Ya no se requiere' }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-04', origen: 'ENVIADO', evento: 'stockEvaluado', ctx: { existencia: 3, cantidadSolicitada: 10 }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-06', origen: 'PENDIENTE_APROBACION', evento: 'aprobar', ctx: { nivelActual: 1, nivelesActivos: [1, 2] }, destino: 'PENDIENTE_APROBACION' },
  { tr: 'TR-07', origen: 'PENDIENTE_APROBACION', evento: 'aprobar', ctx: { nivelActual: 2, nivelesActivos: [1, 2] }, destino: 'APROBADO' },
  { tr: 'TR-10a', origen: 'APROBADO', evento: 'asignarTipoCompra', ctx: { tipoCompraId: 1 }, destino: 'APROBADO' },
  { tr: 'TR-10d', origen: 'APROBADO', evento: 'verificar', ctx: { verificadoCompras: true, verificadoCoordinacion: true, tipoCompraId: 1 }, destino: 'VERIFICADO' },
  { tr: 'TR-10', origen: 'VERIFICADO', evento: 'enviarRFQ', ctx: { rfqValida: true, tipoCompraId: 1 }, destino: 'EN_COTIZACION' },
  { tr: 'TR-11', origen: 'EN_COTIZACION', evento: 'cerrarRecepcionOfertas', ctx: { cantidadOfertas: 2, esInsumoNuevo: true }, destino: 'EN_VALIDACION_TECNICA' },
  { tr: 'TR-12', origen: 'EN_COTIZACION', evento: 'cerrarRecepcionOfertas', ctx: { cantidadOfertas: 1, esInsumoNuevo: false }, destino: 'EN_COMPARATIVO' },
  { tr: 'TR-13', origen: 'EN_VALIDACION_TECNICA', evento: 'otorgarAval', ctx: { documentosSanitariosCompletos: true }, destino: 'EN_COMPARATIVO' },
  { tr: 'TR-14', origen: 'EN_COMPARATIVO', evento: 'adjudicar', ctx: { seleccionEsMenorValor: true }, destino: 'ADJUDICADO' },
  { tr: 'TR-15', origen: 'EN_COMPARATIVO', evento: 'solicitarSobrecosto', ctx: { seleccionEsMenorValor: false, justificacion: 'Calidad' }, destino: 'PENDIENTE_APROB_SOBRECOSTO' },
  { tr: 'TR-16', origen: 'PENDIENTE_APROB_SOBRECOSTO', evento: 'aprobarSobrecosto', ctx: {}, destino: 'ADJUDICADO' },
  { tr: 'TR-17', origen: 'PENDIENTE_APROB_SOBRECOSTO', evento: 'rechazarSobrecosto', ctx: { motivo: 'Excede' }, destino: 'EN_COMPARATIVO' },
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

  it('cubre las transiciones vigentes (sin TR-08/TR-09, con TR-02b y TR-10d)', () => {
    const ids = new Set(casos.map((c) => c.tr));
    const definidos = new Set(SM.transiciones.map((t) => t.id));
    expect([...definidos].sort()).toEqual([...ids].sort());
    expect(definidos.size).toBe(27);
  });

  it('rechaza eventos no permitidos en el estado (p. ej. aprobar un BORRADOR)', () => {
    const e = error(() => SM.transicionar('BORRADOR', 'aprobar', { nivelActual: 1 }));
    expect(e.code).toBe('TRANSICION_NO_PERMITIDA');
  });

  it('los estados terminales no admiten ningún evento', () => {
    for (const estado of ['ATENDIDO', 'CERRADO'] as const) {
      expect(SM.eventosDisponibles(estado)).toEqual([]);
      expect(SM.actorPendiente(estado)).toEqual([]);
    }
  });

  it('TR-01 exige datos completos (RULE-001)', () => {
    expect(error(() => SM.transicionar('BORRADOR', 'enviar', { datosCompletos: false })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  it.each([
    ['rechazarSobrecosto', 'PENDIENTE_APROB_SOBRECOSTO']
  ] as const)('%s exige motivo', (evento, estado) => {
    expect(error(() => SM.transicionar(estado, evento, { motivo: '  ' })).code).toBe('MOTIVO_OBLIGATORIO');
  });

  describe('D-011: sin rechazo ni devolución; el Servicio cancela', () => {
    it('Pendiente en firma ya no admite rechazar ni devolver', () => {
      expect(SM.eventosDisponibles('PENDIENTE_APROBACION').sort()).toEqual(['aprobar', 'cancelar']);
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

  it('TR-10 exige tipo de compra (RULE-030)', () => {
    expect(error(() => SM.transicionar('VERIFICADO', 'enviarRFQ', { rfqValida: true, tipoCompraId: null })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  it('TR-10d: Verificado exige Compras, Coordinación y tipo de compra; la RFQ no sale de Aprobado', () => {
    const ok = { verificadoCompras: true, verificadoCoordinacion: true, tipoCompraId: 1 };
    for (const falta of ['verificadoCompras', 'verificadoCoordinacion', 'tipoCompraId'] as const) {
      expect(error(() => SM.transicionar('APROBADO', 'verificar', { ...ok, [falta]: falta === 'tipoCompraId' ? null : false })).code).toBe('CONDICION_NO_CUMPLIDA');
    }
    expect(error(() => SM.transicionar('APROBADO', 'enviarRFQ', { rfqValida: true, tipoCompraId: 1 })).code).toBe('TRANSICION_NO_PERMITIDA');
  });

  it('TR-15 exige justificación y selección ≠ menor (RULE-011)', () => {
    expect(error(() => SM.transicionar('EN_COMPARATIVO', 'solicitarSobrecosto', { seleccionEsMenorValor: false, justificacion: '' })).code).toBe('CONDICION_NO_CUMPLIDA');
    expect(error(() => SM.transicionar('EN_COMPARATIVO', 'solicitarSobrecosto', { seleccionEsMenorValor: true, justificacion: 'x' })).code).toBe('CONDICION_NO_CUMPLIDA');
  });

  it('TR-11/12 exigen al menos una oferta', () => {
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
    it('1 Especialista, 2 Jefe del Servicio, 3 Gerencia, 4 Analista Junior de Calidad (D-014)', () => {
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 1)).toEqual(['ACT-12']);
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 2)).toEqual(['ACT-13']);
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 3)).toEqual(['ACT-04']);
      expect(SM.actorPendiente('PENDIENTE_APROBACION', 4)).toEqual(['ACT-14']);
    });
    it('todo estado no terminal tiene actor pendiente', () => {
      expect(SM.actorPendiente('EN_COTIZACION')).toEqual(['ACT-05', 'ACT-10']);
      expect(SM.actorPendiente('EN_COMPARATIVO')).toEqual(['ACT-05', 'ACT-10', 'ACT-11', 'ACT-12']);
      expect(SM.actorPendiente('OC_ENVIADA')).toEqual(['ACT-02']);
    });
  });
});
