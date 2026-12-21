import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MEDIDAS_DEMO } from '../../data-access/data/embargos.seed';
import { ReportesComponent } from './reportes.component';

function montar(medidasGuardadas?: unknown, cerrado = false) {
  localStorage.clear();
  if (medidasGuardadas) localStorage.setItem('emb.medidas.v1', JSON.stringify(medidasGuardadas));
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({});
  if (cerrado) { const liq = TestBed.inject(LiquidacionService); for (const c of liq.cedulas()) { liq.aprobar(c); liq.cerrar(c); } }
  const fixture = TestBed.createComponent(ReportesComponent);
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  const q = <T extends HTMLElement>(id: string) => el.querySelector<T>(`[data-testid="${id}"]`);
  return { fixture, el, q };
}

describe('ReportesComponent', () => {
  it('con la liquidación abierta avisa y no deja enviar ni adjuntar', () => {
    const { fixture, el, q } = montar();
    expect(q('rep-abierto')).not.toBeNull();
    expect(el.textContent).toContain('Cooperativa Demo');
    fixture.componentInstance.sel.set({ tipo: 'relacion', id: 'T-003' });
    fixture.detectChanges();
    expect(q('rep-relacion')!.textContent).toContain('DEMO-2026-00333');
    expect(q<HTMLButtonElement>('rep-enviar')!.disabled).toBe(true);
    expect(q<HTMLButtonElement>('rep-adjuntar')!.disabled).toBe(true);
  });

  it('cerrada la liquidación, envía la relación y adjunta el comprobante', () => {
    const { fixture, q } = montar(undefined, true);
    expect(q('rep-abierto')).toBeNull();
    fixture.componentInstance.sel.set({ tipo: 'relacion', id: 'T-003' });
    fixture.detectChanges();
    q<HTMLButtonElement>('rep-enviar')!.click();
    fixture.detectChanges();
    expect(q('rep-resultado')!.textContent).toContain('Relación enviada');
    expect(q('rep-enviada')!.textContent).toContain('cartera@cooperativa.ejemplo.test');
    expect(q<HTMLButtonElement>('rep-enviar')!.disabled).toBe(true);
    const campo = q<HTMLInputElement>('rep-referencia')!;
    campo.value = 'TR-5501';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    q<HTMLButtonElement>('rep-adjuntar')!.click();
    fixture.detectChanges();
    expect(q('rep-comprobante-ok')!.textContent).toContain('TR-5501');
  });

  it('los depósitos judiciales y de alimentos reciben su comprobante por medida', () => {
    const { fixture, el, q } = montar(undefined, true);
    expect(el.textContent).toContain('Depósitos judiciales y cuotas alimentarias');
    fixture.componentInstance.sel.set({ tipo: 'deposito', id: 'EMB-0001' });
    fixture.detectChanges();
    const campo = q<HTMLInputElement>('rep-referencia')!;
    campo.value = 'TJ-77';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    q<HTMLButtonElement>('rep-adjuntar')!.click();
    fixture.detectChanges();
    expect(q('rep-comprobante-ok')!.textContent).toContain('TJ-77');
  });

  it('el oficio de una medida no aplicada trae el motivo y necesita visto bueno para enviarse', () => {
    const sinSaldo = MEDIDAS_DEMO.map((m) => (m.id === 'EMB-0001' ? { ...m, limite: 100, saldo: 0 } : m));
    const { fixture, q } = montar(sinSaldo, true);
    fixture.componentInstance.sel.set({ tipo: 'oficio', id: 'EMB-0001' });
    fixture.detectChanges();
    expect(q('rep-oficio-texto')!.textContent).toContain('la medida no tiene saldo');
    expect(q<HTMLButtonElement>('rep-enviar-oficio')!.disabled).toBe(true);
    q<HTMLButtonElement>('rep-visto')!.click();
    fixture.detectChanges();
    expect(q('rep-visto-ok')).not.toBeNull();
    q<HTMLButtonElement>('rep-enviar-oficio')!.click();
    fixture.detectChanges();
    expect(q('rep-oficio-enviado')!.textContent).toContain('juzgado.dos@ejemplo.test');
  });
});
