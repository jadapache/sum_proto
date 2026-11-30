import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DemoService } from '../../services/demo.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { StockPanelComponent } from '../../shared/stock-panel/stock-panel.component';
import { CrearSolicitudComponent } from './crear-solicitud.component';

describe('CrearSolicitudComponent (TASK-008)', () => {
  let f: ComponentFixture<CrearSolicitudComponent>;
  let c: CrearSolicitudComponent;
  const q = (sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;
  const click = (sel: string) => { (q(sel) as HTMLButtonElement).click(); f.detectChanges(); };

  async function nuevo() {
    TestBed.configureTestingModule({ imports: [CrearSolicitudComponent] });
    await TestBed.inject(DemoService).restablecer();
    f = TestBed.createComponent(CrearSolicitudComponent);
    c = f.componentInstance;
    f.detectChanges();
  }

  function llenar(productoId: number | null, cantidad: number) {
    if (productoId) c.elegirProducto(productoId);
    else c.set({ esNuevo: true, descripcionNuevo: 'Insumo nuevo X' });
    c.set({ cantidad, modalidadConsumo: 'PUNTUAL', impactoClinico: 'ALTO', justificacion: 'Necesidad del servicio' });
    f.detectChanges();
  }

  beforeEach(nuevo);

  it('TEST-001: crear y enviar con stock suficiente → ENVIADO→EN_DESPACHO con REQ-ID y resultado de stock', async () => {
    llenar(1001, 10);
    await c.enviar();
    f.detectChanges();
    const res = q('[data-testid="resultado-envio"]')!;
    expect(res.textContent).toMatch(/REQ-\d{4}-00001/);
    expect(res.textContent).toContain('EN_DESPACHO');
    expect(res.textContent).toContain('despacho');
    expect(q('app-stock-panel')).toBeTruthy();
    // RULE-027: el formulario quedó en el expediente
    const reqId = TestBed.inject(RequerimientoService).lista()[0].id;
    const exp = (await import('../../services/expediente.service')).ExpedienteService;
    expect(TestBed.inject(exp).documentosDe(reqId)[0].tipo).toBe('FORMULARIO_REQUERIMIENTO');
  });

  it('TEST-002: enviar sin justificación → error, marca el campo y no crea estado ENVIADO', async () => {
    llenar(1001, 10);
    c.set({ justificacion: '' });
    await c.enviar();
    f.detectChanges();
    expect(q('[data-testid="mensaje"]')!.classList.contains('error')).toBe(true);
    expect(q('[data-testid="justificacion"]')!.classList.contains('invalido')).toBe(true);
    expect(q('[data-testid="resultado-envio"]')).toBeNull();
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
  });

  it('TEST-004: sin existencia → PENDIENTE_APROBACION', async () => {
    llenar(1003, 2);
    await c.enviar();
    expect(c.resultado()!.requerimiento.estado).toBe('PENDIENTE_APROBACION');
    expect(c.resultado()!.ruta).toBe('APROBACION');
  });

  it('TEST-005: stock parcial → PENDIENTE_APROBACION mostrando la existencia', async () => {
    llenar(1002, 100); // existencia 40
    await c.enviar();
    f.detectChanges();
    expect(c.resultado()!.requerimiento.estado).toBe('PENDIENTE_APROBACION');
    expect(q('[data-testid="resultado-envio"]')!.textContent).toContain('40');
  });

  it('insumo no codificado marca esNuevo y va a aprobación', async () => {
    llenar(null, 3);
    await c.enviar();
    expect(c.resultado()!.requerimiento.item.esNuevo).toBe(true);
    expect(c.resultado()!.ruta).toBe('APROBACION');
  });

  it('TEST-033: el buscador no ofrece medicamentos (RULE-024)', () => {
    c.set({ busqueda: 'paracetamol' });
    f.detectChanges();
    expect(c.resultadosBusqueda()).toHaveLength(0);
    c.set({ busqueda: 'guantes' });
    expect(c.resultadosBusqueda().map((p) => p.id)).toEqual([1001]);
  });

  it('guardar borrador no envía; guardar de nuevo edita el mismo REQ', () => {
    llenar(1001, 5);
    click('[data-testid="btn-borrador"]');
    const svc = TestBed.inject(RequerimientoService);
    expect(svc.lista()).toHaveLength(1);
    expect(svc.lista()[0].estado).toBe('BORRADOR');
    c.set({ cantidad: 7 });
    click('[data-testid="btn-borrador"]');
    expect(svc.lista()).toHaveLength(1);
    expect(svc.lista()[0].item.cantidad).toBe(7);
  });

  it('cancelar un borrador guardado lo pasa a CANCELADO', () => {
    llenar(1001, 5);
    c.guardarBorrador();
    c.cancelar();
    expect(TestBed.inject(RequerimientoService).lista()[0].estado).toBe('CANCELADO');
  });

  it('modo corrección: carga el borrador devuelto, muestra el motivo y permite reenviar', async () => {
    const svc = TestBed.inject(RequerimientoService);
    llenar(1003, 2);
    await c.enviar();
    const id = c.resultado()!.requerimiento.id;
    svc.aplicar(id, 'devolver', { motivo: 'Falta soporte' });

    TestBed.inject(RequerimientoContextService).edicionId.set(id);
    f = TestBed.createComponent(CrearSolicitudComponent);
    c = f.componentInstance;
    f.detectChanges();
    expect(q('[data-testid="aviso-devuelto"]')!.textContent).toContain('Falta soporte');
    expect(c.form().cantidad).toBe(2);
    await c.enviar();
    expect(svc.obtener(id).estado).toBe('PENDIENTE_APROBACION');
  });

  it('solo el Servicio solicitante puede actuar (UI y servicio)', () => {
    TestBed.inject(UsuarioService).cambiar('gerencia');
    f.detectChanges();
    expect(q('[data-testid="aviso-rol"]')).toBeTruthy();
    expect(q('fieldset')!.hasAttribute('disabled')).toBe(true);
    llenar(1001, 1);
    expect(() => TestBed.inject(RequerimientoService).crear(c['aDatos']())).toThrowError(/Servicio solicitante/);
  });
});

describe('StockPanelComponent (TEST-034)', () => {
  it('muestra empty state de antecedentes si el producto no tiene compras', () => {
    TestBed.configureTestingModule({ imports: [StockPanelComponent] });
    const f = TestBed.createComponent(StockPanelComponent);
    f.componentRef.setInput('productoId', 1001);
    f.componentRef.setInput('sedeId', 'HIC');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="antecedentes-vacio"]')).toBeTruthy();
    expect(el.textContent).toContain('CSH-ALM');
  });
});

