import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DemoService } from '../../data-access/services/demo.service';
import { RequerimientoService } from '../../data-access/services/requerimiento.service';
import { InformesRequisicionesComponent } from './informes-requisiciones.component';

describe('InformesRequisicionesComponent (panel de filtros y paginación, WI-014)', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [InformesRequisicionesComponent] });
    await TestBed.inject(DemoService).restablecer();
    TestBed.inject(RequerimientoService).crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    });
  });

  function montar() {
    const f = TestBed.createComponent(InformesRequisicionesComponent);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const q = (t: string) => el.querySelector(`[data-testid="${t}"]`) as HTMLElement;
    return { f, el, q };
  }

  it('muestra el panel de filtros, la tarjeta de resultados y el pie de paginación', () => {
    const { el, q } = montar();
    expect(q('panel-filtros')).toBeTruthy();
    expect(q('tarjeta-resultados')).toBeTruthy();
    expect(q('resultados-rango').textContent).toContain('Mostrando');
    expect(el.querySelectorAll('[data-testid="fecha-toggle"]').length).toBe(2);
  });

  it('los filtros se aplican al pulsar «Generar informe» y «Limpiar filtros» los reinicia', () => {
    const { f, q } = montar();
    const total = () => Number(q('resultados-total').textContent);
    const inicial = total();
    expect(inicial).toBeGreaterThan(0);

    const input = q('f-q') as HTMLInputElement;
    input.value = 'texto-que-no-existe';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(total()).toBe(inicial); // aún no aplicado

    q('filtros-buscar').click();
    f.detectChanges();
    expect(total()).toBe(0);
    expect(q('sin-datos')).toBeTruthy();

    q('filtros-limpiar').click();
    f.detectChanges();
    expect(total()).toBe(inicial);
  });
});
