import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from '../services/aprobacion-flujo.service';
import { DemoService } from '../services/demo.service';
import { ExpedienteService } from '../services/expediente.service';
import { InventarioService } from '../services/inventario.service';
import { DatosRequerimiento, RequerimientoService } from '../services/requerimiento.service';
import { UsuarioService } from '../services/usuario.service';
import { DespachoRecepcionComponent } from './despacho-recepcion/despacho-recepcion.component';
import { SolicitudesDevueltasComponent } from './solicitudes-devueltas/solicitudes-devueltas.component';
import { TipoCompraComponent } from './tipo-compra/tipo-compra.component';

const datos = (productoId: number, cantidad: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId, presentacionId: 1, cantidad, modalidadConsumo: 'PUNTUAL' }
});

const q = (f: ComponentFixture<unknown>, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
const qa = (f: ComponentFixture<unknown>, s: string) => f.nativeElement.querySelectorAll(s).length as number;
const click = (f: ComponentFixture<unknown>, s: string) => { (q(f, s) as HTMLElement).click(); f.detectChanges(); };
const espera = async (f: ComponentFixture<unknown>, cond: () => boolean) => {
  for (let i = 0; i < 100 && !cond(); i++) await new Promise((r) => setTimeout(r, 20));
  f.detectChanges();
};

describe('Pantallas TASK-010/012/013', () => {
  let reqs: RequerimientoService;
  let u: UsuarioService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [SolicitudesDevueltasComponent, TipoCompraComponent, DespachoRecepcionComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    u = TestBed.inject(UsuarioService);
  });

  describe('Solicitudes devueltas (TEST-041)', () => {
    async function devuelta(): Promise<string> {
      const r = reqs.crear(datos(1003, 2)); reqs.enviar(r.id);
      u.cambiar('cda');
      await TestBed.inject(AprobacionFlujoService).decidir(r.id, 1, 'DEVOLVER', 'Falta soporte');
      u.cambiar('solicitante');
      return r.id;
    }

    it('lista con motivo, nivel y devuelto por; vacío cuando no hay', async () => {
      let f = TestBed.createComponent(SolicitudesDevueltasComponent);
      f.detectChanges();
      expect(q(f, '[data-testid="sin-devueltas"]')).toBeTruthy();
      await devuelta();
      f = TestBed.createComponent(SolicitudesDevueltasComponent);
      f.detectChanges();
      const fila = q(f, '[data-testid="fila-devuelta"]')!.textContent!;
      expect(fila).toContain('Falta soporte');
      expect(fila).toContain('Profesional Junior CDA (nivel 1)');
      expect(fila).toContain('cda');
    });

    it('Reenviar: la solicitud sale de la lista y el expediente conserva devolución y reenvío', async () => {
      const id = await devuelta();
      const f = TestBed.createComponent(SolicitudesDevueltasComponent);
      f.detectChanges();
      click(f, '[data-testid="btn-reenviar"]');
      await espera(f, () => !!q(f, '[data-testid="mensaje"]'));
      expect(q(f, '[data-testid="mensaje"]')!.textContent).toContain('reenviado');
      expect(reqs.obtener(id).estado).toBe('PENDIENTE_APROBACION');
      expect(qa(f, '[data-testid="fila-devuelta"]')).toBe(0);
      const evs = TestBed.inject(ExpedienteService); // documentos: formulario reenviado
      expect(evs.documentosDe(id).filter((d) => d.tipo === 'FORMULARIO_REQUERIMIENTO').length).toBeGreaterThanOrEqual(1);
    });

    it('Corregir abre el formulario en modo corrección con el motivo visible y permite reenviar', async () => {
      const id = await devuelta();
      const f = TestBed.createComponent(SolicitudesDevueltasComponent);
      f.detectChanges();
      click(f, '[data-testid="btn-corregir"]');
      expect(q(f, 'app-crear-solicitud')).toBeTruthy();
      expect(q(f, '[data-testid="aviso-devuelto"]')!.textContent).toContain('Falta soporte');
      const ta = q(f, '[data-testid="justificacion"]') as HTMLTextAreaElement;
      ta.value = 'Justificación corregida'; ta.dispatchEvent(new Event('input')); f.detectChanges();
      click(f, '[data-testid="btn-enviar"]');
      await espera(f, () => reqs.obtener(id).estado !== 'BORRADOR');
      expect(reqs.obtener(id).justificacion).toBe('Justificación corregida');
      expect(reqs.obtener(id).estado).toBe('PENDIENTE_APROBACION');
      click(f, '[data-testid="btn-volver"]');
      expect(q(f, 'app-crear-solicitud')).toBeNull();
    });

    it('otros roles ven solo lectura', async () => {
      await devuelta();
      u.cambiar('compras');
      const f = TestBed.createComponent(SolicitudesDevueltasComponent);
      f.detectChanges();
      expect(q(f, '[data-testid="aviso-rol"]')).toBeTruthy();
      expect(q(f, '[data-testid="btn-reenviar"]')).toBeNull();
    });
  });

  describe('Tipo de compra (TEST-040)', () => {
    async function aprobado(): Promise<string> {
      const r = reqs.crear(datos(1003, 2)); reqs.enviar(r.id);
      const flujo = TestBed.inject(AprobacionFlujoService);
      u.cambiar('cda'); await flujo.decidir(r.id, 1, 'APROBAR');
      u.cambiar('gerencia'); await flujo.decidir(r.id, 2, 'APROBAR');
      return r.id;
    }

    it('Compras asigna el tipo y la solicitud sale de la lista; el catálogo se anuncia provisional', async () => {
      const id = await aprobado();
      u.cambiar('compras');
      const f = TestBed.createComponent(TipoCompraComponent);
      f.detectChanges();
      expect(q(f, '[data-testid="aviso-provisional"]')!.textContent).toContain('Q-031');
      expect(qa(f, '[data-testid="fila-tipo"]')).toBe(1);
      click(f, '[data-testid="btn-guardar"]');
      expect(q(f, '[data-testid="mensaje"]')!.textContent).toContain('Selecciona');
      const sel = q(f, '[data-testid="sel-tipo"]') as HTMLSelectElement;
      sel.value = '2'; sel.dispatchEvent(new Event('change')); f.detectChanges();
      click(f, '[data-testid="btn-guardar"]');
      expect(reqs.obtener(id).tipoCompraId).toBe(2);
      expect(qa(f, '[data-testid="fila-tipo"]')).toBe(0);
      expect(q(f, '[data-testid="sin-pendientes"]')).toBeTruthy();
    });

    it('otros roles: solo lectura y sin botón Guardar', async () => {
      await aprobado();
      u.cambiar('gerencia');
      const f = TestBed.createComponent(TipoCompraComponent);
      f.detectChanges();
      expect(q(f, '[data-testid="aviso-rol"]')).toBeTruthy();
      expect(q(f, '[data-testid="btn-guardar"]')).toBeNull();
      expect(q(f, '[data-testid="sel-tipo"]')!.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('Despacho (TEST-003)', () => {
    it('Bodega despacha: EN_DESPACHO → ATENDIDO sin RFQ, descuenta existencia y refleja en la pantalla', async () => {
      const r = reqs.crear(datos(1001, 10)); reqs.enviar(r.id);
      u.cambiar('bodega');
      const f = TestBed.createComponent(DespachoRecepcionComponent);
      f.detectChanges();
      expect(qa(f, '[data-testid="fila-despacho"]')).toBe(1);
      click(f, '[data-testid="fila-despacho"]');
      expect((q(f, '[data-testid="inp-cantidad"]') as HTMLInputElement).value).toBe('10');
      expect(q(f, '[data-testid="stock-panel"]')).toBeTruthy();
      const antes = TestBed.inject(InventarioService).existenciaTotal(1001, 'HIC');
      click(f, '[data-testid="btn-despachar"]');
      await espera(f, () => !!q(f, '[data-testid="mensaje"]'));
      expect(q(f, '[data-testid="mensaje"]')!.textContent).toContain('ATENDIDO');
      expect(reqs.obtener(r.id).estado).toBe('ATENDIDO');
      expect(TestBed.inject(InventarioService).existenciaTotal(1001, 'HIC')).toBe(antes - 10);
      expect(qa(f, '[data-testid="fila-despacho"]')).toBe(0);
    });

    it('cantidad distinta a la solicitada → error visible, sin cambios', async () => {
      const r = reqs.crear(datos(1001, 10)); reqs.enviar(r.id);
      u.cambiar('bodega');
      const f = TestBed.createComponent(DespachoRecepcionComponent);
      f.detectChanges();
      click(f, '[data-testid="fila-despacho"]');
      const inp = q(f, '[data-testid="inp-cantidad"]') as HTMLInputElement;
      inp.value = '4'; inp.dispatchEvent(new Event('input')); f.detectChanges();
      click(f, '[data-testid="btn-despachar"]');
      await espera(f, () => !!q(f, '[data-testid="mensaje"]'));
      expect(q(f, '[data-testid="mensaje"]')!.classList.contains('error')).toBe(true);
      expect(reqs.obtener(r.id).estado).toBe('EN_DESPACHO');
    });

    it('otros roles: solo lectura', () => {
      const r = reqs.crear(datos(1001, 10)); reqs.enviar(r.id);
      const f = TestBed.createComponent(DespachoRecepcionComponent);
      f.detectChanges();
      click(f, '[data-testid="fila-despacho"]');
      expect(q(f, '[data-testid="aviso-rol"]')).toBeTruthy();
      expect(q(f, '[data-testid="btn-despachar"]')).toBeNull();
    });
  });
});
