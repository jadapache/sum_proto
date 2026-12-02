import { describe, expect, it } from 'vitest';
import { ETAPAS } from '../models/enums';
import {
  ESTADOS_FLUJO,
  FlujoError,
  eventosDisponibles,
  estaCerrada,
  siguienteNivelFirma,
  transicionar
} from './flujo-compras';
import { estadoFlujoDe, migrarEstado } from './migracion-estados';

const error = (fn: () => unknown): FlujoError => {
  try {
    fn();
  } catch (e) {
    return e as FlujoError;
  }
  throw new Error('no lanzó');
};

describe('flujo de compras: cinco estados (D-011)', () => {
  it('define exactamente los cinco estados, sin Devuelta ni Rechazada', () => {
    expect([...ESTADOS_FLUJO]).toEqual(['PENDIENTE', 'EN_REVISION', 'COTIZACION', 'ENVIADO', 'RECIBIDO']);
  });

  describe('firmas dentro de Pendiente', () => {
    it('una firma intermedia mantiene Pendiente y avanza el nivel', () => {
      const r = transicionar('PENDIENTE', 'firmar', 'ACT-10', { nivelesActivos: [1, 2], nivelActual: 1 });
      expect(r.destino).toBe('PENDIENTE');
      expect(r.nivelAprobacion).toBe(2);
    });

    it('la última firma pasa la solicitud a En Revisión', () => {
      const r = transicionar('PENDIENTE', 'firmar', 'ACT-04', { nivelesActivos: [1, 2], nivelActual: 2 });
      expect(r.destino).toBe('EN_REVISION');
      expect(r.nivelAprobacion).toBeNull();
    });

    it('calcula el siguiente nivel con niveles configurables', () => {
      expect(siguienteNivelFirma({ nivelesActivos: [3, 1, 2], nivelActual: 1 })).toBe(2);
      expect(siguienteNivelFirma({})).toBe(2);
    });

    it('no existe devolver ni rechazar', () => {
      expect(eventosDisponibles('PENDIENTE', 'ACT-10')).toEqual(['firmar']);
      expect(eventosDisponibles('PENDIENTE', 'ACT-01')).toEqual(['cancelar']);
      expect(error(() => transicionar('PENDIENTE', 'firmar', 'ACT-05')).code).toBe('ACTOR_NO_PERMITIDO');
    });
  });

  describe('En Revisión: tres salidas', () => {
    const ok = { servicioConfirmo: true };

    it('existencias confirmadas → Recibido', () => {
      const r = transicionar('EN_REVISION', 'confirmarExistencia', 'ACT-05', { ...ok, existenciaValidada: true });
      expect(r.destino).toBe('RECIBIDO');
    });

    it('homólogo confirmado → Enviado', () => {
      const r = transicionar('EN_REVISION', 'confirmarHomologo', 'ACT-10', { ...ok, homologoValidado: true });
      expect(r.destino).toBe('ENVIADO');
    });

    it('sin existencias ni homólogo → Cotización', () => {
      expect(transicionar('EN_REVISION', 'iniciarCotizacion', 'ACT-11').destino).toBe('COTIZACION');
    });

    it('sin confirmación del servicio no se cierra la revisión', () => {
      const e = error(() => transicionar('EN_REVISION', 'confirmarExistencia', 'ACT-05', { existenciaValidada: true }));
      expect(e.code).toBe('CONDICION_NO_CUMPLIDA');
    });
  });

  describe('Cotización, Enviado y Recibido', () => {
    const completo = { ofertaSeleccionada: true, ofertaValidadaEspecialista: true, codigoDisponible: true, ocValida: true };

    it('envía la OC solo con oferta validada, código y OC válida', () => {
      expect(transicionar('COTIZACION', 'enviarOC', 'ACT-05', completo).destino).toBe('ENVIADO');
      expect(error(() => transicionar('COTIZACION', 'enviarOC', 'ACT-05', { ...completo, codigoDisponible: false })).code).toBe(
        'CONDICION_NO_CUMPLIDA'
      );
    });

    it('Bodega registra el ingreso y finaliza en Recibido', () => {
      expect(transicionar('ENVIADO', 'recibir', 'ACT-02', { ingresoBodega: true }).destino).toBe('RECIBIDO');
      expect(error(() => transicionar('ENVIADO', 'recibir', 'ACT-05', { ingresoBodega: true })).code).toBe('ACTOR_NO_PERMITIDO');
    });

    it('no hay transiciones fuera del orden', () => {
      expect(error(() => transicionar('PENDIENTE', 'enviarOC', 'ACT-05', completo)).code).toBe('TRANSICION_NO_PERMITIDA');
    });
  });

  describe('cancelación: marca de cierre, solo el Servicio', () => {
    it('conserva el estado y exige motivo', () => {
      const r = transicionar('COTIZACION', 'cancelar', 'ACT-01', { motivo: 'Sin ofertas de proveedor' });
      expect(r.destino).toBe('COTIZACION');
      expect(r.cancelacion).toBe(true);
      expect(error(() => transicionar('COTIZACION', 'cancelar', 'ACT-01', { motivo: ' ' })).code).toBe('MOTIVO_OBLIGATORIO');
    });

    it('otro actor no puede cancelar', () => {
      for (const actor of ['ACT-05', 'ACT-10', 'ACT-11', 'ACT-12', 'ACT-04'] as const) {
        expect(error(() => transicionar('EN_REVISION', 'cancelar', actor, { motivo: 'x' })).code).toBe('ACTOR_NO_PERMITIDO');
      }
    });

    it('no se cancela una solicitud con OC enviada ni recibida', () => {
      expect(error(() => transicionar('ENVIADO', 'cancelar', 'ACT-01', { motivo: 'x' })).code).toBe('TRANSICION_NO_PERMITIDA');
      expect(error(() => transicionar('RECIBIDO', 'cancelar', 'ACT-01', { motivo: 'x' })).code).toBe('TRANSICION_NO_PERMITIDA');
    });

    it('una solicitud cancelada queda cerrada: ningún evento procede', () => {
      expect(estaCerrada('COTIZACION', true)).toBe(true);
      expect(eventosDisponibles('COTIZACION', 'ACT-01', true)).toEqual([]);
      expect(error(() => transicionar('COTIZACION', 'iniciarCotizacion', 'ACT-05', { cancelada: true })).code).toBe('SOLICITUD_CANCELADA');
    });

    it('Recibido cierra la solicitud', () => {
      expect(estaCerrada('RECIBIDO', false)).toBe(true);
      expect(eventosDisponibles('RECIBIDO', 'ACT-02')).toEqual([]);
    });
  });
});

