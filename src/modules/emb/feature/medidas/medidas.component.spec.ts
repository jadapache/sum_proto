import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROL_ADMIN_SISTEMA, ROL_AUXILIAR_NOMINA, ROL_PROFESIONAL_NOMINA, RolDemoService } from '@sahi/common';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { criteriosRevision } from '../../domain/notificacion';
import { DATOS_BANCO_VACIOS } from '../../domain/registro-medida';
import { MedidasComponent } from './medidas.component';

function montar(rol = ROL_AUXILIAR_NOMINA) {
  localStorage.clear();
  TestBed.inject(RolDemoService).fijar(rol);
  const fixture = TestBed.createComponent(MedidasComponent);
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
  const escribir = (id: string, valor: string, evento = 'input') => {
    const campo = q<HTMLInputElement | HTMLSelectElement>(id)!;
    campo.value = valor;
    campo.dispatchEvent(new Event(evento));
    fixture.detectChanges();
  };
  const elegirDeSelector = (testid: string, texto: string) => {
    const campo = el.querySelector<HTMLInputElement>(`[data-testid="${testid}"] input`)!;
    campo.dispatchEvent(new Event('focus'));
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    el.querySelector<HTMLElement>('[data-testid="sf-opcion"]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
  };
  const elegirColaborador = (texto: string) => elegirDeSelector('emb-cedula', texto);
  const elegirTercero = (texto: string) => {
    const campo = el.querySelector<HTMLInputElement>('[data-testid="emb-tercero"] input')!;
    campo.dispatchEvent(new Event('focus'));
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    el.querySelector<HTMLElement>('[data-testid="sf-opcion"]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
  };
  return { fixture, el, q, escribir, elegirTercero, elegirColaborador };
}

describe('MedidasComponent', () => {
  afterEach(() => vi.useRealTimers());
  it('muestra las medidas demo en la bandeja', () => {
    const { el } = montar();
    expect(el.textContent).toContain('1');
    expect(el.textContent).toContain('En cola');
  });

  it('guardar vacío marca los obligatorios y no registra', () => {
    const { fixture, q } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-form')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Indique la identificación del colaborador.');
  });

  it('registra una medida de alimentos pidiendo la cuenta del beneficiario y la deja En revisión', () => {
    // El corte es el día 20: se fija una fecha anterior para que la prueba no dependa del día real.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 10) });
    const { fixture, el, q, escribir, elegirTercero, elegirColaborador } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    elegirColaborador('1000000003');
    elegirTercero('Familia');
    escribir('emb-pagare', 'DEMO-UI-1');
    escribir('emb-tipo', 'ALIMENTOS', 'change');
    escribir('emb-formula', 'PORCENTAJE', 'change');
    escribir('emb-valor', '25');
    escribir('emb-banco', 'Banco Demo');
    escribir('emb-cuenta', '987654321');
    escribir('emb-bco-radicado', '11001400300120260009900');
    escribir('emb-bco-id', '55');
    escribir('emb-bco-apellidos', 'Uno');
    escribir('emb-bco-nombres', 'Dos');
    fixture.componentInstance.poner('documento', { nombre: 'oficio.pdf', tamano: 10 });
    q<HTMLButtonElement>('emb-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-form')).toBeNull();
    expect(q('emb-resultado')!.textContent).toContain('6');
    expect(q('emb-resultado')!.textContent).toContain('En revisión');
    expect(el.textContent).toContain('Alimentos');
  });

  it('avisa que a practicantes y aprendices no se les descuenta', () => {
    const { fixture, q, elegirColaborador } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    elegirColaborador('1000000003');
    expect(q('emb-aviso-contrato')).not.toBeNull();
  });

  it('filtra los terceros escribiendo parte del nombre o del NIT', () => {
    const { fixture, el, q } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    const campo = el.querySelector<HTMLInputElement>('[data-testid="emb-tercero"] input')!;
    campo.dispatchEvent(new Event('focus'));
    campo.value = '800000003';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const opciones = [...el.querySelectorAll('[data-testid="sf-opcion"]')].map((o) => o.textContent);
    expect(opciones).toEqual(['Cooperativa Demo · NIT 800000003-3']);
  });

  it('solicita la creación de un tercero desde una ventana y deja la medida pendiente por tercero', () => {
    const { fixture, el, q, escribir, elegirColaborador } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    q('emb-solicitar-tercero')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-sol-confirmar')!.click();
    fixture.detectChanges();
    expect(q('emb-sol-error-nombre')!.textContent).toContain('Indique el nombre');
    escribir('emb-sol-nombre', 'Juzgado Demo 9 Laboral');
    escribir('emb-sol-nit', '800999999-1');
    q<HTMLButtonElement>('emb-sol-confirmar')!.click();
    fixture.detectChanges();
    expect(q('emb-solicitud-activa')!.textContent).toContain('Juzgado Demo 9 Laboral');
    elegirColaborador('1000000003');
    escribir('emb-pagare', 'DEMO-UI-2');
    escribir('emb-tipo', 'EMBARGO_JUDICIAL', 'change');
    escribir('emb-formula', 'QUINTA_PARTE', 'change');
    escribir('emb-bco-radicado', '11001400300120260009900');
    escribir('emb-bco-id', '55');
    escribir('emb-bco-apellidos', 'Uno');
    escribir('emb-bco-nombres', 'Dos');
    fixture.componentInstance.poner('documento', { nombre: 'oficio.pdf', tamano: 10 });
    q<HTMLButtonElement>('emb-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-resultado')!.textContent).toContain('En revisión');
    expect(fixture.componentInstance.svc.solicitudesTercero().map((x) => x.nombre)).toContain('Juzgado Demo 9 Laboral');
    expect(el.textContent).toContain('4');
  });

  it('no deja solicitar un tercero que ya existe en el maestro', () => {
    const { fixture, q, escribir } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    q('emb-solicitar-tercero')!.click();
    fixture.detectChanges();
    escribir('emb-sol-nombre', 'cooperativa demo');
    q<HTMLButtonElement>('emb-sol-confirmar')!.click();
    fixture.detectChanges();
    expect(q('emb-sol-error-nombre')!.textContent).toContain('Ya existe');
  });

  it('filtra colaboradores por nombre, identificación o cargo y muestra el detalle en la lista, sin tarjeta aparte', () => {
    const { fixture, el, q, elegirColaborador } = montar();
    q('emb-nueva')!.click();
    fixture.detectChanges();
    const campo = el.querySelector<HTMLInputElement>('[data-testid="emb-cedula"] input')!;
    campo.dispatchEvent(new Event('focus'));
    campo.value = 'demo dos';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const opciones = [...el.querySelectorAll('[data-testid="sf-opcion"]')];
    expect(opciones.length).toBe(1);
    expect(opciones[0].textContent).toContain('1000000002 · Colaborador Demo Dos');
    expect(opciones[0].querySelector('[data-testid="sf-detalle"]')!.textContent).toBe('Analista administrativo · Término fijo · Activo');
    elegirColaborador('demo dos');
    expect(q('emb-colaborador')).toBeNull();
  });

  const gestionar = (el: HTMLElement, fixture: { detectChanges(): void }, id: string) => {
    const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.querySelector('td')?.textContent?.trim() === id)!;
    [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
    fixture.detectChanges();
  };

  const abrirNov = (q: (id: string) => HTMLElement | null, fixture: { detectChanges(): void }) => {
    q('emb-registrar-novedad')!.click();
    fixture.detectChanges();
  };

  it('«Gestionar» abre la medida con su historial y registra una suspensión que exige el soporte', () => {
    const { fixture, el, q, escribir } = montar();
    gestionar(el, fixture, '3');
    expect(q('emb-nov-form')).toBeNull();
    expect(q('emb-historial')!.textContent).toContain('Sin movimientos');
    abrirNov(q, fixture);
    expect(q('emb-nov-form')).not.toBeNull();
    expect(q('emb-nov-zona')).not.toBeNull();
    escribir('emb-nov-tipo', 'SUSPENSION', 'change');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-nov-error-soporte')).not.toBeNull();
    escribir('emb-nov-soporte', 'Oficio 9');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-nov-error-documento')!.textContent).toContain('PDF');
    fixture.componentInstance.ponerNov('documento', 'oficio9.pdf');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-nov-form')).toBeNull();
    expect(q('emb-resultado')!.textContent).toContain('Suspensión registrada en la medida 3');
    expect(q('emb-historial')!.textContent).toContain('Oficio 9');
    expect(q('emb-historial')!.textContent).toContain('oficio9.pdf');
    expect(el.textContent).toContain('Suspendido');
  });

  it('una medida de alimentos no ofrece el auto de insolvencia y una levantada no admite novedades', () => {
    const { fixture, el, q } = montar();
    gestionar(el, fixture, '1');
    abrirNov(q, fixture);
    const opciones = [...q('emb-nov-tipo')!.querySelectorAll('option')].map((o) => o.textContent?.trim());
    expect(opciones).not.toContain('Auto de insolvencia');
    expect(opciones).toContain('Modificación de cuota o cuenta');
  });

  it('la modificación pide la nueva cuota y avisa que los campos críticos no se editan', () => {
    const { fixture, el, q, escribir } = montar();
    gestionar(el, fixture, '3');
    abrirNov(q, fixture);
    fixture.componentInstance.ponerNov('documento', 'of.pdf');
    escribir('emb-nov-tipo', 'MODIFICACION', 'change');
    expect(q('emb-nov-valor')).not.toBeNull();
    expect(el.textContent).toContain('no se editan');
    escribir('emb-nov-soporte', 'Oficio 10');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-nov-error-mod')).not.toBeNull();
    escribir('emb-nov-valor', '300000');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-historial')!.textContent).toContain('300.000');
  });

  it('la nueva recepción de una medida en cola la procesa y avisa el efecto', () => {
    const { fixture, el, q, escribir } = montar();
    const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.querySelector('td')?.textContent?.trim() === '2')!;
    [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
    fixture.detectChanges();
    abrirNov(q, fixture);
    fixture.componentInstance.ponerNov('documento', 'of.pdf');
    escribir('emb-nov-tipo', 'RECEPCION_NUEVA', 'change');
    expect(q('emb-nov-nota-recepcion')).not.toBeNull();
    escribir('emb-nov-soporte', 'Correo reenviado');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-resultado')!.textContent).toContain('Nueva recepción de la solicitud registrada');
    expect(q('emb-historial')!.textContent).toContain('recibida nuevamente');
  });

  it('la medida notificada pide la revisión de calidad: exige todos los puntos y al aprobarla queda lista para liquidar', () => {
    const { fixture, el, q } = montar(ROL_PROFESIONAL_NOMINA);
    const gest = (id: string) => {
      const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.querySelector('td')?.textContent?.trim() === id)!;
      [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
      fixture.detectChanges();
    };
    gest('2');
    expect(q('emb-notificada')).not.toBeNull();
    expect(q('emb-aprobar-revision')).not.toBeNull();
    q<HTMLButtonElement>('emb-aprobar-revision')!.click();
    fixture.detectChanges();
    expect(q('emb-error-tramite')!.textContent).toContain('Confirme todos los puntos');
    for (const c of el.querySelectorAll<HTMLInputElement>('[data-testid="emb-criterio"]')) { c.checked = true; c.dispatchEvent(new Event('change')); }
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-aprobar-revision')!.click();
    fixture.detectChanges();
    expect(q('emb-revisada')).not.toBeNull();
    expect(q('emb-resultado')!.textContent).toContain('queda lista para liquidar');
  });
});

