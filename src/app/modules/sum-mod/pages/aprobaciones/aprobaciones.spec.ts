import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionesBase } from '../../shared/aprobaciones/aprobaciones-base';
import { AprobacionService } from '../../services/aprobacion.service';
import { DemoService } from '../../services/demo.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import {
  AprobacionesAprobacionReqComponent, AprobacionesNivel1Component, AprobacionesNivel2Component,
  AprobacionesPreAprobacionComponent, AprobacionesVistoBuenoReqComponent
} from './aprobaciones.variantes';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'Necesidad', impactoClinico: 'ALTO',
  item: { productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }
};

describe('Aprobaciones (TASK-011, UI-L-05)', () => {
  let reqs: RequerimientoService;
  let u: UsuarioService;
  let id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AprobacionesNivel1Component, AprobacionesNivel2Component, AprobacionesVistoBuenoReqComponent, AprobacionesAprobacionReqComponent, AprobacionesPreAprobacionComponent]
    });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    u = TestBed.inject(UsuarioService);
    id = reqs.crear(datos).id;
    reqs.enviar(id);
  });

  function montar<T extends AprobacionesBase>(tipo: new () => T): ComponentFixture<T> {
    const f = TestBed.createComponent(tipo);
    f.detectChanges();
    return f;
  }
  const q = (f: ComponentFixture<unknown>, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const click = (f: ComponentFixture<unknown>, s: string) => { (q(f, s) as HTMLElement).click(); f.detectChanges(); };
  const filas = (f: ComponentFixture<unknown>) => f.nativeElement.querySelectorAll('[data-testid="fila-pendiente"]').length;
  /** Espera a que termine la decisión (incluye el guardado asíncrono del documento en IndexedDB). */
  const settle = async (f: ComponentFixture<AprobacionesBase>) => {
    for (let i = 0; i < 100 && (f.componentInstance.procesando() || i < 2); i++) await new Promise((r) => setTimeout(r, 20));
    f.detectChanges();
  };

  it('CDA ve la solicitud, aprueba con confirmación modal y pasa a nivel 2', async () => {
    u.cambiar('cda');
    const f = montar(AprobacionesNivel1Component);
    expect(filas(f)).toBe(1);
    expect(q(f, '[data-testid="aviso-rol"]')).toBeNull();
    click(f, '[data-testid="fila-pendiente"]');
    expect(q(f, '[data-testid="detalle"]')!.textContent).toContain('Catéter venoso central');
    click(f, '[data-testid="btn-aprobar"]');
    expect(q(f, '[data-testid="modal-confirmacion"]')).toBeTruthy();
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id).nivelAprobacionActual).toBe(2);
    expect(q(f, '[data-testid="mensaje"]')!.textContent).toContain('Aprobar registrado');
    expect(filas(f)).toBe(0);
  });

  it('cancelar el modal no cambia nada', () => {
    u.cambiar('cda');
    const f = montar(AprobacionesNivel1Component);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-aprobar"]');
    click(f, '[data-testid="modal-cancelar"]');
    expect(q(f, '[data-testid="modal-confirmacion"]')).toBeNull();
    expect(reqs.obtener(id).nivelAprobacionActual).toBe(1);
  });

  it('TEST-007: rechazar sin motivo muestra el error y no decide; con motivo → RECHAZADO', async () => {
    u.cambiar('cda');
    const f = montar(AprobacionesNivel1Component);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-rechazar"]');
    click(f, '[data-testid="modal-confirmar"]');
    expect(q(f, '[data-testid="modal-error"]')!.textContent).toContain('obligatoria');
    expect(reqs.obtener(id).estado).toBe('PENDIENTE_APROBACION');
    const ta = q(f, '[data-testid="modal-observacion"]') as HTMLTextAreaElement;
    ta.value = 'No procede'; ta.dispatchEvent(new Event('input')); f.detectChanges();
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id).estado).toBe('RECHAZADO');
  });

  it('devolver deja la solicitud en BORRADOR devuelta', async () => {
    u.cambiar('cda');
    const f = montar(AprobacionesNivel1Component);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-devolver"]');
    const ta = q(f, '[data-testid="modal-observacion"]') as HTMLTextAreaElement;
    ta.value = 'Falta soporte'; ta.dispatchEvent(new Event('input')); f.detectChanges();
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id).devuelto).toBe(true);
  });

  it('TEST-008: otro rol ve solo lectura, sin botones de decisión', () => {
    for (const usr of ['solicitante', 'compras', 'gerencia']) {
      u.cambiar(usr);
      const f = montar(AprobacionesNivel1Component);
      expect(q(f, '[data-testid="aviso-rol"]'), usr).toBeTruthy();
      if (filas(f)) click(f, '[data-testid="fila-pendiente"]');
      expect(q(f, '[data-testid="btn-aprobar"]'), usr).toBeNull();
    }
  });

  it('TEST-043: Suministros › Visto bueno y Requisiciones › Visto Bueno muestran lo mismo; decidir en uno lo retira del otro', async () => {
    u.cambiar('cda');
    const a = montar(AprobacionesNivel1Component);
    const b = montar(AprobacionesVistoBuenoReqComponent);
    expect(filas(a)).toBe(1);
    expect(filas(b)).toBe(1);
    expect(q(b, 'h2')!.textContent).toBe('Visto Bueno');
    click(a, '[data-testid="fila-pendiente"]');
    click(a, '[data-testid="btn-aprobar"]');
    click(a, '[data-testid="modal-confirmar"]');
    await settle(a);
    b.detectChanges();
    expect(filas(b)).toBe(0);
  });

  it('nivel 2 (Gerencia): pestañas Solicitudes y Sobrecosto', async () => {
    u.cambiar('cda');
    reqs.aplicar(id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
    u.cambiar('gerencia');
    const f = montar(AprobacionesNivel2Component);
    expect(q(f, '[data-testid="tab-sobrecosto"]')).toBeTruthy();
    expect(filas(f)).toBe(1);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-aprobar"]');
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id).estado).toBe('APROBADO');
  });

  it('TEST-019 (UI): Gerencia rechaza el sobrecosto desde la pestaña y vuelve a EN_COMPARATIVO', async () => {
    reqs.aplicar(id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
    reqs.aplicar(id, 'aprobar', { nivelActual: 2, nivelesActivos: [1, 2] });
    reqs.aplicar(id, 'enviarRFQ', { rfqValida: true, tipoCompraId: 1 });
    reqs.aplicar(id, 'cerrarRecepcionOfertas', { cantidadOfertas: 2, esInsumoNuevo: false });
    reqs.aplicar(id, 'solicitarSobrecosto', { seleccionEsMenorValor: false, justificacion: 'Calidad' }, undefined, { justificacion: 'Calidad superior' });
    u.cambiar('gerencia');
    const f = montar(AprobacionesNivel2Component);
    click(f, '[data-testid="tab-sobrecosto"]');
    expect(filas(f)).toBe(1);
    click(f, '[data-testid="fila-pendiente"]');
    expect(q(f, '[data-testid="just-sobrecosto"]')!.textContent).toContain('Calidad superior');
    expect(q(f, '[data-testid="btn-devolver"]')).toBeNull();
    click(f, '[data-testid="btn-rechazar"]');
    const ta = q(f, '[data-testid="modal-observacion"]') as HTMLTextAreaElement;
    ta.value = 'Excede'; ta.dispatchEvent(new Event('input')); f.detectChanges();
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id).estado).toBe('EN_COMPARATIVO');
  });

  it('niveles adicionales inactivos muestran "Nivel no activo para insumos médicos"; activos funcionan', () => {
    u.cambiar('direccion');
    let f = montar(AprobacionesPreAprobacionComponent);
    expect(q(f, '[data-testid="nivel-inactivo"]')!.textContent).toContain('Nivel no activo para insumos médicos');
    TestBed.inject(AprobacionService).setActivo(3, true);
    f = montar(AprobacionesPreAprobacionComponent);
    expect(q(f, '[data-testid="nivel-inactivo"]')).toBeNull();
    expect(q(f, '[data-testid="sin-pendientes"]')).toBeTruthy();
  });

  it('Requisiciones › Aprobación comparte nivel 2 con Suministros › Aprobar solicitud', () => {
    reqs.aplicar(id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
    u.cambiar('gerencia');
    expect(filas(montar(AprobacionesAprobacionReqComponent))).toBe(1);
    expect(filas(montar(AprobacionesNivel2Component))).toBe(1);
  });
});