describe('migración de los 20 estados anteriores', () => {
  it('todo estado anterior tiene equivalente entre los cinco', () => {
    for (const e of ETAPAS) expect(ESTADOS_FLUJO).toContain(estadoFlujoDe(e));
  });

  it('agrupa por etapa del flujo', () => {
    expect(migrarEstado('BORRADOR')).toEqual({ estado: 'PENDIENTE', etapa: 'BORRADOR', cancelada: false });
    expect(migrarEstado('PENDIENTE_APROBACION').estado).toBe('PENDIENTE');
    expect(migrarEstado('APROBADO').estado).toBe('EN_REVISION');
    expect(migrarEstado('EN_COMPARATIVO').estado).toBe('COTIZACION');
    expect(migrarEstado('OC_ENVIADA').estado).toBe('ENVIADO');
    expect(migrarEstado('RECEPCION_PARCIAL').estado).toBe('ENVIADO');
    expect(migrarEstado('CERRADO').estado).toBe('RECIBIDO');
    expect(migrarEstado('ATENDIDO').estado).toBe('RECIBIDO');
  });

  it('rechazadas y canceladas pasan a marca de cancelación sobre el último estado', () => {
    expect(migrarEstado('RECHAZADO')).toEqual({ estado: 'PENDIENTE', etapa: 'PENDIENTE_APROBACION', cancelada: true });
    expect(migrarEstado('CANCELADO', 'EN_COMPARATIVO')).toEqual({ estado: 'COTIZACION', etapa: 'EN_COMPARATIVO', cancelada: true });
  });
});
