import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from '../../services/aprobacion-flujo.service';
import { DemoService } from '../../services/demo.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { RevisionSolicitudesComponent } from './revision-solicitudes.component';
import { firmarTodas } from '../../testing/firmas';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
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
    await firmarTodas(id);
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
    expect(q(f, '[data-testid="celda-EXISTENCIA-0"]')!.textContent).toContain('Pendiente');
  });

  it('recorre existencias: validan Compras y Coordinación, confirma el servicio y cierra en Recibido', () => {
    const f = montar();
    click(f, '[data-testid="fila-revision"]');
    click(f, '[data-testid="btn-hay-EXISTENCIA-0"]');
    expect(q(f, '[data-testid="celda-EXISTENCIA-0"]')!.textContent).toContain('Disponible');
    u.cambiar('coordinacion');
    f.detectChanges();
    click(f, '[data-testid="btn-hay-EXISTENCIA-0"]');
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
    expect(reqs.obtener(id).etapa).toBe('ATENDIDO');
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-revision"]').length).toBe(0);
  });

  it('rediseño: la lista muestra la solicitud (no un insumo) y cada insumo lleva sus botones en su fila', async () => {
    u.cambiar('solicitante');
    const id2 = reqs.crear({ ...datos, items: [...datos.items, { productoId: 1004, presentacionId: 1, cantidad: 3, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO', especificaciones: 'Marca Z' }] }).id;
    reqs.enviar(id2);
    await firmarTodas(id2);
    u.cambiar('compras');
    const f = montar();
    const encabezados = f.nativeElement.querySelector('[data-testid="tabla-revision"] thead').textContent as string;
    expect(encabezados).not.toContain('Insumo ');
    expect(encabezados).toContain('Insumos');
    const fila = [...f.nativeElement.querySelectorAll('[data-testid="fila-revision"]')].find((e) => (e as HTMLElement).textContent!.includes(reqs.obtener(id2).numero)) as HTMLElement;
    fila.click();
    f.detectChanges();
    const filas = f.nativeElement.querySelectorAll('[data-testid="fila-item"]');
    expect(filas.length).toBe(2);
    expect((filas[1] as HTMLElement).textContent).toContain('Marca Z');
    expect(filas[1].querySelector('[data-testid="btn-hay-EXISTENCIA-1"]')).toBeTruthy();
    expect(filas[0].querySelector('[data-testid="btn-hay-EXISTENCIA-1"]')).toBeNull();
    click(f, '[data-testid="btn-hay-EXISTENCIA-1"]');
    expect(q(f, '[data-testid="celda-EXISTENCIA-1"]')!.textContent).toContain('Disponible');
    expect(q(f, '[data-testid="celda-EXISTENCIA-0"]')!.textContent).toContain('Pendiente');
  });

  it('otros roles ven solo lectura', () => {
    u.cambiar('solicitante');
    const f = montar();
    click(f, '[data-testid="fila-revision"]');
    expect(q(f, '[data-testid="aviso-rol"]')).toBeTruthy();
    expect(q(f, '[data-testid="btn-hay-EXISTENCIA-0"]')).toBeNull();
    expect(q(f, '[data-testid="btn-cerrar-existencia"]')).toBeNull();
  });
});
