import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MedidaService } from '../../data-access/medida.service';
import { LiquidacionComponent } from './liquidacion.component';

function montar() {
  localStorage.clear();
  const fixture = TestBed.createComponent(LiquidacionComponent);
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
  return { fixture, el, q };
}

describe('LiquidacionComponent', () => {
  it('muestra el periodo, el SMMLV del año y el total a descontar', () => {
    const { q } = montar();
    expect(q('liq-resumen')!.textContent).toContain('2026-12');
    expect(q('liq-resumen')!.textContent).toContain('1.750.905');
    expect(q('liq-total')!.textContent).toContain('1.109.095');
    expect(q('liq-pendiente')!.textContent).toContain('100.905');
  });

  it('lista las medidas activas con su observación y deja fuera las que esperan en cola', () => {
    const { el } = montar();
    expect(el.textContent).toContain('EMB-0001');
    expect(el.textContent).toContain('EMB-0003');
    expect(el.textContent).not.toContain('EMB-0002 ·');
    expect(el.textContent).toContain('Limitado por tope');
  });

  it('cerrar pide confirmación y, al confirmar, deja el periodo cerrado y bloquea otro cierre', () => {
    const { fixture, q } = montar();
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cerrar')!.click();
    fixture.detectChanges();
    expect(q('liq-confirmacion')!.textContent).toContain('no se puede liquidar otra vez');
    q<HTMLButtonElement>('liq-confirmar')!.click();
    fixture.detectChanges();
    expect(q('liq-resultado')!.textContent).toContain('cerrada');
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(true);
    expect(q('liq-resumen')!.textContent).toContain('Cerrada');
  });

  it('«Ver cálculo» abre el paso a paso de la medida con la regla, el tope y el resultado', () => {
    const { fixture, el, q } = montar();
    const abrir = [...el.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent?.includes('Ver cálculo'))!;
    abrir.click();
    fixture.detectChanges();
    const d = q('liq-detalle')!.textContent!;
    expect(d).toContain('Base embargable');
    expect(d).toContain('1.750.905');
    expect(d).toContain('Neto mínimo protegido');
    expect(q('liq-regla')!.textContent).toContain('Porcentaje: 30 %');
    expect(q('liq-detalle-descuento')!.textContent).toContain('960.000');
    q<HTMLButtonElement>('liq-detalle-cerrar')!.click();
    fixture.detectChanges();
    expect(q('liq-detalle')).toBeNull();
  });

  it('en la medida limitada por el tope, el detalle explica el motivo', () => {
    const { fixture, el, q } = montar();
    const enlace = [...el.querySelectorAll<HTMLElement>('[data-testid="gr-abrir"]')].find((b) => b.textContent?.includes('EMB-0003'))!;
    enlace.click();
    fixture.detectChanges();
    const d = q('liq-detalle')!.textContent!;
    expect(d).toContain('1 SMMLV, o el 50 % del devengado si es mayor');
    expect(d).toContain('149.095');
    expect(d).toContain('El tope de protección limita');
  });

  it('cancelar la confirmación no cierra nada', () => {
    const { fixture, q } = montar();
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cerrar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cancelar')!.click();
    fixture.detectChanges();
    expect(q('liq-confirmacion')).toBeNull();
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(false);
  });

  it('no se puede cerrar sin aprobar la prenómina; al aprobar se habilita el cierre', () => {
    const { fixture, q } = montar();
    expect(q('liq-estado-aprobacion')!.textContent).toContain('Pendiente');
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(true);
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    expect(q('liq-resultado')!.textContent).toContain('Prenómina aprobada');
    expect(q('liq-estado-aprobacion')!.textContent).toContain('Aprobada por');
    expect(q<HTMLButtonElement>('liq-aprobar')!.disabled).toBe(true);
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(false);
  });

  it('la bandeja por colaborador muestra el descuento y las observaciones', () => {
    const { q } = montar();
    const t = q('liq-prenomina')!.textContent!;
    expect(t).toContain('Revisión por colaborador');
    expect(t).toContain('Revisar');
    expect(t).toContain('tope de protección');
  });

  it('el archivo del banco pasa el semáforo con los datos demo y solo se descarga al cerrar', () => {
    const { fixture, q } = montar();
    expect(q('liq-semaforo-ok')!.textContent).toContain('Validación correcta');
    expect(q('liq-banco')!.textContent).toContain('1 registros');
    expect(q<HTMLButtonElement>('liq-descargar-plano')!.disabled).toBe(true);
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cerrar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-confirmar')!.click();
    fixture.detectChanges();
    expect(q<HTMLButtonElement>('liq-descargar-plano')!.disabled).toBe(false);
  });

  it('si falta un dato del banco, el semáforo lo señala y no deja descargar', () => {
    localStorage.clear();
    const { fixture, q } = montar();
    const svc = fixture.debugElement.injector.get(MedidaService);
    svc.guardarDatosBanco('EMB-0001', { radicado: '123', demandanteTipoId: 'CC', demandanteId: '1', demandanteApellidos: 'A', demandanteNombres: 'B' });
    fixture.detectChanges();
    expect(q('liq-semaforo')!.textContent).toContain('no se puede generar');
    expect(q('liq-semaforo-lista')!.textContent).toContain('Radicado');
  });
});
