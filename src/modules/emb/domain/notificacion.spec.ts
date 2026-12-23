import { describe, expect, it } from 'vitest';
import { Colaborador, Medida } from './models/medida.model';
import { ETIQUETA_TRAMITE, construirCorreo, fechaLimiteTexto, criteriosRevision, tramiteDe, validarNotificacion, validarRevision } from './notificacion';

const medida = (o: Partial<Medida> = {}): Medida => ({
  id: '1', codigoTrazabilidad: '2026-12-01T08:00:00', cedula: '1000000001', nombreColaborador: 'Colaborador Demo Uno', tipoContrato: 'INDEFINIDO',
  terceroId: 'T-001', numeroPagare: 'P-1', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'CUOTA_FIJA', valor: 200_000, limite: 5_000_000,
  saldo: 5_000_000, afectaPrestaciones: false, estado: 'NUEVO', fechaRecepcion: '2026-12-01', fechaRadicacion: '2026-12-01T08:00:00', observaciones: '', ...o,
});
const colab: Colaborador = { cedula: '1000000001', nombres: 'Colaborador', apellidos: 'Demo Uno', cargo: 'Auxiliar', tipoContrato: 'INDEFINIDO', activo: true, correo: 'colaborador.uno@ejemplo.test' };
const notif = { fecha: '2026-12-02T10:00:00', usuario: 'Profesional de nómina', correo: 'x@ejemplo.test', asunto: 'a', cuerpo: 'b' };

describe('notificación al colaborador', () => {
  const envio = new Date('2026-09-22T10:25:00');
  const col = { ...colab, empresa: 'HIC' };

  it('el correo sigue el formato actual: asunto fijo, saludo, tabla de una fila y plazo para el levantamiento', () => {
    const c = construirCorreo(medida({ tipoDescuento: 'RETENCION', fechaRecepcion: '2026-09-08' }), col, 'Cooperativa Demo', envio);
    expect(c.para).toBe('colaborador.uno@ejemplo.test');
    expect(c.cc).toEqual(['equipo.nomina@ejemplo.test']);
    expect(c.asunto).toBe('NOTIFICACIÓN DE EMBARGO Y/O RETENCIÓN SALARIAL NOMINA');
    expect(c.apertura[0]).toBe('Buen día respetado(a) colaborador(a):');
    expect(c.apertura[1]).toBe('Reciba un cordial saludo,');
    expect(c.encabezados.length).toBe(11);
    expect(c.fila).toEqual(['2026', 'SEPTIEMBRE', 'HIC', 'ACTIVO', '1000000001', 'COLABORADOR DEMO UNO', 'COOPERATIVA DEMO', '$5,000,000', 'RETENCIÓN SALARIAL', 'Cuota fija de $200,000', '08/09/2026']);
    expect(c.cierre[0]).toContain('fecha límite de recepción del mencionado documento es el día 25 DE SEPTIEMBRE DEL 2026');
    expect(c.cierre).toContain('Quedo atenta.');
    expect(c.cierre[c.cierre.length - 1]).toBe('Cordialmente,');
    expect(c.avisoLegal).toContain('Ley 1581 de 2012');
    expect(c.adjunto).toBe('RETENCIÓN SALARIAL-COLABORADOR DEMO UNO-COOPERATIVA DEMO.pdf');
    expect(c.cuerpo).toContain('NOMBRE Y APELLIDOS: COLABORADOR DEMO UNO');
  });

  it('el estado del empleado indica si la medida está en cola y el cálculo cubre porcentaje, quinta parte y sin límite', () => {
    expect(construirCorreo(medida({ estado: 'EN_COLA' }), col, 'X', envio).fila[3]).toBe('ACTIVO-EN COLA');
    expect(construirCorreo(medida(), { ...col, activo: false }, 'X', envio).fila[3]).toBe('RETIRADO');
    expect(construirCorreo(medida({ formula: 'PORCENTAJE', valor: 40, limite: null }), col, 'X', envio).fila.slice(7, 10)).toEqual(['SIN LÍMITE', 'EMBARGO JUDICIAL', '40% del valor base de cálculo']);
    expect(construirCorreo(medida({ formula: 'QUINTA_PARTE', valor: null }), col, 'X', envio).fila[9]).toBe('Quinta parte');
  });

  it('el plazo para el levantamiento se cuenta desde el envío', () => {
    expect(fechaLimiteTexto(new Date('2026-12-30T08:00:00'))).toBe('2 DE ENERO DEL 2027');
  });

  it('no se notifica dos veces, ni sin correo, ni una medida que ya no está vigente', () => {
    expect(validarNotificacion(medida(), colab)).toBeNull();
    expect(validarNotificacion(medida({ notificacion: notif }), colab)).toContain('Ya se notificó');
    expect(validarNotificacion(medida(), { ...colab, correo: undefined })).toContain('correo institucional');
    expect(validarNotificacion(medida({ estado: 'LEVANTADO' }), colab)).toContain('no está vigente');
  });
});

describe('revisión de calidad', () => {
  it('exige la notificación y todos los puntos; la cuenta solo se verifica en alimentos', () => {
    const m = medida();
    expect(criteriosRevision(m)).toEqual([
      'La entidad y el número de proceso o pagaré coinciden con el oficio.',
      'El tipo de medida, el valor y el límite coinciden con el oficio.',
    ]);
    expect(criteriosRevision(medida({ cuentaBeneficiario: { banco: 'B', numeroCuenta: '1' } })).pop()).toBe('La cuenta del beneficiario está verificada.');
    expect(validarRevision(m, criteriosRevision(m))).toContain('notifica');
    const n = medida({ notificacion: notif });
    expect(validarRevision(n, [])).toContain('Confirme');
    expect(validarRevision(n, criteriosRevision(n).slice(1))).toContain('Confirme');
    expect(validarRevision(n, criteriosRevision(n))).toBeNull();
    expect(validarRevision(medida({ notificacion: notif, revision: { fecha: 'f', usuario: 'u', observaciones: '' } }), criteriosRevision(n))).toContain('ya está aprobada');
  });

  it('el trámite sigue el orden: sin notificar, en revisión, revisada', () => {
    expect(ETIQUETA_TRAMITE[tramiteDe(medida())]).toBe('Sin notificar');
    expect(ETIQUETA_TRAMITE[tramiteDe(medida({ notificacion: notif }))]).toBe('Notificada · en revisión');
    expect(ETIQUETA_TRAMITE[tramiteDe(medida({ notificacion: notif, revision: { fecha: 'f', usuario: 'u', observaciones: '' } }))]).toBe('Revisada');
  });
});
