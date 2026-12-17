import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DemoService } from '../../data-access/services/demo.service';
import { EnvioOcService } from '../../data-access/services/envio-oc.service';
import { OrdenCompraService } from '../../data-access/services/orden-compra.service';
import { RequerimientoContextService } from '../../data-access/services/requerimiento-context.service';
import { UsuarioService } from '../../data-access/services/usuario.service';
import { OrdenesCompraComponent } from './ordenes-compra.component';

describe('Orden de compra: pestañas Crear Orden y Consultar Orden', () => {
  let f: ComponentFixture<OrdenesCompraComponent>;
  let ctx: RequerimientoContextService;
  const el = () => f.nativeElement as HTMLElement;
  const q = (s: string) => el().querySelector(s) as HTMLElement | null;
  const qa = (s: string) => [...el().querySelectorAll(s)] as HTMLElement[];
  const render = async () => { f.detectChanges(); await f.whenStable(); f.detectChanges(); };
  const txt = (s: string) => q(s)?.textContent?.trim() ?? '';
  const filas = () => qa('[data-testid="gr-fila"]').map((r) => r.textContent!.replace(/\s+/g, ' ').trim());

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [OrdenesCompraComponent] });
    await TestBed.inject(DemoService).restablecer();
    TestBed.inject(EnvioOcService).retardoMs = 0;
    TestBed.inject(UsuarioService).cambiar('compras');
    ctx = TestBed.inject(RequerimientoContextService);
    f = TestBed.createComponent(OrdenesCompraComponent);
    await render();
  });

  it('abre en Consultar Orden y lista las OC emitidas, la más reciente primero', () => {
    expect(q('[data-testid="tab-consultar-orden"]')!.getAttribute('aria-selected')).toBe('true');
    expect(q('[data-testid="f-numero"]')).not.toBeNull();
    expect(q('[data-testid="sel-solicitud"]')).toBeNull();
    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('12');
    expect(filas()[0]).toContain('MedEquip del Pacífico S.A.');
  });

  it('«Crear Orden» muestra el formulario y no repite el encabezado', async () => {
    q('[data-testid="tab-crear-orden"]')!.click();
    await render();
    expect(q('[data-testid="sel-solicitud"]')).not.toBeNull();
    expect(qa('.page-title')).toHaveLength(1);
  });

  it('filtra por número de OC y «Limpiar filtros» lo quita', async () => {
    ctx.filtrosOrdenes.set({ numero: '99', q: '', proveedorId: null, sede: '', origen: '' });
    await render();
    expect(filas()).toHaveLength(0);
    expect(el().textContent).toContain('No hay órdenes de compra para los filtros indicados.');
    (q('[data-testid="filtros-limpiar"]') as HTMLElement).click();
    await render();
    expect(filas()).toHaveLength(1);
  });

  it('«Ver orden» abre el detalle y «Volver al listado» regresa a la lista', async () => {
    (q('[data-testid="gr-accion"]') as HTMLElement).click();
    await render();
    expect(ctx.ocConsultaId()).toBe(TestBed.inject(OrdenCompraService).ordenes()[0].id);
    expect(q('[data-testid="oc-numero"]')!.textContent!.trim()).toBe('Orden de Compra 12');
    (q('[data-testid="btn-volver-listado"]') as HTMLElement).click();
    await render();
    expect(ctx.ocConsultaId()).toBeNull();
    expect(q('[data-testid="gr-tabla"]')).not.toBeNull();
  });

  it('al volver a «Crear Orden» desde Consultar el formulario arranca sin solicitud fija', async () => {
    ctx.ocRequerimientoId.set('demo-req-2');
    await render();
    q('[data-testid="tab-consultar-orden"]')!.click(); await render();
    q('[data-testid="tab-crear-orden"]')!.click(); await render();
    expect(ctx.ocRequerimientoId()).toBeNull();
    expect((q('[data-testid="sel-solicitud"]') as HTMLSelectElement).value).toBe('');
  });

  it('un rol sin permiso ve el formulario normal con la alerta amarilla de aviso', async () => {
    TestBed.inject(UsuarioService).cambiar('solicitante');
    q('[data-testid="tab-crear-orden"]')!.click(); await render();
    expect(txt('[data-testid="oc-rol-sin-permiso"]')).toContain('No cuentas con los permisos suficientes');
    expect(q('[data-testid="sel-solicitud"]')).not.toBeNull();
    expect(q('[data-testid="oc-rol-sin-permiso"] .al--aviso')).not.toBeNull();
    expect(q('[data-testid="oc-rol-sin-permiso"] .al--error')).toBeNull();
    expect(qa('section.oc-card').some((c) => c.hasAttribute('inert'))).toBe(false);
    expect((q('[data-testid="btn-emitir"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it('«Generar OC» desde un requerimiento abre Crear Orden', async () => {
    ctx.ocRequerimientoId.set('demo-req-2');
    await render();
    expect(ctx.pestanaOrdenes()).toBe('CREAR');
  });
});
