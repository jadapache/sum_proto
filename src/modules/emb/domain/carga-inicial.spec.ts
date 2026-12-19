import { describe, expect, it } from 'vitest';
import { COLABORADORES_DEMO, MEDIDAS_DEMO, TERCEROS_DEMO } from '../data-access/data/embargos.seed';
import { ContextoCarga, normalizar, numeroCo, prepararCarga } from './carga-inicial';

const ctx: ContextoCarga = { colaboradores: COLABORADORES_DEMO, terceros: TERCEROS_DEMO, existentes: MEDIDAS_DEMO };

// Encabezado como el de la hoja EMBARGOS del histórico (con las columnas que usa la carga y otras que ignora).
const ENC = ['ORD', 'AÑO', 'MES', 'EMPRESA A LA CUAL SE ENCUENTRA VINCULADO EL COLABORADOR', 'ESTADO EMPLEADO', 'CÉDULA', 'NOMBRE Y APELLIDOS',
  'NOMBRE COOPERATIVA O JUZGADO', 'LÍMITE DE LA MEDIDA', 'TIPO DE DESCUENTO', 'TIPO', 'EMBARGOS SALARIOS, RETENCIONES, ETC.', 'DATOS DE LA DEUDA',
  'OBSERVACIÓN', 'PAGARÉ (DEBIDAMENTE DILIGENCIADO)', 'DATOS PARA CONSIGNACIÓN', 'INFORMAR A', 'FECHA DE RECEPCIÓN DE DOCUMENTO'];

interface F { estado?: string; cedula: string; entidad: string; limite?: string; tipoDesc?: string; tipo: string; clase?: string; deuda: string; fecha: string }
const fila = (f: F): string[] => {
  const c = ENC.map(() => '');
  c[4] = f.estado ?? 'ACTIVO'; c[5] = f.cedula; c[7] = f.entidad; c[8] = f.limite ?? ''; c[9] = f.tipoDesc ?? 'EMBARGO JUDICIAL'; c[10] = f.tipo;
  c[11] = f.clase ?? ''; c[12] = f.deuda; c[17] = f.fecha;
  return c;
};
const hoja = (...filas: F[]) => [ENC, ...filas.map(fila)];
const buena: F = { cedula: '1000000003', entidad: 'Juzgado Demo 1 Civil Municipal', limite: '3000000', tipo: '0.5', deuda: 'Proceso 2026-00045', fecha: '2026-10-05' };

