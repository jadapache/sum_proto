import { describe, expect, it } from 'vitest';
import { Medida, SolicitudTercero, Tercero } from './models/medida.model';
import {
  BorradorMedida,
  compararPrelacion,
  esReenvio,
  estadoInicial,
  nivelPrelacion,
  siguienteEnCola,
  sinDescuentoPorContrato,
  terceroExistente,
  validarBorrador,
  validarSolicitudTercero,
} from './registro-medida';

function medida(p: Partial<Medida>): Medida {
  return {
    id: '1', codigoTrazabilidad: '2026-12-01T08:00:00', cedula: '1', nombreColaborador: 'Colaborador Demo',
    tipoContrato: 'INDEFINIDO', terceroId: 'T1', numeroPagare: 'P-1', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'QUINTA_PARTE',
    valor: null, limite: null, saldo: null, afectaPrestaciones: false, estado: 'NUEVO', fechaRecepcion: '2026-12-01',
    fechaRadicacion: '2026-12-01T08:00:00', observaciones: '', ...p,
  };
}

function borrador(p: Partial<BorradorMedida> = {}): BorradorMedida {
  return {
    cedula: '1', terceroId: 'T1', solicitudTercero: null, numeroPagare: 'P-1', tipoDescuento: 'EMBARGO_JUDICIAL',
    formula: 'CUOTA_FIJA', valor: 100000, limite: null, sinLimite: true, fechaRecepcion: '2026-12-01',
    bancoBeneficiario: '', cuentaBeneficiario: '', datosBanco: { radicado: '11001400300120260009900', demandanteTipoId: 'CC', demandanteId: '55', demandanteApellidos: 'Uno', demandanteNombres: 'Dos' }, documento: { nombre: 'oficio.pdf', tamano: 1 }, ...p,
  };
}

describe('prelación (RULE-13)', () => {
  it('alimentos es nivel 1, retención 2 y embargo judicial 3', () => {
    expect([nivelPrelacion('ALIMENTOS'), nivelPrelacion('RETENCION'), nivelPrelacion('EMBARGO_JUDICIAL')]).toEqual([1, 2, 3]);
  });

  it('entre iguales gana la más antigua y la jerarquía pesa más que la antigüedad', () => {
    const vieja = medida({ id: '1', codigoTrazabilidad: '2026-01-01T08:00:00', tipoDescuento: 'EMBARGO_JUDICIAL' });
    const nueva = medida({ id: '2', codigoTrazabilidad: '2026-02-01T08:00:00', tipoDescuento: 'EMBARGO_JUDICIAL' });
    const alimentos = medida({ id: '3', codigoTrazabilidad: '2026-03-01T08:00:00', tipoDescuento: 'ALIMENTOS' });
    expect([nueva, alimentos, vieja].sort(compararPrelacion).map((m) => m.id)).toEqual(['3', '1', '2']);
  });
});

describe('estado inicial (RULE-98)', () => {
  it('Pendiente por tercero si el tercero no existe, aunque haya otras medidas', () => {
    expect(estadoInicial(false, [medida({})])).toBe('PENDIENTE_TERCERO');
  });
  it('En cola si el colaborador ya tiene otra medida vigente', () => {
    expect(estadoInicial(true, [medida({})])).toBe('EN_COLA');
  });
  it('Nuevo si es la única', () => {
    expect(estadoInicial(true, [])).toBe('NUEVO');
    expect(estadoInicial(true, [], true)).toBe('EN_COLA');
    expect(estadoInicial(false, [], true)).toBe('PENDIENTE_TERCERO');
  });
});

describe('cola y reenvíos', () => {
  it('la siguiente en cola es la de mayor jerarquía y, entre iguales, la más antigua', () => {
    const cola = [
      medida({ id: 'A', estado: 'EN_COLA', tipoDescuento: 'EMBARGO_JUDICIAL', codigoTrazabilidad: '2026-01-01T08:00:00' }),
      medida({ id: 'B', estado: 'EN_COLA', tipoDescuento: 'ALIMENTOS', codigoTrazabilidad: '2026-02-01T08:00:00' }),
      medida({ id: 'C', estado: 'EN_COLA', cedula: '2', tipoDescuento: 'ALIMENTOS' }),
    ];
    expect(siguienteEnCola(cola, '1')?.id).toBe('B');
    expect(siguienteEnCola(cola, '9')).toBeNull();
  });

  it('el mismo pagaré del mismo colaborador y tercero es un reenvío, sin importar mayúsculas', () => {
    const existentes = [medida({ numeroPagare: 'Pg-77' })];
    expect(esReenvio(existentes, '1', 'T1', ' pg-77 ')).toBe(true);
    expect(esReenvio(existentes, '1', 'T2', 'pg-77')).toBe(false);
    expect(esReenvio(existentes, '2', 'T1', 'pg-77')).toBe(false);
  });
});

