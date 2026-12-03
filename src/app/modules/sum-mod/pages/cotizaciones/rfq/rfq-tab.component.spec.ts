import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CotizacionService } from '../../../services/cotizacion.service';
import { DemoService } from '../../../services/demo.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { UsuarioService } from '../../../services/usuario.service';
import { firmarTodas } from '../../../testing/firmas';
import { verificar } from '../../../testing/verificacion';
import { RfqTabComponent } from './rfq-tab.component';

describe('RfqTabComponent: selector de proveedores', () => {
  let f: ComponentFixture<RfqTabComponent>;
  let c: RfqTabComponent;
  let id: string;
  const q = (s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const qa = (s: string) => [...f.nativeElement.querySelectorAll(s)] as HTMLElement[];
  const escribir = (v: string) => {
    const i = q('[data-testid="buscar-proveedor"]') as HTMLInputElement;
    i.focus(); i.value = v; i.dispatchEvent(new Event('input')); f.detectChanges();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [RfqTabComponent] });
    await TestBed.inject(DemoService).restablecer();
    const reqs = TestBed.inject(RequerimientoService), u = TestBed.inject(UsuarioService);
    u.cambiar('solicitante');
    id = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    }).id;
    reqs.enviar(id);
    await firmarTodas(id);
    u.cambiar('compras');
    reqs.asignarTipoCompra(id, 2);
    verificar(id);
    f = TestBed.createComponent(RfqTabComponent);
    c = f.componentInstance;
    f.detectChanges();
  });

  it('al enfocar lista todos los proveedores y al escribir filtra por nombre, NIT o correo sin tildes', () => {
    escribir('');
    expect(qa('[data-testid="opcion-proveedor"]')).toHaveLength(4);
    escribir('biosuministros');
    expect(qa('[data-testid="opcion-proveedor"]').map((o) => o.textContent)).toEqual([expect.stringContaining('BioSuministros')]);
    escribir('900.000.004');
    expect(qa('[data-testid="opcion-proveedor"]')).toHaveLength(1);
    escribir('MEDICOS');
    expect(qa('[data-testid="opcion-proveedor"]')).toHaveLength(1);
    escribir('zzz');
    expect(q('[data-testid="sin-proveedores"]')).toBeTruthy();
  });

  it('elegir agrega un chip, no se repite en la lista y se puede quitar', () => {
    escribir('andinos');
    (q('[data-testid="opcion-proveedor"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(qa('[data-testid="chip-proveedor"]')).toHaveLength(1);
    expect(c.sugeridos(id).map((p) => p.id)).not.toContain(1);
    (q('[data-testid="chip-proveedor"] .x') as HTMLButtonElement).click();
    f.detectChanges();
    expect(qa('[data-testid="chip-proveedor"]')).toHaveLength(0);
  });

  it('Enter agrega la primera coincidencia y la RFQ se envía con los elegidos', async () => {
    escribir('clinicas');
    (q('[data-testid="buscar-proveedor"]') as HTMLInputElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    f.detectChanges();
    expect(c.elegidos()[id]).toEqual([2]);
    await c.enviar(id);
    expect(TestBed.inject(CotizacionService).rfqDe(id)?.proveedorIds).toEqual([2]);
  });

  it('sin elegir proveedores no se envía la RFQ', async () => {
    await c.enviar(id);
    expect(c.mensaje()?.tipo).toBe('error');
    expect(TestBed.inject(CotizacionService).rfqDe(id)).toBeUndefined();
  });
});