describe('carga inicial desde el histórico (hoja EMBARGOS)', () => {
  it('lee números y textos del histórico', () => {
    expect(numeroCo('$8.000.000')).toBe(8_000_000);
    expect(numeroCo('1.094.295,50')).toBe(1_094_295.5);
    expect(numeroCo('8000000')).toBe(8_000_000);
    expect(numeroCo('0.5')).toBe(0.5);
    expect(numeroCo('sin límite')).toBeNull();
    expect(normalizar('  Límite  de la MEDIDA ')).toBe('LIMITE DE LA MEDIDA');
  });

  it('carga una medida con consecutivo nuevo, límite como saldo y revisión de la carga inicial', () => {
    const r = prepararCarga(hoja(buena), ctx, new Date('2026-12-18T10:00:00'));
    expect(r.errorArchivo).toBeNull();
    expect(r.errores).toEqual([]);
    expect(r.medidas[0]).toMatchObject({ id: 'EMB-0004', cedula: '1000000003', terceroId: 'T-001', numeroPagare: 'Proceso 2026-00045', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'PORCENTAJE', valor: 50, limite: 3_000_000, saldo: 3_000_000, estado: 'NUEVO', fechaRecepcion: '2026-10-05' });
    expect(r.medidas[0].revision?.usuario).toBe('Carga inicial');
    expect(r.notas.join(' ')).toContain('saldo');
  });

  it('interpreta la columna TIPO: porcentaje en decimal o con %, quinta parte y cuota fija escrita a mano', () => {
    const tipos = ['0.3', '50%', 'QUINTA', 'CUOTA FIJA 300.000', 'CUOTA MENSUAL $1.094.295', 'EMBARGO Y RETENCIÓN DE LA QUINTA PARTE QUE EXCEDA DEL SALARIO MÍNIMO'];
    const r = prepararCarga(hoja(...tipos.map((tipo, i) => ({ ...buena, cedula: '1000000004', tipo, deuda: `P-${i}` }))), ctx);
    expect(r.errores).toEqual([]);
    expect(r.medidas.map((m) => [m.formula, m.valor])).toEqual([
      ['PORCENTAJE', 30], ['PORCENTAJE', 50], ['QUINTA_PARTE', null], ['CUOTA_FIJA', 300_000], ['CUOTA_FIJA', 1_094_295], ['QUINTA_PARTE', null],
    ]);
  });

  it('consolida los registros mensuales de una medida y toma el último', () => {
    const r = prepararCarga(hoja({ ...buena, limite: '1000000', fecha: '2026-08-05' }, { ...buena, limite: '2500000', fecha: '2026-09-05' }), ctx);
    expect(r.filasLeidas).toBe(2);
    expect(r.totalFilas).toBe(1);
    expect(r.medidas.length).toBe(1);
    expect(r.medidas[0].limite).toBe(2_500_000);
    expect(r.avisos[0].mensaje).toContain('2 registros mensuales');
  });

  it('rechaza cada medida con su motivo y sigue con las demás', () => {
    const r = prepararCarga(hoja(
      buena,
      { ...buena, cedula: '9999999999', deuda: 'X-1' },
      { ...buena, entidad: 'Entidad Inexistente Ltda', deuda: 'X-2' },
      { ...buena, tipoDesc: 'LIBRANZA', deuda: 'X-3' },
      { ...buena, tipoDesc: 'OTRO', deuda: 'X-4' },
      { ...buena, tipo: 'N/A', deuda: 'X-5' },
      { ...buena, fecha: 'pronto', deuda: 'X-6' },
      { ...buena, deuda: '' },
      { ...buena, estado: 'LIQUIDADO', deuda: 'X-8' },
    ), ctx);
    expect(r.medidas.length).toBe(1);
    const por = Object.fromEntries(r.errores.map((e) => [e.fila, e.mensaje]));
    expect(por[3]).toContain('colaborador no existe');
    expect(por[4]).toContain('maestro de terceros');
    expect(por[5]).toContain('libranza');
    expect(por[6]).toContain('tipo de descuento');
    expect(por[7]).toContain('forma de cálculo');
    expect(por[8]).toContain('fecha');
    expect(por[9]).toContain('datos de la deuda');
    expect(por[10]).toContain('liquidado');
  });

  it('toma el tipo de la columna EMBARGOS SALARIOS cuando TIPO DE DESCUENTO viene vacío o con basura', () => {
    const r = prepararCarga(hoja({ ...buena, tipoDesc: '0.3', clase: 'Retención salarial' }), ctx);
    expect(r.medidas[0].tipoDescuento).toBe('RETENCION');
  });

  it('un límite que no es número se carga sin límite, con aviso', () => {
    const r = prepararCarga(hoja({ ...buena, limite: 'SIN LIMITE' }), ctx);
    expect(r.medidas[0].limite).toBeNull();
    expect(r.avisos[0].mensaje).toContain('sin límite');
  });

  it('rechaza el reenvío de una deuda que ya existe', () => {
    const r = prepararCarga(hoja({ ...buena, cedula: '1000000001', entidad: 'Juzgado Demo 2 de Familia', tipoDesc: 'ALIMENTOS', deuda: 'DEMO-2026-00101' }), ctx);
    expect(r.medidas.length).toBe(0);
    expect(r.errores[0].mensaje).toContain('reenvío');
  });

  it('el estado «EN COLA» del histórico se conserva, y si el colaborador ya tiene una descontando pasa a cola con aviso', () => {
    const cola = prepararCarga(hoja({ ...buena, estado: 'ACTIVO-EN COLA' }), ctx);
    expect(cola.medidas[0].estado).toBe('EN_COLA');
    const r = prepararCarga(hoja({ ...buena, cedula: '1000000001', entidad: 'Cooperativa Demo', deuda: 'DUP-1' }), ctx);
    expect(r.medidas[0].estado).toBe('EN_COLA');
    expect(r.avisos.some((a) => a.mensaje.includes('EMB-0001'))).toBe(true);
  });

  it('avisa cuando una medida de alimentos queda sin cuenta del beneficiario', () => {
    const r = prepararCarga(hoja({ ...buena, tipoDesc: 'ALIMENTOS', tipo: '0.3' }), ctx);
    expect(r.notas.join(' ')).toContain('sin cuenta');
  });

  it('rechaza una hoja sin el encabezado del histórico o sin registros', () => {
    expect(prepararCarga([['a', 'b'], ['1', '2']], ctx).errorArchivo).toContain('encabezado');
    expect(prepararCarga([ENC], ctx).errorArchivo).toContain('no trae registros');
  });

  it('encuentra el encabezado aunque no esté en la primera fila', () => {
    const r = prepararCarga([['Reporte'], [], ...hoja(buena)], ctx);
    expect(r.errorArchivo).toBeNull();
    expect(r.medidas.length).toBe(1);
  });
});
