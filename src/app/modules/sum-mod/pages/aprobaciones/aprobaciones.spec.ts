import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionesBase } from '../../shared/aprobaciones/aprobaciones-base';
import { AprobacionService } from '../../services/aprobacion.service';
import { DemoService } from '../../services/demo.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { AprobacionesAprobacionReqComponent, AprobacionesSolicitudComponent } from './aprobaciones.variantes';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'Necesidad', impactoClinico: 'ALTO',
  items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
};

describe('Aprobaciones (TASK-011, UI-L-05, D-014)', () => {
  let reqs: RequerimientoService;
  let u: UsuarioService;
  let id: string;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [AprobacionesSolicitudComponent, AprobacionesAprobacionReqComponent] });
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
  async function firmar(f: ComponentFixture<AprobacionesBase>) {
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-aprobar"]');
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
  }

  it('el Especialista ve la solicitud, aprueba con confirmación modal y pasa al Jefe del Servicio', async () => {
    u.cambiar('especialista');
    const f = montar(AprobacionesSolicitudComponent);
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

  it('la cadena respeta el orden: cada rol solo ve lo que espera su firma', async () => {
    u.cambiar('jefe');
    expect(filas(montar(AprobacionesSolicitudComponent))).toBe(0); // aún firma el Especialista
    for (const [usr, nivel] of [['especialista', 2], ['jefe', 3]] as const) {
      u.cambiar(usr);
      const f = montar(AprobacionesSolicitudComponent);
      expect(filas(f), usr).toBe(1);
      await firmar(f);
      expect(reqs.obtener(id).nivelAprobacionActual, usr).toBe(nivel);
    }
    u.cambiar('gerencia');
    const f = montar(AprobacionesSolicitudComponent);
    await firmar(f);
    expect(reqs.obtener(id)).toMatchObject({ etapa: 'APROBADO', estado: 'APROBADO' });
  });

  it('WI-030: quien puede firmar ve Aprobar y Rechazar; el rechazo exige observación', async () => {
    u.cambiar('especialista');
    const f = montar(AprobacionesSolicitudComponent);
    click(f, '[data-testid="fila-pendiente"]');
    expect(q(f, '[data-testid="btn-aprobar"]')).toBeTruthy();
    expect(q(f, '[data-testid="btn-rechazar"]')).toBeTruthy();
    click(f, '[data-testid="btn-rechazar"]');
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(q(f, '[data-testid="modal-error"]')!.textContent).toContain('observación es obligatoria');
    expect(reqs.obtener(id).etapa).toBe('PENDIENTE_APROBACION');
  });

  it('cancelar el modal no cambia nada', () => {
    u.cambiar('especialista');
    const f = montar(AprobacionesSolicitudComponent);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-aprobar"]');
    click(f, '[data-testid="modal-cancelar"]');
    expect(q(f, '[data-testid="modal-confirmacion"]')).toBeNull();
    expect(reqs.obtener(id).nivelAprobacionActual).toBe(1);
  });

  it('TEST-008: los roles que no firman ven solo lectura, sin botones de decisión', () => {
    for (const usr of ['solicitante', 'compras', 'coordinacion']) {
      u.cambiar(usr);
      const f = montar(AprobacionesSolicitudComponent);
      expect(q(f, '[data-testid="aviso-rol"]'), usr).toBeTruthy();
      if (filas(f)) click(f, '[data-testid="fila-pendiente"]');
      expect(q(f, '[data-testid="btn-aprobar"]'), usr).toBeNull();
    }
  });

  it('TEST-043: Suministros › Aprobar solicitud y Requisiciones › Aprobación muestran lo mismo; decidir en uno lo retira del otro', async () => {
    u.cambiar('especialista');
    const a = montar(AprobacionesSolicitudComponent);
    const b = montar(AprobacionesAprobacionReqComponent);
    expect(filas(a)).toBe(1);
    expect(filas(b)).toBe(1);
    expect(q(b, 'h2')!.textContent).toBe('Aprobación');
    await firmar(a);
    b.detectChanges();
    expect(filas(b)).toBe(0);
  });

  it('el detalle se abre en un panel lateral al elegir la fila y se cierra con Cerrar o sobre el velo', () => {
    u.cambiar('especialista');
    const f = montar(AprobacionesSolicitudComponent);
    expect(q(f, '[data-testid="detalle"]')).toBeNull();
    click(f, '[data-testid="fila-pendiente"]');
    expect(q(f, 'aside.drawer[data-testid="detalle"]')).not.toBeNull();
    click(f, '[data-testid="btn-cerrar-detalle"]');
    expect(q(f, '[data-testid="detalle"]')).toBeNull();
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="velo-detalle"]');
    expect(q(f, '[data-testid="detalle"]')).toBeNull();
  });

  it('aprobación masiva: columna de casillas, marcar todas y aprobar las seleccionadas de una vez', async () => {
    const id2 = reqs.crear(datos).id; reqs.enviar(id2);
    u.cambiar('especialista');
    const f = montar(AprobacionesSolicitudComponent);
    expect(filas(f)).toBe(2);
    expect(f.nativeElement.querySelectorAll('[data-testid="marcar-fila"]')).toHaveLength(2);
    expect(q(f, '[data-testid="barra-masiva"]')).toBeNull();
    click(f, '[data-testid="marcar-todas"]');
    expect(q(f, '[data-testid="barra-masiva"]')!.textContent).toContain('2 solicitudes marcadas');
    expect(q(f, '[data-testid="detalle"]')).toBeNull(); // marcar no abre el panel
    click(f, '[data-testid="btn-aprobar-masivo"]');
    expect(q(f, '[data-testid="modal-confirmacion"]')!.textContent).toContain('Aprobar 2 solicitudes');
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(q(f, '[data-testid="mensaje"]')!.textContent).toContain('2 de 2 solicitudes aprobadas');
    expect(filas(f)).toBe(0);
    expect(reqs.obtener(id).nivelAprobacionActual).not.toBe(1);
  });

  it('sin permiso de firma no hay casillas de aprobación masiva', () => {
    u.cambiar('solicitante');
    const f = montar(AprobacionesSolicitudComponent);
    expect(q(f, '[data-testid="marcar-todas"]')).toBeNull();
  });

  it('ya no existe la pestaña Sobrecosto: Gerencia solo ve las solicitudes pendientes de firma', () => {
    u.cambiar('gerencia');
    const f = montar(AprobacionesSolicitudComponent);
    expect(q(f, '[data-testid="tab-sobrecosto"]')).toBeNull();
  });

  it('el Especialista rechaza con observación: queda Devuelto y sale de la bandeja', async () => {
    u.cambiar('especialista');
    const f = montar(AprobacionesSolicitudComponent);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-rechazar"]');
    const ta = q(f, '[data-testid="modal-observacion"]') as HTMLTextAreaElement;
    ta.value = 'Falta la especificación'; ta.dispatchEvent(new Event('input')); f.detectChanges();
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id)).toMatchObject({ etapa: 'DEVUELTO', estado: 'DEVUELTO' });
    expect(filas(f)).toBe(0);
  });

  it('Gerencia rechaza con observación: queda Rechazado', async () => {
    for (const n of [1, 2]) reqs.aplicar(id, 'aprobar', { nivelActual: n, nivelesActivos: [1, 2, 3] });
    u.cambiar('gerencia');
    const f = montar(AprobacionesSolicitudComponent);
    click(f, '[data-testid="fila-pendiente"]');
    click(f, '[data-testid="btn-rechazar"]');
    const ta = q(f, '[data-testid="modal-observacion"]') as HTMLTextAreaElement;
    ta.value = 'No presupuestado'; ta.dispatchEvent(new Event('input')); f.detectChanges();
    click(f, '[data-testid="modal-confirmar"]');
    await settle(f);
    expect(reqs.obtener(id)).toMatchObject({ etapa: 'RECHAZADO', estado: 'RECHAZADO' });
  });
});
