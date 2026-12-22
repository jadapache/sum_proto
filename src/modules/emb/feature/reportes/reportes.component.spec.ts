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

  it('solo muestra las retenciones por entidad: los embargos judiciales y los alimentos los paga el banco con el archivo plano', () => {
    const { el } = montar(undefined, true);
    expect(el.textContent).toContain('Retenciones por entidad');
    expect(el.textContent).not.toContain('Depósitos judiciales');
    expect(el.textContent).not.toContain('Medidas no aplicadas');
  });

  it('filtra por entidad, colaborador o medida sin importar tildes', () => {
    const { fixture, q } = montar(undefined, true);
    const c = fixture.componentInstance;
    const total = c.relaciones().length;
    expect(total).toBeGreaterThan(0);
    c.fq.set('cooperativa');
    expect(c.relaciones().length).toBeGreaterThan(0);
    c.fq.set('zzz-no-existe');
    fixture.detectChanges();
    expect(c.relaciones().length).toBe(0);
    expect(q('barra-filtros')).not.toBeNull();
    c.limpiarFiltros();
    expect(c.relaciones().length).toBe(total);
    c.fenvio.set('ENVIADA');
    expect(c.relaciones().length).toBe(0);
  });
});