describe('CrearSolicitudComponent: autoguardado (A22)', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [CrearSolicitudComponent] });
    await TestBed.inject(DemoService).restablecer();
  });

  function abrir() {
    const f = TestBed.createComponent(CrearSolicitudComponent);
    f.detectChanges();
    return f;
  }

  it('conserva el formulario al cambiar de opción y volver (sin crear un REQ)', () => {
    const f1 = abrir();
    f1.componentInstance.elegirProducto(1002);
    f1.componentInstance.set({ cantidad: 9, justificacion: 'Texto a medio escribir' });
    f1.destroy();

    const f2 = abrir();
    const form = f2.componentInstance.form();
    expect(form.productoId).toBe(1002);
    expect(form.cantidad).toBe(9);
    expect(form.justificacion).toBe('Texto a medio escribir');
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
  });

  it('un formulario sin tocar no deja borrador', () => {
    abrir().destroy();
    expect(TestBed.inject(RequerimientoContextService).borradorFormulario()).toBeNull();
  });

  it('tras enviar o cancelar se limpia el autoguardado', async () => {
    const f1 = abrir();
    const c = f1.componentInstance;
    c.elegirProducto(1001);
    c.set({ cantidad: 1, modalidadConsumo: 'PUNTUAL', impactoClinico: 'ALTO', justificacion: 'x' });
    await c.enviar();
    expect(TestBed.inject(RequerimientoContextService).borradorFormulario()).toBeNull();
    f1.destroy();
    expect(abrir().componentInstance.form().cantidad).toBeNull();

    const f3 = abrir();
    f3.componentInstance.set({ cantidad: 4 });
    f3.componentInstance.cancelar();
    expect(TestBed.inject(RequerimientoContextService).borradorFormulario()).toBeNull();
  });

  it('recuerda el REQ guardado y no lo reutiliza si dejó de ser BORRADOR', () => {
    const svc = TestBed.inject(RequerimientoService);
    const f1 = abrir();
    f1.componentInstance.elegirProducto(1001);
    f1.componentInstance.set({ cantidad: 2, modalidadConsumo: 'PUNTUAL', impactoClinico: 'ALTO', justificacion: 'x' });
    f1.componentInstance.guardarBorrador();
    const id = f1.componentInstance.borradorId()!;
    f1.destroy();
    expect(abrir().componentInstance.borradorId()).toBe(id);

    svc.cancelar(id);
    expect(abrir().componentInstance.borradorId()).toBeNull();
  });

  it('modo corrección: los cambios sin guardar sobreviven a salir y volver', async () => {
    const svc = TestBed.inject(RequerimientoService);
    const ctx = TestBed.inject(RequerimientoContextService);
    const r = svc.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'orig', impactoClinico: 'ALTO',
      item: { productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }
    });
    svc.enviar(r.id);
    svc.aplicar(r.id, 'devolver', { motivo: 'Corrige' });
    ctx.edicionId.set(r.id);
    const f1 = abrir();
    f1.componentInstance.set({ justificacion: 'editada sin guardar' });
    f1.destroy();
    const f2 = abrir();
    expect(f2.componentInstance.form().justificacion).toBe('editada sin guardar');
  });
});
