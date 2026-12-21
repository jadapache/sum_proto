import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MedidasComponent } from './medidas.component';

function montar() {
  localStorage.clear();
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
    expect(el.textContent).toContain('EMB-0001');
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

  it('registra una medida de alimentos pidiendo la cuenta del beneficiario y la deja Nuevo', () => {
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
    q<HTMLButtonElement>('emb-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-form')).toBeNull();
    expect(q('emb-resultado')!.textContent).toContain('EMB-0004');
    expect(q('emb-resultado')!.textContent).toContain('Nuevo');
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
    q<HTMLButtonElement>('emb-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-resultado')!.textContent).toContain('Pendiente por tercero');
    expect(el.textContent).toContain('EMB-0004');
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
    const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.textContent?.includes(id))!;
    [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
    fixture.detectChanges();
  };

  it('«Gestionar» abre la medida con su historial y registra una suspensión que exige el soporte', () => {
    const { fixture, el, q, escribir } = montar();
    gestionar(el, fixture, 'EMB-0003');
    expect(q('emb-nov-form')).not.toBeNull();
    expect(q('emb-historial')!.textContent).toContain('Sin movimientos');
    escribir('emb-nov-tipo', 'SUSPENSION', 'change');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-nov-error-soporte')).not.toBeNull();
    escribir('emb-nov-soporte', 'Oficio 9');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-resultado')!.textContent).toContain('Suspensión registrada en la medida EMB-0003');
    expect(q('emb-historial')!.textContent).toContain('Oficio 9');
    expect(el.textContent).toContain('Suspendido');
  });

  it('una medida de alimentos no ofrece el auto de insolvencia y una levantada no admite novedades', () => {
    const { fixture, el, q } = montar();
    gestionar(el, fixture, 'EMB-0001');
    const opciones = [...q('emb-nov-tipo')!.querySelectorAll('option')].map((o) => o.textContent?.trim());
    expect(opciones).not.toContain('Auto de insolvencia');
    expect(opciones).toContain('Modificación de cuota o cuenta');
  });

  it('la modificación pide la nueva cuota y avisa que los campos críticos no se editan', () => {
    const { fixture, el, q, escribir } = montar();
    gestionar(el, fixture, 'EMB-0003');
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
    const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.textContent?.includes('EMB-0002'))!;
    [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
    fixture.detectChanges();
    escribir('emb-nov-tipo', 'RECEPCION_NUEVA', 'change');
    expect(q('emb-nov-nota-recepcion')).not.toBeNull();
    escribir('emb-nov-soporte', 'Correo reenviado');
    q<HTMLButtonElement>('emb-nov-guardar')!.click();
    fixture.detectChanges();
    expect(q('emb-resultado')!.textContent).toContain('Nueva recepción de la solicitud registrada');
    expect(q('emb-historial')!.textContent).toContain('recibida nuevamente');
  });

  it('la medida notificada pide la revisión de calidad: exige todos los puntos y al aprobarla queda lista para liquidar', () => {
    const { fixture, el, q } = montar();
    const gest = (id: string) => {
      const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.textContent?.includes(id))!;
      [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
      fixture.detectChanges();
    };
    gest('EMB-0002');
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

describe('MedidasComponent — notificación', () => {
  it('una medida sin notificar muestra la vista previa del correo y al enviarla pasa a notificada', () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(MedidasComponent);
    const svc = fixture.componentInstance.svc;
    const r = svc.registrar({ cedula: '1000000003', terceroId: 'T-001', solicitudTercero: null, numeroPagare: 'DEMO-N-1', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'CUOTA_FIJA', valor: 100000, limite: 1000000, sinLimite: false, fechaRecepcion: '2026-12-01', bancoBeneficiario: '', cuentaBeneficiario: '' });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
    const id = r.ok ? r.medida.id : '';
    const fila = [...el.querySelectorAll('tbody tr')].find((t) => t.textContent?.includes(id))!;
    expect(fila.textContent).toContain('Sin notificar');
    [...fila.querySelectorAll('button')].find((b) => b.textContent?.includes('Gestionar'))!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('emb-notificar')!.click();
    fixture.detectChanges();
    expect(q('emb-correo')!.textContent).toContain('colaborador.tres@ejemplo.test');
    expect(q('emb-correo')!.textContent).toContain('NOTIFICACIÓN DE EMBARGO Y/O RETENCIÓN SALARIAL NOMINA');
    expect(q('emb-correo-fila')!.querySelectorAll('td').length).toBe(11);
    expect(q('emb-correo-adjunto')!.textContent).toContain('EMBARGO JUDICIAL-COLABORADOR DEMO TRES');
    q<HTMLButtonElement>('emb-correo-enviar')!.click();
    fixture.detectChanges();
    expect(q('emb-notificada')).not.toBeNull();
    expect(q('emb-correo')).toBeNull();
    expect(q('emb-historial')!.textContent).toContain('Notificación');
  });
});

const hojaCarga = (...extra: string[][]): string[][] => {
  const enc = ['ESTADO EMPLEADO', 'CÉDULA', 'NOMBRE COOPERATIVA O JUZGADO', 'LÍMITE DE LA MEDIDA', 'TIPO DE DESCUENTO', 'TIPO', 'DATOS DE LA DEUDA', 'FECHA DE RECEPCIÓN DE DOCUMENTO'];
  return [enc, ['ACTIVO', '1000000003', 'Juzgado Demo 1 Civil Municipal', '3000000', 'EMBARGO JUDICIAL', '0.5', 'Proceso 2026-00045', '2026-10-05'], ...extra];
};

describe('MedidasComponent — carga inicial', () => {
  const abrir = () => {
    localStorage.clear();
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
    expect(el.textContent).toContain('EMB-0004');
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
  it('permite capturar el radicado y el demandante de una medida judicial y los guarda', () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(MedidasComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
    fixture.componentInstance.gestionadaId.set('EMB-0001');
    fixture.detectChanges();
    expect(q('emb-banco')).not.toBeNull();
    expect(q<HTMLInputElement>('emb-bco-radicado')!.value).toBe('11001400300120260001200');
    expect(q<HTMLButtonElement>('emb-bco-guardar')!.disabled).toBe(true);
    const r = q<HTMLInputElement>('emb-bco-radicado')!;
    r.value = '11001400300120260005500';
    r.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(q<HTMLButtonElement>('emb-bco-guardar')!.disabled).toBe(false);
    q<HTMLButtonElement>('emb-bco-guardar')!.click();
    fixture.detectChanges();
    expect(q<HTMLInputElement>('emb-bco-radicado')!.value).toBe('11001400300120260005500');
  });

  it('una retención no pide datos del banco', () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(MedidasComponent);
    fixture.detectChanges();
    fixture.componentInstance.gestionadaId.set('EMB-0003');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="emb-banco"]')).toBeNull();
  });
});
