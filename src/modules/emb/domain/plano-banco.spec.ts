import { describe, expect, it } from 'vitest';
import { COLABORADORES_DEMO, MEDIDAS_DEMO, TERCEROS_DEMO } from '../data-access/data/embargos.seed';
import { LineaLiquidacion } from './liquidacion';
import { Medida } from './models/medida.model';
import { construirPlano, expedienteDe, sanitizarNombre } from './plano-banco';

const linea = (medidaId: string, cedula: string, descuento: number): LineaLiquidacion =>
  ({ medidaId, cedula, cuota: descuento, descuento, pendiente: 0, saldoProyectado: null, motivo: null, alertas: [], traza: {} as never });
const FECHA = new Date(2026, 11, 18);
const plano = (lineas: LineaLiquidacion[], medidas: readonly Medida[] = MEDIDAS_DEMO) => construirPlano(lineas, medidas, COLABORADORES_DEMO, TERCEROS_DEMO, FECHA);

describe('archivo plano del Banco Agrario', () => {
  it('arma cabecera y detalle de 200 caracteres con cada campo en su posición', () => {
    const r = plano([linea('EMB-0001', '1000000001', 960_000)]);
    expect(r.errores).toEqual([]);
    const [cab, det] = r.txt.trimEnd().split('\r\n');
    expect(cab).toHaveLength(200);
    expect(det).toHaveLength(200);
    expect(cab.slice(23, 33)).toBe('0000000001'); // total de registros
    expect(cab.slice(73, 74)).toBe('3'); // tipo de id del consignante
    expect(cab.slice(75, 85)).toBe('900000000 ');
    expect(det.slice(0, 6)).toBe('000001');
    expect(det.slice(6, 14)).toBe('20261218');
    expect(det.slice(14, 18)).toBe('0030'); // oficina de origen
    expect(det.slice(18, 22)).toBe('1002'); // oficina de destino
    expect(det.slice(22, 23)).toBe('6'); // alimentos
    expect(det.slice(23, 33)).toBe('0000000012'); // expediente: 5 dígitos tras el año, con ceros a la izquierda
    expect(det.slice(33, 45)).toBe('100000000002'); // cuenta judicial
    expect(det.slice(45, 57)).toBe('001234567890'); // cuenta del beneficiario
    expect(det.slice(57, 73)).toBe('       960000.00'); // valor con dos decimales
    expect(det.slice(97, 117)).toBe('DEMANDANTE DEMO     ');
    expect(det.slice(137, 157)).toBe('DEMO UNO            ');
    expect(det.slice(177, 200)).toBe('11001400300120260001200');
    expect(r.nombreArchivo).toBe('GD2026121800900000000_01.txt');
    expect(r.total).toBe(960_000);
  });

  it('el concepto de un embargo judicial es 1 y la cuenta de ahorros va en cero', () => {
    const r = plano([linea('EMB-0002', '1000000001', 500_000)]);
    expect(r.errores).toEqual([]);
    const det = r.txt.trimEnd().split('\r\n')[1];
    expect(det.slice(22, 23)).toBe('1');
    expect(det.slice(45, 57)).toBe('000000000000');
  });

  it('deja fuera las retenciones, lo que no se descuenta y no deja filas en blanco', () => {
    const r = plano([linea('EMB-0003', '1000000002', 149_095), linea('EMB-0001', '1000000001', 0)]);
    expect(r.registros).toEqual([]);
    expect(r.txt).toBe('');
  });

  it('el semáforo bloquea y dice qué campo falla en cada medida', () => {
    const rota: Medida = { ...MEDIDAS_DEMO[0], datosBanco: { ...MEDIDAS_DEMO[0].datosBanco!, radicado: '123', demandanteId: 'ABC', demandanteNombres: 'Un nombre larguísimo que supera el límite' } };
    const r = plano([linea('EMB-0001', '1000000001', 960_000)], [rota]);
    expect(r.txt).toBe('');
    const campos = r.errores.map((e) => e.campo);
    expect(campos).toContain('Radicado');
    expect(campos).toContain('Identificación del demandante');
    expect(campos).toContain('Demandante');
  });

  it('bloquea si el juzgado no tiene cuenta judicial u oficina en el maestro, o si falta la cuenta del beneficiario de alimentos', () => {
    const sinCuenta = construirPlano([linea('EMB-0001', '1000000001', 1)], MEDIDAS_DEMO, COLABORADORES_DEMO, TERCEROS_DEMO.map((t) => ({ ...t, cuentaJudicial: undefined, oficinaDestino: undefined })), FECHA);
    expect(sinCuenta.errores.map((e) => e.campo)).toEqual(expect.arrayContaining(['Cuenta judicial', 'Oficina de destino']));
    const sinBenef = plano([linea('EMB-0001', '1000000001', 1)], [{ ...MEDIDAS_DEMO[0], cuentaBeneficiario: undefined }]);
    expect(sinBenef.errores.map((e) => e.campo)).toContain('Cuenta de ahorros');
  });

  it('sanitiza nombres y calcula el expediente', () => {
    expect(sanitizarNombre('  Muñoz-Peña, José Ángel. ')).toBe('MUNOZ PENA JOSE ANGEL');
    expect(expedienteDe('11001400300120260001200')).toBe('00012');
  });
});