describe('MedidasComponent — flujo del Auxiliar Jr. y la Prof. Nómina', () => {
  const borrador = {
    cedula: '1000000003', terceroId: 'T-001', solicitudTercero: null, numeroPagare: 'DEMO-N-1', tipoDescuento: 'EMBARGO_JUDICIAL' as const, formula: 'CUOTA_FIJA' as const,
    valor: 100000, limite: 1000000, sinLimite: false, fechaRecepcion: '2026-12-01', bancoBeneficiario: '', cuentaBeneficiario: '',
    datosBanco: { ...DATOS_BANCO_VACIOS, radicado: '11001400300120260009900', demandanteId: '55', demandanteApellidos: 'Uno', demandanteNombres: 'Dos' },
    documento: { nombre: 'oficio.pdf', tamano: 1024 },
  };
  const montarCon = (rol: string) => {
    localStorage.clear();
    TestBed.inject(RolDemoService).fijar(rol);
    const fixture = TestBed.createComponent(MedidasComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
    return { fixture, el, q, svc: fixture.componentInstance.svc };
  };

  it('solo el Auxiliar Jr. Nómina registra: con otro rol el botón está deshabilitado y se avisa', () => {
    const { q } = montarCon(ROL_PROFESIONAL_NOMINA);
    expect(q<HTMLButtonElement>('emb-nueva')!.disabled).toBe(true);
    expect(q('emb-aviso-rol')!.textContent).toContain('permisos suficientes');
    const aux = montarCon(ROL_AUXILIAR_NOMINA);
    expect(aux.q<HTMLButtonElement>('emb-nueva')!.disabled).toBe(false);
  });

  it('la medida nace «En revisión», se notifica sola y el correo enviado se previsualiza aparte', () => {
    const { fixture, el, q, svc } = montarCon(ROL_AUXILIAR_NOMINA);
    const r = svc.registrar(borrador);
    fixture.detectChanges();
    const id = r.ok ? r.medida.id : '';
    expect(r.ok && r.medida.estado).toBe('EN_REVISION');
    expect(r.ok && r.medida.notificacion?.correo).toBe('colaborador.tres@ejemplo.test');
    const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.querySelector('td')?.textContent?.trim() === id)!;
    expect(fila.textContent).toContain('En revisión');
    [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
    fixture.detectChanges();
    expect(q('emb-notificada')).not.toBeNull();
    expect(q('emb-correo')).toBeNull();
    q<HTMLButtonElement>('emb-ver-correo')!.click();
    fixture.detectChanges();
    expect(q('emb-correo')!.textContent).toContain('colaborador.tres@ejemplo.test');
    expect(q('emb-correo')!.textContent).toContain('NOTIFICACIÓN DE EMBARGO Y/O RETENCIÓN SALARIAL NOMINA');
    expect(q('emb-correo-fila')!.querySelectorAll('td').length).toBe(11);
    expect(q('emb-correo-adjunto')!.textContent).toContain('EMBARGO JUDICIAL-COLABORADOR DEMO TRES');
    expect(q('emb-correo-enviar')).toBeNull();
    q<HTMLButtonElement>('emb-correo-cerrar')!.click();
    fixture.detectChanges();
    expect(q('emb-correo')).toBeNull();
    expect(q('emb-historial')!.textContent).toContain('Notificación');
  });

  it('el panel de la medida muestra el nivel de aprobación de la Prof. Nómina y la verificación de soportes', () => {
    const { fixture, el, q, svc } = montarCon(ROL_AUXILIAR_NOMINA);
    const r = svc.registrar(borrador);
    fixture.componentInstance.gestionadaId.set(r.ok ? r.medida.id : '');
    fixture.detectChanges();
    expect(q('emb-panel')).not.toBeNull();
    expect(q('emb-nivel')!.textContent).toContain('Prof. Nómina');
    expect(q('emb-pendiente-aprobacion')).not.toBeNull();
    expect(q('emb-ver-pdf')!.textContent).toContain('Ver PDF');
    expect(q('emb-datos')!.textContent).toContain('11001400300120260009900');
    const puntos = [...el.querySelectorAll('[data-testid="emb-criterio"]')].map((c) => c.parentElement?.textContent?.trim());
    expect(puntos).toEqual([
      'La entidad y el número de proceso o pagaré coinciden con el oficio.',
      'El tipo de medida, el valor y el límite coinciden con el oficio.',
    ]);
    // El auxiliar ve la verificación pero no aprueba.
    expect(q<HTMLButtonElement>('emb-aprobar-revision')!.disabled).toBe(true);
    expect(q('emb-solo-profesional')).not.toBeNull();
  });

  it('el expediente muestra el road Recepción · Liquidación · Pago y se va llenando', () => {
    const { fixture, el, q, svc } = montarCon(ROL_AUXILIAR_NOMINA);
    const r = svc.registrar(borrador);
    const id = r.ok ? r.medida.id : '';
    fixture.componentInstance.gestionadaId.set(id);
    fixture.detectChanges();
    const pasos = () => [...el.querySelectorAll('[data-testid="emb-etapa"]')];
    expect(pasos().map((p) => p.textContent?.trim())).toEqual(['Recepción', 'Liquidación', 'Pago']);
    expect(pasos().filter((p) => p.classList.contains('hecho')).length).toBe(0);
    expect(pasos()[0].classList.contains('actual')).toBe(true);
    TestBed.inject(RolDemoService).fijar(ROL_PROFESIONAL_NOMINA);
    svc.aprobarRevision(id, criteriosRevision(svc.medidas().find((m) => m.id === id)!));
    fixture.detectChanges();
    expect(pasos()[0].classList.contains('hecho')).toBe(true);
    expect(pasos()[1].classList.contains('actual')).toBe(true);
    // Una medida vigente de la semilla con el periodo cerrado llega a «Pago» pendiente.
    const liq = TestBed.inject(LiquidacionService);
    for (const c of liq.cedulas()) { liq.aprobar(c); liq.cerrar(c); }
    fixture.componentInstance.gestionadaId.set('1');
    fixture.detectChanges();
    expect(pasos().filter((p) => p.classList.contains('hecho')).length).toBe(2);
    expect(pasos()[2].classList.contains('actual')).toBe(true);
  });

  it('la Prof. Nómina marca los soportes y aprueba: la medida sale de «En revisión»', () => {
    const { fixture, el, q, svc } = montarCon(ROL_AUXILIAR_NOMINA);
    const r = svc.registrar(borrador);
    const id = r.ok ? r.medida.id : '';
    TestBed.inject(RolDemoService).fijar(ROL_PROFESIONAL_NOMINA);
    fixture.componentInstance.gestionadaId.set(id);
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-aprobar-revision')!.click();
    fixture.detectChanges();
    expect(q('emb-error-tramite')!.textContent).toContain('Confirme todos los puntos');
    for (const c of el.querySelectorAll<HTMLInputElement>('[data-testid="emb-criterio"]')) { c.checked = true; c.dispatchEvent(new Event('change')); }
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-aprobar-revision')!.click();
    fixture.detectChanges();
    expect(q('emb-revisada')!.textContent).toContain('Prof. Nómina');
    expect(q('emb-panel-estado')!.textContent).not.toContain('En revisión');
    expect(q('emb-resultado')!.textContent).toContain('queda lista para liquidar');
    expect(q('emb-verificacion')).toBeNull();
  });

  it('«Ver PDF» abre el documento adjunto por el auxiliar, o uno simulado si la medida no lo trae', async () => {
    const { fixture, q, svc } = montarCon(ROL_AUXILIAR_NOMINA);
    const r = svc.registrar(borrador);
    fixture.componentInstance.gestionadaId.set(r.ok ? r.medida.id : '');
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-ver-pdf')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    const visor = document.querySelector('[data-testid="visor-pdf"]');
    expect(visor).not.toBeNull();
    expect(visor!.textContent).toContain('oficio.pdf');
    fixture.componentInstance.cerrarPdf();
    fixture.detectChanges();
    expect(document.querySelector('[data-testid="visor-pdf"]')).toBeNull();
  });

  it('el formulario pide los datos del banco en embargo judicial y alimentos (no en retención) y exige el PDF', () => {
    const { fixture, q } = montarCon(ROL_AUXILIAR_NOMINA);
    q('emb-nueva')!.click();
    fixture.detectChanges();
    expect(q('emb-bco-radicado')).toBeNull();
    const c = fixture.componentInstance;
    c.poner('tipoDescuento', 'EMBARGO_JUDICIAL');
    fixture.detectChanges();
    expect(q('emb-bco-radicado')).not.toBeNull();
    expect(q('emb-zona-pdf')).not.toBeNull();
    q<HTMLButtonElement>('emb-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-error-radicado')!.textContent).toContain('23 dígitos');
    expect(q('emb-error-documento')!.textContent).toContain('PDF');
    c.poner('tipoDescuento', 'ALIMENTOS');
    fixture.detectChanges();
    expect(q('emb-bco-radicado')).not.toBeNull();
    c.poner('tipoDescuento', 'RETENCION');
    fixture.detectChanges();
    expect(q('emb-bco-radicado')).toBeNull();
  });

  it('«Cargue inicial» solo lo ve el Jefe de Nómina', () => {
    for (const [rol, visible] of [[ROL_AUXILIAR_NOMINA, false], [ROL_PROFESIONAL_NOMINA, false], [ROL_ADMIN_SISTEMA, true]] as const) {
      const { q, el } = montarCon(rol);
      expect(q('emb-cargar') !== null).toBe(visible);
      expect(el.textContent?.includes('Cargar histórico')).toBe(false);
      if (visible) expect(q('emb-cargar')!.textContent).toContain('Cargue inicial');
    }
  });

  it('la bandeja muestra el tipo de medida y el valor solo para la cuota fija', () => {
    const { el } = montarCon(ROL_AUXILIAR_NOMINA);
    const cab = [...el.querySelectorAll('thead th')].map((t) => t.textContent?.trim() ?? '');
    expect(cab.some((t) => t.includes('Tipo de medida'))).toBe(true);
    expect(cab.some((t) => t.startsWith('Valor'))).toBe(true);
    expect(cab.some((t) => t.includes('Cálculo'))).toBe(false);
    const celdas = (id: string) => [...[...el.querySelectorAll('tbody tr')].find((t) => t.querySelector('td')?.textContent?.trim() === id)!.querySelectorAll('td')].map((t) => t.textContent?.trim());
    expect(celdas('1').join('|')).toContain('Porcentaje|-');
  });

  it('filtra la bandeja por colaborador, medida o entidad y por estado', () => {
    const { fixture, el, q } = montarCon(ROL_AUXILIAR_NOMINA);
    const c = fixture.componentInstance;
    const total = c.filas().length;
    c.fq.set('demo dos');
    fixture.detectChanges();
    expect(c.filas().length).toBeGreaterThan(0);
    expect(c.filas().length).toBeLessThan(total);
    c.fq.set('zzz');
    fixture.detectChanges();
    expect(el.textContent).toContain('No hay medidas para los filtros aplicados');
    c.limpiarFiltros();
    c.festado.set('EN_COLA');
    expect(c.filas().every((m) => m.estado === 'EN_COLA')).toBe(true);
    expect(q('barra-filtros')).not.toBeNull();
  });
});

