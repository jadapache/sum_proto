import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from '../services/aprobacion-flujo.service';
import { DemoService } from '../services/demo.service';
import { ExpedienteService } from '../services/expediente.service';
import { InventarioService } from '../services/inventario.service';
import { DatosRequerimiento, RequerimientoService } from '../services/requerimiento.service';
import { UsuarioService } from '../services/usuario.service';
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

describe('Pantalla Tipo de compra (TASK-012)', () => {
  let reqs: RequerimientoService;
  let u: UsuarioService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [TipoCompraComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    u = TestBed.inject(UsuarioService);
  });

  describe('Tipo de compra (TEST-040)', () => {
    async function aprobado(): Promise<string> {
      const r = reqs.crear(datos(1003, 2)); reqs.enviar(r.id);
      const flujo = TestBed.inject(AprobacionFlujoService);
      u.cambiar('junior'); await flujo.decidir(r.id, 1, 'APROBAR');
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

});
