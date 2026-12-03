import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CotizacionService } from '../../../services/cotizacion.service';
import { DemoService } from '../../../services/demo.service';
import { RequerimientoService } from '../../../services/requerimiento.service';
import { UsuarioService } from '../../../services/usuario.service';
import { firmarTodas } from '../../../testing/firmas';
import { verificar } from '../../../testing/verificacion';
import { OfertasTabComponent } from './ofertas-tab.component';

describe('OfertasTabComponent: selector de proveedor', () => {
  let f: ComponentFixture<OfertasTabComponent>;
  let c: OfertasTabComponent;
  let id: string;
  const q = (s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const qa = (s: string) => [...f.nativeElement.querySelectorAll(s)] as HTMLElement[];

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [OfertasTabComponent] });
    await TestBed.inject(DemoService).restablecer();
    const reqs = TestBed.inject(RequerimientoService), u = TestBed.inject(UsuarioService), cot = TestBed.inject(CotizacionService);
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
    await cot.enviarRfq(id, [1, 3]);
    f = TestBed.createComponent(OfertasTabComponent);
    c = f.componentInstance;
    c.reqId.set(id);
    f.detectChanges();
  });

  it('lista solo los invitados (más el de prueba), filtra sin tildes y elige con clic', () => {
    const i = q('[data-testid="sel-proveedor"]') as HTMLInputElement;
    i.focus(); f.detectChanges();
    expect(qa('[data-testid="opcion-proveedor"]')).toHaveLength(3);
    i.value = 'BIOSUMINISTROS'; i.dispatchEvent(new Event('input')); f.detectChanges();
    expect(qa('[data-testid="opcion-proveedor"]')).toHaveLength(1);
    (q('[data-testid="opcion-proveedor"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(c.provElegido()).toBe(3);
    expect(i.value).toContain('BioSuministros');
  });

  it('un proveedor elegido se registra en la oferta', async () => {
    c.elegirProv(1);
    c.set('valorUnitario', { target: { value: '10' } } as unknown as Event);
    c.set('formaPago', { target: { value: '30 dias' } } as unknown as Event);
    c.set('tiempoEntregaDias', { target: { value: '3' } } as unknown as Event);
    c.set('garantia', { target: { value: '12 meses' } } as unknown as Event);
    c.set('validezDias', { target: { value: '5' } } as unknown as Event);
    await c.registrar(id);
    expect(TestBed.inject(CotizacionService).ofertasDe(id).map((o) => o.proveedorId)).toEqual([1]);
  });
});
