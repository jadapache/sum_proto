import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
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
});
