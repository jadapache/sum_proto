import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MedidaService } from '../../data-access/medida.service';
import { LiquidacionComponent } from './liquidacion.component';

function montar() {
  localStorage.clear();
  const fixture = TestBed.createComponent(LiquidacionComponent);
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
  /** Abre la revisión del colaborador de la fila indicada de la bandeja. */
  const revisar = (i = 0) => {
    const botones = [...q('liq-prenomina')!.querySelectorAll<HTMLElement>('button')].filter((b) => b.textContent?.trim() === 'Revisar');
    botones[i].click();
    fixture.detectChanges();
  };
  return { fixture, el, q, revisar };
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

  it('cerrar a un colaborador pide confirmación, lo cierra y no cierra al otro', () => {
    const { fixture, q, revisar } = montar();
    revisar(0);
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cerrar')!.click();
    fixture.detectChanges();
    expect(q('liq-confirmacion')!.textContent).toContain('no se puede liquidar otra vez este colaborador');
    q<HTMLButtonElement>('liq-confirmar')!.click();
    fixture.detectChanges();
    expect(q('liq-resultado')!.textContent).toContain('cerrado');
    expect(q('liq-rev')).toBeNull();
    expect(q('liq-resumen')!.textContent).toContain('1 de 2 colaboradores cerrados');
    expect(q('liq-prenomina')!.textContent).toContain('Cerrado');
    revisar(1);
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(true); // el otro sigue sin aprobar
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
    const { fixture, q, revisar } = montar();
    revisar(0);
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cerrar')!.click();
    fixture.detectChanges();
    q<HTMLButtonElement>('liq-cancelar')!.click();
    fixture.detectChanges();
    expect(q('liq-confirmacion')).toBeNull();
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(false);
  });

  it('no se puede cerrar sin aprobar al colaborador; al aprobarlo se habilita su cierre', () => {
    const { fixture, q, revisar } = montar();
    expect(q('liq-estado-aprobacion')!.textContent).toContain('Sin aprobar');
    revisar(0);
    expect(q<HTMLButtonElement>('liq-cerrar')!.disabled).toBe(true);
    q<HTMLButtonElement>('liq-aprobar')!.click();
    fixture.detectChanges();
    expect(q('liq-resultado')!.textContent).toContain('aprobada');
    expect(q('liq-estado-aprobacion')!.textContent).toContain('1 de 2 aprobados');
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

  it('el archivo del banco pasa el semáforo con los datos demo y solo se descarga cuando todos los colaboradores están cerrados', () => {
    const { fixture, q } = montar();
    expect(q('liq-semaforo-ok')!.textContent).toContain('Validación correcta');
    expect(q('liq-banco')!.textContent).toContain('1 registros');
    expect(q<HTMLButtonElement>('liq-descargar-plano')!.disabled).toBe(true);
    const liq = fixture.debugElement.injector.get(LiquidacionService);
    const [primero, ...resto] = liq.cedulas();
    liq.aprobar(primero);
    liq.cerrar(primero);
    fixture.detectChanges();
    expect(q<HTMLButtonElement>('liq-descargar-plano')!.disabled).toBe(true); // falta un colaborador
    for (const c of resto) { liq.aprobar(c); liq.cerrar(c); }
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
