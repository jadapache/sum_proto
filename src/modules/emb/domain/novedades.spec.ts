import { describe, expect, it } from 'vitest';
import { Medida } from './models/medida.model';
import { aplicarModificacion, novedadVacia, novedadesPermitidas, validarNovedad } from './novedades';

const medida = (o: Partial<Medida> = {}): Medida => ({
  id: 'EMB-0001', codigoTrazabilidad: '2026-12-01T08:00:00', cedula: '1000000001', nombreColaborador: 'Demo Uno', tipoContrato: 'INDEFINIDO',
  terceroId: 'T-001', numeroPagare: 'P-1', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'CUOTA_FIJA', valor: 200_000, limite: 5_000_000,
  saldo: 5_000_000, afectaPrestaciones: false, estado: 'NUEVO', fechaRecepcion: '2026-12-01', fechaRadicacion: '2026-12-01T08:00:00', observaciones: '', ...o,
});
const nov = (o = {}) => ({ ...novedadVacia('2026-12-10'), soporte: 'Oficio 123', ...o });

describe('novedades sobre una medida', () => {
  it('una medida levantada o terminada no admite novedades', () => {
    expect(novedadesPermitidas(medida({ estado: 'LEVANTADO' }))).toEqual([]);
    expect(validarNovedad(nov({ tipo: 'SUSPENSION' }), medida({ estado: 'TERMINADO' }))['medida']).toBeTruthy();
  });

  it('la insolvencia no aplica a alimentos (excepción legal)', () => {
    const alim = medida({ tipoDescuento: 'ALIMENTOS' });
    expect(novedadesPermitidas(alim)).not.toContain('INSOLVENCIA');
    expect(validarNovedad(nov({ tipo: 'INSOLVENCIA' }), alim)['tipo']).toContain('alimentos');
    expect(novedadesPermitidas(medida())).toContain('INSOLVENCIA');
  });

  it('toda novedad exige el tipo, la fecha de recibido y el soporte', () => {
    expect(validarNovedad(nov({ tipo: '' }), medida())['tipo']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'LEVANTAMIENTO', soporte: ' ' }), medida())['soporte']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'LEVANTAMIENTO', fechaRecibido: '' }), medida())['fechaRecibido']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'LEVANTAMIENTO' }), medida())).toEqual({});
  });

  it('suspensión e insolvencia exigen desde cuándo aplican (RULE-EMB-114)', () => {
    expect(validarNovedad(nov({ tipo: 'INSOLVENCIA', fechaAplicacion: '' }), medida())['fechaAplicacion']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'SUSPENSION', fechaAplicacion: '' }), medida())['fechaAplicacion']).toBeTruthy();
  });

  it('la modificación pide un cambio válido', () => {
    expect(validarNovedad(nov({ tipo: 'MODIFICACION' }), medida())['modificacion']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'MODIFICACION', nuevoValor: 0 }), medida())['nuevoValor']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'MODIFICACION', nuevoValor: 150 }), medida({ formula: 'PORCENTAJE', valor: 30 }))['nuevoValor']).toContain('100');
    expect(validarNovedad(nov({ tipo: 'MODIFICACION', nuevoValor: 10 }), medida({ formula: 'QUINTA_PARTE', valor: null }))['nuevoValor']).toBeTruthy();
    expect(validarNovedad(nov({ tipo: 'MODIFICACION', nuevoBanco: 'Banco', nuevaCuenta: '1' }), medida())['nuevaCuenta']).toContain('alimentos');
    expect(validarNovedad(nov({ tipo: 'MODIFICACION', nuevoValor: 250_000 }), medida())).toEqual({});
  });

  it('aplicar la modificación cambia cuota y cuenta y describe el antes y el después', () => {
    const alim = medida({ tipoDescuento: 'ALIMENTOS', cuentaBeneficiario: { banco: 'Banco A', numeroCuenta: '111' } });
    const r = aplicarModificacion(alim, nov({ tipo: 'MODIFICACION', nuevoValor: 300_000, nuevoBanco: 'Banco B', nuevaCuenta: '222' }));
    expect(r.medida.valor).toBe(300_000);
    expect(r.medida.cuentaBeneficiario).toEqual({ banco: 'Banco B', numeroCuenta: '222' });
    expect(r.detalle).toContain('→ $ 300.000');
    expect(r.detalle).toContain('Banco A 111 → Banco B 222');
  });
});