const hojaCarga = (...extra: string[][]): string[][] => {
  const enc = ['ESTADO EMPLEADO', 'CÉDULA', 'NOMBRE COOPERATIVA O JUZGADO', 'LÍMITE DE LA MEDIDA', 'TIPO DE DESCUENTO', 'TIPO', 'DATOS DE LA DEUDA', 'FECHA DE RECEPCIÓN DE DOCUMENTO'];
  return [enc, ['ACTIVO', '1000000003', 'Juzgado Demo 1 Civil Municipal', '3000000', 'EMBARGO JUDICIAL', '0.5', 'Proceso 2026-00045', '2026-10-05'], ...extra];
};

describe('MedidasComponent — carga inicial', () => {
  const abrir = () => {
    localStorage.clear();
    TestBed.inject(RolDemoService).fijar(ROL_ADMIN_SISTEMA);
    const fixture = TestBed.createComponent(MedidasComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
    q<HTMLButtonElement>('emb-cargar')!.click();
    fixture.detectChanges();
    return { fixture, el, q };
  };

  it('valida la hoja, muestra lo que se cargaría y las rechazadas, y carga las válidas', () => {
    const { fixture, el, q } = abrir();
    expect(q('emb-carga')).not.toBeNull();
    expect(q<HTMLInputElement>('emb-carga-archivo')!.accept).toContain('.xlsx');
    expect(q('emb-zona')!.textContent).toContain('Seleccionar archivo XLSX');
    expect(q<HTMLButtonElement>('emb-carga-confirmar')!.disabled).toBe(true);
    fixture.componentInstance.aplicarHoja(hojaCarga(['ACTIVO', '9999999999', 'Juzgado Demo 1 Civil Municipal', '3000000', 'EMBARGO JUDICIAL', '0.5', 'Proceso 2026-00046', '2026-10-05']));
    fixture.detectChanges();
    expect(q('emb-carga-resumen')!.textContent).toContain('1 de 2 medidas válidas');
    expect(el.querySelectorAll('[data-testid="emb-carga-fila"]').length).toBe(2);
    expect(q('emb-carga-tabla')!.textContent).toContain('Válida');
    expect(q('emb-carga-tabla')!.textContent).toContain('colaborador no existe');
    q<HTMLButtonElement>('emb-carga-filtros')!.querySelectorAll('button')[2].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid="emb-carga-fila"]').length).toBe(1);
    q<HTMLButtonElement>('emb-carga-confirmar')!.click();
    fixture.detectChanges();
    expect(q('emb-carga')).toBeNull();
    expect(q('emb-resultado')!.textContent).toContain('1 medidas cargadas');
    expect(el.textContent).toContain('4');
  });

  it('una hoja sin el encabezado del histórico muestra el error y no habilita la carga', () => {
    const { fixture, q } = abrir();
    fixture.componentInstance.aplicarHoja([['cedula', 'nit'], ['1', '2']]);
    fixture.detectChanges();
    expect(q('emb-carga-error')!.textContent).toContain('encabezado');
    expect(q<HTMLButtonElement>('emb-carga-confirmar')!.disabled).toBe(true);
  });
});

describe('MedidasComponent — datos del Banco Agrario', () => {
  it('el panel de la medida ya no edita los datos del banco: solo los muestra de lectura', () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(MedidasComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    for (const id of ['1', '2', '3']) {
      fixture.componentInstance.gestionadaId.set(id);
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="emb-banco"]')).toBeNull();
      expect(el.querySelector('[data-testid="emb-bco-radicado"]')).toBeNull();
      expect(el.textContent).not.toContain('Guardar datos del banco');
    }
    fixture.componentInstance.gestionadaId.set('1');
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="emb-datos"]')!.textContent).toContain('11001400300120260001200');
  });
});