describe('contrato (RULE-99)', () => {
  it('practicantes y aprendices no tienen descuento', () => {
    expect(sinDescuentoPorContrato('PRACTICANTE')).toBe(true);
    expect(sinDescuentoPorContrato('APRENDIZ')).toBe(true);
    expect(sinDescuentoPorContrato('FIJO')).toBe(false);
  });
});

describe('validación del registro', () => {
  it('un borrador completo es válido', () => {
    expect(validarBorrador(borrador(), true)).toEqual({});
  });

  it('exige colaborador existente, tercero (o su solicitud), pagaré y fecha de recepción', () => {
    const e = validarBorrador(borrador({ cedula: '', terceroId: null, numeroPagare: ' ', fechaRecepcion: '' }), false);
    expect(Object.keys(e).sort()).toEqual(['cedula', 'fechaRecepcion', 'numeroPagare', 'tercero']);
    expect(validarBorrador(borrador({ cedula: '9' }), false)['cedula']).toMatch(/no existe/);
  });

  it('con tercero por crear basta el nombre solicitado', () => {
    expect(validarBorrador(borrador({ terceroId: null, solicitudTercero: { nombre: 'Juzgado Demo', nit: '', tipo: 'JUZGADO', observaciones: '' } }), true)).toEqual({});
  });

  it('la quinta parte no pide valor; cuota fija y porcentaje sí, y el porcentaje no pasa de 100', () => {
    expect(validarBorrador(borrador({ formula: 'QUINTA_PARTE', valor: null }), true)).toEqual({});
    expect(validarBorrador(borrador({ formula: 'CUOTA_FIJA', valor: null }), true)['valor']).toBeDefined();
    expect(validarBorrador(borrador({ formula: 'PORCENTAJE', valor: 120 }), true)['valor']).toMatch(/100/);
  });

  it('en alimentos exige banco y cuenta del beneficiario (RULE-95)', () => {
    const e = validarBorrador(borrador({ tipoDescuento: 'ALIMENTOS' }), true);
    expect(Object.keys(e).sort()).toEqual(['banco', 'cuenta']);
    expect(validarBorrador(borrador({ tipoDescuento: 'ALIMENTOS', bancoBeneficiario: 'Banco Demo', cuentaBeneficiario: '123456789' }), true)).toEqual({});
  });
});

describe('solicitud de creación de tercero', () => {
  const maestro: Tercero[] = [{ id: 'T-1', nit: '800000001-1', nombre: 'Juzgado Demo 1 Civil Municipal' }];
  const solicitud = (p: Partial<SolicitudTercero> = {}): SolicitudTercero => ({ nombre: 'Juzgado Nuevo', nit: '', tipo: 'JUZGADO', observaciones: '', ...p });

  it('pide nombre y valida el formato del NIT cuando se informa', () => {
    expect(validarSolicitudTercero(solicitud(), maestro)).toEqual({});
    expect(validarSolicitudTercero(solicitud({ nombre: ' ' }), maestro)['nombre']).toBeDefined();
    expect(validarSolicitudTercero(solicitud({ nit: 'abc' }), maestro)['nit']).toBeDefined();
    expect(validarSolicitudTercero(solicitud({ nit: '900123456-7' }), maestro)).toEqual({});
  });

  it('no deja pedir un tercero que ya existe, por nombre (sin tildes ni mayúsculas) o por NIT', () => {
    expect(terceroExistente(maestro, 'juzgado demo 1 civil  municipal', '')?.id).toBe('T-1');
    expect(terceroExistente(maestro, 'Otro nombre', '800000001')?.id).toBe('T-1');
    expect(terceroExistente(maestro, 'Otro nombre', '')).toBeNull();
    expect(validarSolicitudTercero(solicitud({ nombre: 'JUZGADO DEMO 1 CIVIL MUNICIPAL' }), maestro)['nombre']).toMatch(/Ya existe/);
  });
});

describe('documento y datos del banco al registrar', () => {
  it('exige el PDF del documento recibido', () => {
    expect(validarBorrador(borrador({ documento: null }), true)['documento']).toContain('PDF');
    expect(validarBorrador(borrador(), true)['documento']).toBeUndefined();
  });

  it('en embargo judicial exige radicado de 23 dígitos y datos del demandante; en otros tipos no', () => {
    const vacio = { radicado: '123', demandanteTipoId: 'CC' as const, demandanteId: '', demandanteApellidos: '', demandanteNombres: '' };
    const e = validarBorrador(borrador({ tipoDescuento: 'EMBARGO_JUDICIAL', datosBanco: vacio }), true);
    expect(Object.keys(e).sort()).toEqual(['demandanteApellidos', 'demandanteId', 'demandanteNombres', 'radicado']);
    expect(validarBorrador(borrador({ tipoDescuento: 'RETENCION', datosBanco: vacio }), true)['radicado']).toBeUndefined();
  });
});
