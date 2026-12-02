import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from '../../services/aprobacion-flujo.service';
import { DemoService } from '../../services/demo.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { RevisionSolicitudesComponent } from './revision-solicitudes.component';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }
};
const q = (f: ComponentFixture<unknown>, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
const click = (f: ComponentFixture<unknown>, s: string) => { (q(f, s) as HTMLElement).click(); f.detectChanges(); };

describe('RevisionSolicitudesComponent (D-011)', () => {
  let reqs: RequerimientoService;
  let u: UsuarioService;
  let id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [RevisionSolicitudesComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    u = TestBed.inject(UsuarioService);
    id = reqs.crear(datos).id;
    reqs.enviar(id);
    const flujo = TestBed.inject(AprobacionFlujoService);
    u.cambiar('junior');
    await flujo.decidir(id, 1, 'APROBAR');
    u.cambiar('gerencia');
    await flujo.decidir(id, 2, 'APROBAR');
    u.cambiar('compras');
  });

  function montar() {
    const f = TestBed.createComponent(RevisionSolicitudesComponent);
    f.detectChanges();
    return f;
  }

  it('lista las solicitudes En Revisión y muestra el detalle al elegir una', () => {
    const f = montar();
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-revision"]').length).toBe(1);
    expect(q(f, '[data-testid="detalle-revision"]')).toBeNull();
    click(f, '[data-testid="fila-revision"]');
    expect(q(f, '[data-testid="detalle-revision"]')).toBeTruthy();
    expect(q(f, '[data-testid="bloque-EXISTENCIA"]')!.textContent).toContain('Pendiente');
  });

  it('recorre existencias: validan Compras y Coordinación, confirma el servicio y cierra en Recibido', () => {
    const f = montar();
    click(f, '[data-testid="fila-revision"]');
    click(f, '[data-testid="btn-hay-EXISTENCIA"]');
    expect(q(f, '[data-testid="bloque-EXISTENCIA"]')!.textContent).toContain('Disponible');
    u.cambiar('coordinacion');
    f.detectChanges();
    click(f, '[data-testid="btn-hay-EXISTENCIA"]');
    expect(q(f, '[data-testid="btn-cerrar-existencia"]')).toBeNull(); // la Coordinación no cierra
    u.cambiar('compras');
    f.detectChanges();
    click(f, '[data-testid="btn-cerrar-existencia"]');
    expect(q(f, '[data-testid="mensaje"]')!.classList.contains('error')).toBe(true); // falta confirmar al servicio
    const nota = q(f, '[data-testid="inp-nota"]') as HTMLTextAreaElement;
    nota.value = 'Confirmó por WhatsApp';
    nota.dispatchEvent(new Event('input'));
    click(f, '[data-testid="btn-confirmar-servicio"]');
    expect(q(f, '[data-testid="confirmacion"]')!.textContent).toContain('Confirmó por WhatsApp');
    click(f, '[data-testid="btn-cerrar-existencia"]');
    expect(reqs.obtener(id).estado).toBe('ATENDIDO');
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-revision"]').length).toBe(0);
  });

  it('otros roles ven solo lectura', () => {
    u.cambiar('solicitante');
    const f = montar();
    click(f, '[data-testid="fila-revision"]');
    expect(q(f, '[data-testid="aviso-rol"]')).toBeTruthy();
    expect(q(f, '[data-testid="btn-hay-EXISTENCIA"]')).toBeNull();
    expect(q(f, '[data-testid="btn-cerrar-existencia"]')).toBeNull();
  });
});
