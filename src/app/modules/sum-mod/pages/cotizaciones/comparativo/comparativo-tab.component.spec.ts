import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from '../../../services/aprobacion-flujo.service';
import { CotizacionService } from '../../../services/cotizacion.service';
import { DemoService } from '../../../services/demo.service';
import { DatosRequerimiento, RequerimientoService } from '../../../services/requerimiento.service';
import { UsuarioService } from '../../../services/usuario.service';
import { ComparativoTabComponent } from './comparativo-tab.component';
import { verificar } from '../../../testing/verificacion';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL' }
};
const oferta = (proveedorId: number, valorUnitario: number) => ({
  proveedorId, valorUnitario, ivaPct: 19, descuentoPct: 0, formaPago: 'Contado', tiempoEntregaDias: 5, garantia: '1 año', validezDias: 30
});
const q = (f: ComponentFixture<unknown>, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
const click = (f: ComponentFixture<unknown>, s: string) => { (q(f, s) as HTMLElement).click(); f.detectChanges(); };
const escribir = (f: ComponentFixture<unknown>, s: string, v: string) => {
  const el = q(f, s) as HTMLInputElement;
  el.value = v;
  el.dispatchEvent(new Event('input'));
  f.detectChanges();
};

describe('ComparativoTabComponent (revisión de la oferta, D-011)', () => {
  let u: UsuarioService, reqs: RequerimientoService, id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ComparativoTabComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    const cot = TestBed.inject(CotizacionService), flujo = TestBed.inject(AprobacionFlujoService);
    id = reqs.crear(datos).id; reqs.enviar(id);
    u.cambiar('junior'); await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia'); await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras'); reqs.asignarTipoCompra(id, 2);
    verificar(id);
    await cot.enviarRfq(id, [1, 2]);
    await cot.registrarOferta(id, oferta(1, 120));
    await cot.registrarOferta(id, oferta(2, 100));
    cot.cerrarOfertas(id);
  });

  function montar() {
    const f = TestBed.createComponent(ComparativoTabComponent);
    f.detectChanges();
    const sel = q(f, '[data-testid="sel-req-comp"]') as HTMLSelectElement;
    sel.value = id;
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    return f;
  }

  it('recorre la revisión: conceptos de Coordinación y Especialista, confirmación del servicio y adjudicación', async () => {
    const f = montar();
    expect(q(f, '[data-testid="revision-oferta"]')).toBeTruthy();
    click(f, '[data-testid="btn-seleccionar"]');
    await f.whenStable(); f.detectChanges();
    expect(q(f, '[data-testid="mensaje-comp"]')!.classList.contains('error')).toBe(true); // revisión pendiente

    u.cambiar('coordinacion'); f.detectChanges();
    expect(q(f, '[data-testid="btn-seleccionar"]')).toBeNull(); // solo opina
    click(f, '[data-testid="btn-favorable"]');
    expect(q(f, '[data-testid="concepto-coord"]')!.textContent).toContain('Favorable');

    u.cambiar('especialista'); f.detectChanges();
    click(f, '[data-testid="btn-desfavorable"]');
    expect(q(f, '[data-testid="mensaje-comp"]')!.classList.contains('error')).toBe(true); // exige motivo
    escribir(f, '[data-testid="in-motivo"]', 'Cumple la ficha');
    click(f, '[data-testid="btn-favorable"]');
    expect(q(f, '[data-testid="concepto-esp"]')!.textContent).toContain('Favorable');

    u.cambiar('compras'); f.detectChanges();
    escribir(f, '[data-testid="in-nota-servicio"]', 'Confirmó por WhatsApp');
    click(f, '[data-testid="btn-confirmar-oferta"]');
    expect(q(f, '[data-testid="confirmacion-oferta"]')!.textContent).toContain('Confirmó por WhatsApp');
    click(f, '[data-testid="btn-seleccionar"]');
    await f.whenStable(); f.detectChanges();
    expect(reqs.obtener(id).etapa).toBe('ADJUDICADO');
  });

  it('otros roles ven solo lectura', () => {
    u.cambiar('solicitante');
    const f = montar();
    expect(q(f, '[data-testid="aviso-rol"]')).toBeTruthy();
    expect(q(f, '[data-testid="btn-favorable"]')).toBeNull();
    expect(q(f, '[data-testid="btn-confirmar-oferta"]')).toBeNull();
  });
});
