import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { BorradorMedida } from '../domain/registro-medida';
import { novedadVacia } from '../domain/novedades';
import { criteriosRevision } from '../domain/notificacion';
import { MedidaService } from './medida.service';

function borrador(p: Partial<BorradorMedida> = {}): BorradorMedida {
  return {
    cedula: '1000000002', terceroId: 'T-001', solicitudTercero: null, numeroPagare: 'DEMO-NUEVO-1', tipoDescuento: 'EMBARGO_JUDICIAL',
    formula: 'CUOTA_FIJA', valor: 100000, limite: 1000000, sinLimite: false, fechaRecepcion: '2026-12-01',
    bancoBeneficiario: '', cuentaBeneficiario: '', ...p,
  };
}

describe('MedidaService', () => {
  let svc: MedidaService;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    svc = TestBed.inject(MedidaService);
  });

  it('una medida sobre un colaborador que ya tiene otra queda En cola', () => {
    const r = svc.registrar(borrador());
    expect(r.ok && r.medida.estado).toBe('EN_COLA');
  });

  it('el primer registro de un colaborador sin medidas queda Nuevo, con saldo igual al límite y consecutivo', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003' }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.medida.estado).toBe('NUEVO');
      expect(r.medida.saldo).toBe(1000000);
      expect(r.medida.id).toBe('EMB-0004');
    }
  });

  it('con tercero por crear queda Pendiente por tercero y registra la solicitud a Contabilidad', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003', terceroId: null, solicitudTercero: { nombre: 'Juzgado Demo 9', nit: '', tipo: 'JUZGADO', observaciones: '' } }));
    expect(r.ok && r.medida.estado).toBe('PENDIENTE_TERCERO');
    expect(svc.solicitudesTercero().map((s) => s.nombre)).toEqual(['Juzgado Demo 9']);
  });

  it('un reenvío del mismo pagaré no crea medida nueva', () => {
    const antes = svc.medidas().length;
    const r = svc.registrar(borrador({ cedula: '1000000001', terceroId: 'T-002', numeroPagare: 'demo-2026-00101' }));
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reenvio).toBe(true);
    expect(svc.medidas().length).toBe(antes);
  });

  it('rechaza un borrador inválido sin guardar nada', () => {
    const antes = svc.medidas().length;
    const r = svc.registrar(borrador({ numeroPagare: '' }));
    expect(!r.ok && r.errores['numeroPagare']).toBeDefined();
    expect(svc.medidas().length).toBe(antes);
  });

  it('levantar la medida activa pasa a Nuevo la siguiente en cola', () => {
    svc.levantar('EMB-0001');
    const m = (id: string) => svc.medidas().find((x) => x.id === id)?.estado;
    expect(m('EMB-0001')).toBe('LEVANTADO');
    expect(m('EMB-0002')).toBe('NUEVO');
  });

  it('levantar una medida que estaba en cola no mueve a las demás', () => {
    svc.levantar('EMB-0002');
    expect(svc.medidas().find((x) => x.id === 'EMB-0001')?.estado).toBe('NUEVO');
    expect(svc.medidas().find((x) => x.id === 'EMB-0002')?.estado).toBe('LEVANTADO');
  });

  it('lo registrado se guarda en localStorage y sobrevive a una recarga', () => {
    svc.registrar(borrador({ cedula: '1000000003' }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const recargado = TestBed.inject(MedidaService);
    expect(recargado.medidas().length).toBe(4);
    expect(recargado.medidas().find((m) => m.id === 'EMB-0004')?.estado).toBe('NUEVO');
  });

  it('restablecer vuelve a los datos demo y borra lo guardado', () => {
    svc.registrar(borrador({ cedula: '1000000003' }));
    svc.restablecer();
    expect(svc.medidas().length).toBe(3);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(MedidaService).medidas().length).toBe(3);
  });

  const nov = (o = {}) => ({ ...novedadVacia('2026-12-10'), soporte: 'Oficio 77', ...o });

  it('el levantamiento por novedad deja la medida Levantada, activa la siguiente en cola y anota la bitácora', () => {
    const r = svc.registrarNovedad('EMB-0001', nov({ tipo: 'LEVANTAMIENTO' }));
    expect(r.ok).toBe(true);
    expect(svc.medidas().find((m) => m.id === 'EMB-0001')?.estado).toBe('LEVANTADO');
    expect(svc.medidas().find((m) => m.id === 'EMB-0002')?.estado).toBe('NUEVO');
    const b = svc.bitacoraDe('EMB-0001');
    expect(b[0]).toMatchObject({ accion: 'LEVANTAMIENTO', soporte: 'Oficio 77', usuario: 'Profesional de nómina' });
  });

  it('la insolvencia deja «Suspendido por insolvencia» y libera la cola; en alimentos se rechaza', () => {
    expect(svc.registrarNovedad('EMB-0001', nov({ tipo: 'INSOLVENCIA' })).ok).toBe(false);
    expect(svc.medidas().find((m) => m.id === 'EMB-0001')?.estado).toBe('NUEVO');
    const r = svc.registrarNovedad('EMB-0003', nov({ tipo: 'INSOLVENCIA', fechaAplicacion: '2026-12-15' }));
    expect(r.ok && r.medida.estado).toBe('SUSPENDIDO_INSOLVENCIA');
    expect(svc.bitacoraDe('EMB-0003')[0].detalle).toContain('Aplica desde 2026-12-15');
  });

  it('la modificación cambia la cuota sin tocar el saldo ni el estado y deja el antes y el después', () => {
    const antes = svc.medidas().find((m) => m.id === 'EMB-0003')!;
    const r = svc.registrarNovedad('EMB-0003', nov({ tipo: 'MODIFICACION', nuevoValor: 300_000 }));
    expect(r.ok).toBe(true);
    const despues = svc.medidas().find((m) => m.id === 'EMB-0003')!;
    expect(despues.valor).toBe(300_000);
    expect(despues.saldo).toBe(antes.saldo);
    expect(despues.estado).toBe(antes.estado);
    expect(svc.bitacoraDe('EMB-0003')[0].detalle).toContain('→ $ 300.000');
  });

  it('sin soporte no se registra la novedad ni se altera nada', () => {
    const r = svc.registrarNovedad('EMB-0001', nov({ tipo: 'SUSPENSION', soporte: '' }));
    expect(r.ok).toBe(false);
    expect(svc.medidas().find((m) => m.id === 'EMB-0001')?.estado).toBe('NUEVO');
    expect(svc.bitacoraDe('EMB-0001').length).toBe(0);
  });

  it('una medida levantada ya no admite novedades', () => {
    svc.registrarNovedad('EMB-0001', nov({ tipo: 'LEVANTAMIENTO' }));
    expect(svc.registrarNovedad('EMB-0001', nov({ tipo: 'SUSPENSION' })).ok).toBe(false);
  });

  it('registrar una medida anota «Registro» en la bitácora y todo sobrevive a una recarga', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003' }));
    svc.registrarNovedad('EMB-0003', nov({ tipo: 'SUSPENSION', fechaAplicacion: '2026-12-12' }));
    expect(r.ok && svc.bitacoraDe(r.medida.id)[0].accion).toBe('REGISTRO');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const recargado = TestBed.inject(MedidaService);
    expect(recargado.bitacora().length).toBe(2);
    expect(recargado.medidas().find((m) => m.id === 'EMB-0003')?.estado).toBe('SUSPENDIDO');
    recargado.restablecer();
    expect(recargado.bitacora().length).toBe(0);
  });

  it('una medida que llega después del corte de nómina queda En cola aunque no haya otra', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003', fechaRecepcion: '2026-12-22' }));
    expect(r.ok && r.medida.estado).toBe('EN_COLA');
    expect(r.ok && svc.bitacoraDe(r.medida.id)[0].detalle).toContain('después del día 20');
  });

  it('al recibir de nuevo la solicitud el mes siguiente se procesa: pasa a Nuevo y queda en la bitácora', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003', fechaRecepcion: '2026-12-22' }));
    const id = r.ok ? r.medida.id : '';
    const n = svc.registrarNovedad(id, nov({ tipo: 'RECEPCION_NUEVA', fechaRecibido: '2027-01-08' }));
    expect(n.ok && n.medida.estado).toBe('NUEVO');
    expect(n.ok && n.efecto).toContain('Pasa a «Nuevo»');
    const e = svc.bitacoraDe(id)[0];
    expect(e).toMatchObject({ accion: 'RECEPCION_NUEVA', soporte: 'Oficio 77' });
    expect(e.detalle).toContain('recibida nuevamente el 2027-01-08');
  });

  it('si la solicitud vuelve a llegar otra vez después del corte, sigue En cola', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003', fechaRecepcion: '2026-12-22' }));
    const id = r.ok ? r.medida.id : '';
    const n = svc.registrarNovedad(id, nov({ tipo: 'RECEPCION_NUEVA', fechaRecibido: '2027-01-25' }));
    expect(n.ok && n.medida.estado).toBe('EN_COLA');
    expect(svc.bitacoraDe(id)[0].detalle).toContain('fuera del corte');
  });

  it('si el colaborador tiene otra medida descontando, la recepción nueva la deja En cola', () => {
    const n = svc.registrarNovedad('EMB-0002', nov({ tipo: 'RECEPCION_NUEVA', fechaRecibido: '2027-01-08' }));
    expect(n.ok && n.medida.estado).toBe('EN_COLA');
    expect(svc.bitacoraDe('EMB-0002')[0].detalle).toContain('otra medida descontando');
  });

  it('la recepción nueva de una medida que ya descuenta queda anotada pero sin efecto', () => {
    const n = svc.registrarNovedad('EMB-0001', nov({ tipo: 'RECEPCION_NUEVA', fechaRecibido: '2027-01-08' }));
    expect(n.ok && n.medida.estado).toBe('NUEVO');
    expect(svc.bitacoraDe('EMB-0001')[0].detalle).toContain('Sin efecto');
  });

  it('un reenvío al registrar no crea medida nueva pero anota la recepción en la bitácora de la existente', () => {
    const r = svc.registrar(borrador({ cedula: '1000000001', terceroId: 'T-002', numeroPagare: 'demo-2026-00101', fechaRecepcion: '2027-01-08' }));
    expect(!r.ok && r.reenvio).toBe(true);
    expect(!r.ok && r.errores['numeroPagare']).toContain('Se anotó la recepción');
    const todas = svc.bitacora().filter((e) => e.accion === 'RECEPCION_NUEVA');
    expect(todas.length).toBe(1);
  });

  it('notificar guarda el correo como soporte, anota la bitácora y no se repite', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003' }));
    const id = r.ok ? r.medida.id : '';
    expect(svc.correoDe(id)?.para).toBe('colaborador.tres@ejemplo.test');
    const n = svc.notificar(id);
    expect(n.ok && n.medida.notificacion?.correo).toBe('colaborador.tres@ejemplo.test');
    expect(svc.bitacoraDe(id)[0]).toMatchObject({ accion: 'NOTIFICACION' });
    expect(svc.notificar(id)).toMatchObject({ ok: false });
  });

  it('la revisión exige la notificación y todos los puntos; al aprobarla la medida queda lista para liquidar', () => {
    const r = svc.registrar(borrador({ cedula: '1000000003' }));
    const id = r.ok ? r.medida.id : '';
    const m = r.ok ? r.medida : null!;
    expect(svc.aprobarRevision(id, criteriosRevision(m)).ok).toBe(false);
    svc.notificar(id);
    expect(svc.aprobarRevision(id, []).ok).toBe(false);
    const a = svc.aprobarRevision(id, criteriosRevision(m), 'Todo conforme');
    expect(a.ok && a.medida.revision?.observaciones).toBe('Todo conforme');
    expect(svc.bitacoraDe(id)[0].accion).toBe('REVISION');
  });

  it('una medida levantada no se notifica y las novedades no notifican al colaborador', () => {
    svc.registrarNovedad('EMB-0002', { ...novedadVacia('2026-12-10'), tipo: 'SUSPENSION', soporte: 'Oficio' });
    expect(svc.notificar('EMB-0002')).toMatchObject({ ok: false });
    expect(svc.bitacora().some((e) => e.accion === 'NOTIFICACION')).toBe(false);
  });

  it('la carga inicial agrega las medidas válidas, las deja en la bitácora y sobrevive a una recarga', () => {
    const filas = [['ESTADO EMPLEADO', 'CÉDULA', 'NOMBRE COOPERATIVA O JUZGADO', 'LÍMITE DE LA MEDIDA', 'TIPO DE DESCUENTO', 'TIPO', 'DATOS DE LA DEUDA', 'FECHA DE RECEPCIÓN DE DOCUMENTO'],
      ['ACTIVO', '1000000003', 'Juzgado Demo 1 Civil Municipal', '3000000', 'EMBARGO JUDICIAL', '0.5', 'Proceso 2026-00045', '2026-10-05'],
      ['ACTIVO', '9999999999', 'Juzgado Demo 1 Civil Municipal', '3000000', 'EMBARGO JUDICIAL', '0.5', 'Proceso 2026-00046', '2026-10-05']];
    const previa = svc.previsualizarCarga(filas);
    expect(previa.medidas.length).toBe(1);
    expect(previa.errores.length).toBe(1);
    expect(svc.medidas().length).toBe(3); // la validación no guarda nada
    expect(svc.confirmarCarga(previa)).toBe(1);
    expect(svc.confirmarCarga(previa)).toBe(0); // no se carga dos veces
    expect(svc.medidas().length).toBe(4);
    expect(svc.bitacoraDe('EMB-0004')[0].detalle).toContain('carga inicial');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(MedidaService).medidas().length).toBe(4);
  });

  it('guarda los datos del banco, los deja en la bitácora y sobreviven a una recarga', () => {
    svc.guardarDatosBanco('EMB-0001', { radicado: '11001400300120260009900', demandanteTipoId: 'CC', demandanteId: '55', demandanteApellidos: 'Uno', demandanteNombres: 'Dos' });
    expect(svc.medidas().find((m) => m.id === 'EMB-0001')?.datosBanco?.radicado).toBe('11001400300120260009900');
    expect(svc.bitacoraDe('EMB-0001')[0].detalle).toContain('Banco Agrario');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(MedidaService).medidas().find((m) => m.id === 'EMB-0001')?.datosBanco?.demandanteId).toBe('55');
  });
});
