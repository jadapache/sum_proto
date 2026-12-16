import 'fake-indexeddb/auto';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Requerimiento } from '../../domain/models/requerimiento.model';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AtajosService } from '../../../../app/core/atajos/atajos.service';
import { fechaConHora } from '@sahi/common';
import { RequerimientosComponent } from './requerimientos.component';
import { FILTROS_REQ_VACIOS } from '../../domain/filtros-requerimientos';
import { DemoService } from '../../data-access/services/demo.service';
import { RequerimientoContextService } from '../../data-access/services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../data-access/services/requerimiento.service';
import { UsuarioService } from '../../data-access/services/usuario.service';
import { firmarTodas } from '../../data-access/testing/firmas';

const datos = (productoId: number | null, ubicacionId = 1): DatosRequerimiento => ({
  sedeId: ubicacionId === 3 ? 'ICV' : 'HIC', ubicacionId, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId, descripcionNuevo: productoId ? null : 'Insumo nuevo', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
});

describe('Requerimientos › Consultar (WI-032)', () => {
  let reqs: RequerimientoService;
  let usuarios: UsuarioService;
  let ctx: RequerimientoContextService;
  let ids: { aprobado: string; pendiente: string; otraUbicacion: string };
  let abrirPantalla: ReturnType<typeof vi.fn<(formId: string, titulo: string) => void>>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [RequerimientosComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    usuarios = TestBed.inject(UsuarioService);
    ctx = TestBed.inject(RequerimientoContextService);
    ctx.filtrosRequerimientos.set({ ...FILTROS_REQ_VACIOS });
    ctx.pestanaRequerimientos.set('CONSULTAR');
    abrirPantalla = vi.fn<(formId: string, titulo: string) => void>();
    TestBed.inject(AtajosService).conectar({ abrirPantalla, enfocarBusqueda: vi.fn() });
    const a = reqs.crear(datos(1001)); reqs.enviar(a.id);
    await firmarTodas(a.id); // queda Aprobado
    usuarios.cambiar('solicitante');
    const b = reqs.crear(datos(1003)); reqs.enviar(b.id); // Pendiente (nivel 1)
    const c = reqs.crear(datos(1003, 3)); reqs.enviar(c.id); // otro servicio (UCI)
    ids = { aprobado: a.id, pendiente: b.id, otraUbicacion: c.id };
  });

  function montar(): ComponentFixture<RequerimientosComponent> {
    const f = TestBed.createComponent(RequerimientosComponent);
    f.detectChanges();
    return f;
  }
  const el = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;
  const qa = (f: ComponentFixture<unknown>, s: string) => Array.from(el(f).querySelectorAll(s)) as HTMLElement[];
  const q = (f: ComponentFixture<unknown>, s: string) => el(f).querySelector(s) as HTMLElement | null;
  const filas = (f: ComponentFixture<unknown>) => qa(f, '[data-testid="gr-fila"]').length;
  const click = (f: ComponentFixture<unknown>, s: string, i = 0) => { qa(f, s)[i].click(); f.detectChanges(); };
  const textoFila = (f: ComponentFixture<unknown>, i: number) => qa(f, '[data-testid="gr-fila"]')[i].textContent!.replace(/\s+/g, ' ').trim();

  it('título, miga, pestañas (Consultar por defecto) y botón Actualizar', () => {
    const f = montar();
    expect(q(f, '.page-title')!.textContent).toBe('Requerimientos');
    expect(q(f, '.breadcrumbs')!.textContent).toContain('Suministros / Insumos / Requerimientos');
    expect(q(f, '[data-testid="tab-consultar"]')!.getAttribute('aria-selected')).toBe('true');
    expect(q(f, '[data-testid="tab-requerimiento"]')!.getAttribute('aria-selected')).toBe('false');
    expect(q(f, '[data-testid="btn-actualizar"]')).toBeTruthy();
    expect(q(f, '[data-testid="gr-tabla"]')).toBeTruthy();
  });

  it('la pestaña Requerimiento muestra el formulario sin encabezado propio', () => {
    const f = montar();
    click(f, '[data-testid="tab-requerimiento"]');
    expect(q(f, 'app-crear-solicitud')).toBeTruthy();
    expect(q(f, 'app-crear-solicitud .page-header')).toBeNull();
    expect(q(f, '[data-testid="gr-tabla"]')).toBeNull();
    click(f, '[data-testid="tab-consultar"]');
    expect(q(f, '[data-testid="gr-tabla"]')).toBeTruthy();
  });

  it('columnas del tablero: Seleccionar, Id Req., Prioridad, Servicio, Fecha Solicitud, Estado y Acción', () => {
    const f = montar();
    const th = qa(f, '[data-testid="gr-tabla"] thead th').map((e) => e.innerHTML.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/[↕↑↓]/g, '').replace(/\s+/g, ' ').trim());
    expect(th).toEqual(['Seleccionar', 'Id Req.', 'Prioridad', 'Servicio', 'Fecha Solicitud', 'Estado', 'Acción']);
  });

  it('una fila por requerimiento: el solicitante ve su servicio; Compras ve todos (RULE-025)', () => {
    const f = montar();
    expect(filas(f)).toBe(2);
    usuarios.cambiar('compras');
    f.detectChanges();
    expect(filas(f)).toBe(3);
  });

  it('la fecha se muestra con hora y el estado como chip', () => {
    const f = montar();
    const fecha = fechaConHora(reqs.obtener(ids.pendiente).fechaRegistro);
    expect(fecha).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(qa(f, '[data-testid="gr-fila"]').some((e) => e.textContent!.includes(fecha))).toBe(true);
    expect(qa(f, '[data-testid="gr-estado"]').map((e) => e.textContent!.trim()).sort()).toEqual(['Aprobado', 'Pendiente']);
  });

  it('el botón de la fila depende del estado y del rol', () => {
    const f = montar();
    // Servicio solicitante: sin acción en Aprobado ni Pendiente.
    expect(qa(f, '[data-testid="gr-accion"]').every((e) => e.textContent!.includes('Ver expediente'))).toBe(true);
    usuarios.cambiar('coordinacion'); f.detectChanges();
    const aprobado = qa(f, '[data-testid="gr-fila"]').find((e) => e.textContent!.includes('Aprobado'))!;
    expect(aprobado.querySelector('[data-testid="gr-accion"]')!.textContent).toContain('Revisar requerimiento');
    usuarios.cambiar('especialista'); f.detectChanges();
    const pendiente = qa(f, '[data-testid="gr-fila"]').find((e) => e.textContent!.includes('Pendiente'))!;
    expect(pendiente.querySelector('[data-testid="gr-accion"]')!.textContent).toContain('Aprobar');
  });

  it('«Requieren mi acción» cuenta y filtra lo que le toca al rol', () => {
    const f = montar();
    usuarios.cambiar('especialista'); f.detectChanges();
    expect(q(f, '[data-testid="filtro-accion-contador"]')!.textContent).toBe('2'); // b y c esperan su firma (nivel 1)
    expect(filas(f)).toBe(3);
    click(f, '[data-testid="filtro-accion"]');
    expect(filas(f)).toBe(2);
    expect(qa(f, '[data-testid="gr-accion"]').every((e) => e.textContent!.includes('Aprobar'))).toBe(true);
    usuarios.cambiar('coordinacion'); f.detectChanges();
    expect(filas(f)).toBe(1); // el filtro sigue activo: solo el Aprobado por revisar
    expect(q(f, '[data-testid="filtro-accion-contador"]')!.textContent).toBe('1');
  });

  it('WI-041: Bodega cuenta las OC enviadas y «Recibir mercancía» abre Recepción de Compra; Cerrado muestra «Ver expediente»', () => {
    const lista = (reqs as unknown as { _lista: WritableSignal<Requerimiento[]> })._lista;
    lista.update((l) => l.map((r) =>
      r.id === ids.aprobado ? { ...r, etapa: 'OC_ENVIADA', estado: 'ORDEN_COMPRA' } :
      r.id === ids.pendiente ? { ...r, etapa: 'CERRADO', estado: 'CERRADO' } : r) as Requerimiento[]);
    const f = montar();
    usuarios.cambiar('bodega'); f.detectChanges();
    expect(q(f, '[data-testid="filtro-accion-contador"]')!.textContent).toBe('1');
    const enviada = qa(f, '[data-testid="gr-fila"]').find((e) => e.textContent!.includes('Orden de Compra'))!;
    expect(enviada.querySelector('[data-testid="gr-accion"]')!.textContent).toContain('Recibir mercancía');
    for (const u of ['bodega', 'solicitante', 'compras', 'coordinacion']) {
      usuarios.cambiar(u); f.detectChanges();
      const cerrado = qa(f, '[data-testid="gr-fila"]').find((e) => e.textContent!.includes('Cerrado'))!;
      expect(cerrado.querySelector('[data-testid="gr-accion"]')!.textContent, u).toContain('Ver expediente');
    }
    usuarios.cambiar('bodega'); f.detectChanges();
    const fila = qa(f, '[data-testid="gr-fila"]').find((e) => e.textContent!.includes('Orden de Compra'))!;
    (fila.querySelector('[data-testid="gr-accion"]') as HTMLElement).click();
    expect(ctx.recepcionRequerimientoId()).toBe(ids.aprobado);
    expect(abrirPantalla).toHaveBeenCalledWith('mnu_sum_proc_inve_tran', '');
  });

  it('orden por defecto: prioridad y, a igual prioridad, el más antiguo primero', () => {
    usuarios.cambiar('compras');
    const f = montar();
    const numeros = qa(f, '[data-testid="gr-abrir"]').map((e) => e.textContent!.trim());
    expect(numeros).toEqual([reqs.obtener(ids.aprobado).numero, reqs.obtener(ids.pendiente).numero, reqs.obtener(ids.otraUbicacion).numero]);
    expect(q(f, '[data-testid="gr-ord-prioridad"]')!.textContent).toContain('↑'); // D-02
  });

  it('D-03: el filtro Estado lista solo los 9 estados (sin «Cancelada»)', () => {
    const f = montar();
    const opciones = qa(f, '[data-testid="f-estado"] option').map((o) => o.textContent!.trim());
    expect(opciones.length).toBe(10); // «Todos» + 9 estados
    expect(opciones).not.toContain('Cancelada');
  });

  it('Buscar aplica los filtros escritos; Limpiar vuelve al valor por defecto', () => {
    usuarios.cambiar('compras');
    const f = montar();
    const q1 = q(f, '[data-testid="f-q"]') as HTMLInputElement;
    q1.value = reqs.obtener(ids.pendiente).numero; q1.dispatchEvent(new Event('input')); f.detectChanges();
    expect(filas(f)).toBe(3); // aún no aplicado
    click(f, '[data-testid="filtros-buscar"]');
    expect(filas(f)).toBe(1);
    const est = q(f, '[data-testid="f-estado"]') as HTMLSelectElement;
    q1.value = ''; q1.dispatchEvent(new Event('input'));
    est.value = 'APROBADO'; est.dispatchEvent(new Event('change')); f.detectChanges();
    click(f, '[data-testid="filtros-buscar"]');
    expect(filas(f)).toBe(1);
    click(f, '[data-testid="filtros-limpiar"]');
    expect(filas(f)).toBe(3);
    expect(ctx.filtrosRequerimientos()).toEqual(FILTROS_REQ_VACIOS);
  });

  it('el filtro de servicio y el de período (últimos 30 días por defecto) existen', () => {
    usuarios.cambiar('compras');
    const f = montar();
    expect((q(f, '[data-testid="f-periodo"]') as HTMLSelectElement).selectedOptions[0].textContent!.trim()).toBe('Últimos 30 días');
    const srv = q(f, '[data-testid="f-servicio"]') as HTMLSelectElement;
    srv.value = '3'; srv.dispatchEvent(new Event('change')); f.detectChanges();
    click(f, '[data-testid="filtros-buscar"]');
    expect(filas(f)).toBe(1);
  });

  it('los filtros se restauran al volver a la pantalla (contexto compartido)', () => {
    usuarios.cambiar('compras');
    const f1 = montar();
    const est = q(f1, '[data-testid="f-estado"]') as HTMLSelectElement;
    est.value = 'PENDIENTE'; est.dispatchEvent(new Event('change')); f1.detectChanges();
    click(f1, '[data-testid="filtros-buscar"]');
    f1.destroy();
    const f2 = montar();
    expect(filas(f2)).toBe(2);
    expect((q(f2, '[data-testid="f-estado"]') as HTMLSelectElement).value).toBe('PENDIENTE');
  });

  it('clic en el Id abre el expediente en el panel lateral', () => {
    const f = montar();
    click(f, '[data-testid="gr-abrir"]');
    expect(ctx.expedienteAbiertoId()).toBeTruthy();
    expect(q(f, '[data-testid="expediente-drawer"]')).toBeTruthy();
  });

  it('«Ver expediente» abre el panel; «Revisar requerimiento» abre el expediente con la validación de Planeación', () => {
    const f = montar();
    click(f, '[data-testid="gr-accion"]');
    expect(ctx.expedienteAbiertoId()).toBeTruthy();
    ctx.cerrarExpediente();
    usuarios.cambiar('coordinacion'); f.detectChanges();
    const aprobado = qa(f, '[data-testid="gr-fila"]').find((e) => e.textContent!.includes('Aprobado'))!;
    (aprobado.querySelector('[data-testid="gr-accion"]') as HTMLElement).click();
    expect(ctx.expedienteAbiertoId()).toBe(ids.aprobado);
    expect(abrirPantalla).not.toHaveBeenCalled();
  });

  it('«Corregir y reenviar» abre la pestaña Requerimiento con el requerimiento devuelto', async () => {
    usuarios.cambiar('especialista');
    await TestBed.inject((await import('../../data-access/services/aprobacion-flujo.service')).AprobacionFlujoService)
      .decidir(ids.pendiente, 1, 'RECHAZAR', 'Falta la especificación');
    usuarios.cambiar('solicitante');
    const f = montar();
    const devuelto = qa(f, '[data-testid="gr-fila"]').findIndex((e) => e.textContent!.includes('Devuelto'));
    expect(devuelto).toBeGreaterThanOrEqual(0);
    expect(textoFila(f, devuelto)).toContain('Corregir y reenviar');
    click(f, '[data-testid="gr-accion"]', devuelto);
    expect(ctx.pestanaRequerimientos()).toBe('REQUERIMIENTO');
    expect(ctx.edicionId()).toBe(ids.pendiente);
  });

  it('Actualizar relee lo guardado sin error', () => {
    const f = montar();
    click(f, '[data-testid="btn-actualizar"]');
    expect(filas(f)).toBe(2);
  });

  it('sin coincidencias muestra el estado vacío', () => {
    const f = montar();
    ctx.filtrosRequerimientos.set({ ...FILTROS_REQ_VACIOS, q: 'no existe' });
    f.detectChanges();
    expect(q(f, '[data-testid="resultados-vacio"]')!.textContent).toContain('filtros');
  });

  describe('firma y aprobación en lote (WI-034)', () => {
    const escribir = (f: ComponentFixture<unknown>, sel: string, v: string) => {
      const e = q(f, sel) as HTMLInputElement; e.value = v; e.dispatchEvent(new Event('input')); f.detectChanges();
    };
    const esperar = async (f: ComponentFixture<unknown>) => {
      for (let i = 0; i < 100 && !q(f, '[data-testid="resultado-firma"]'); i++) { await new Promise((r) => setTimeout(r, 20)); f.detectChanges(); }
    };
    const filaDe = (f: ComponentFixture<unknown>, texto: string) => qa(f, '[data-testid="gr-fila"]').findIndex((e) => e.textContent!.includes(texto));

    it('Aprobar por fila abre el modal con el requerimiento y el firmante en solo lectura', () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-accion"]', filaDe(f, 'Pendiente'));
      expect(q(f, '[data-testid="firma-modal"]')).toBeTruthy();
      expect(q(f, '[data-testid="firma-filas"]')!.textContent).toContain(reqs.obtener(ids.pendiente).numero);
      expect((q(f, '[data-testid="firma-firmante"]') as HTMLInputElement).readOnly).toBe(true);
      expect((q(f, '[data-testid="firma-firmante"]') as HTMLInputElement).value).toBe('usuario2039 · Especialista');
      expect(abrirPantalla).not.toHaveBeenCalled();
    });

    it('sin contraseña no firma y marca el campo', () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-accion"]', filaDe(f, 'Pendiente'));
      click(f, '[data-testid="firma-confirmar"]');
      expect(q(f, '[data-testid="firma-error-contrasena"]')).toBeTruthy();
      expect(reqs.obtener(ids.pendiente).nivelAprobacionActual).toBe(1);
    });

    it('el campo contraseña se puede mostrar u ocultar', () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-accion"]', filaDe(f, 'Pendiente'));
      const campo = () => q(f, '[data-testid="firma-contrasena"]') as HTMLInputElement;
      expect(campo().type).toBe('password');
      click(f, '[data-testid="firma-ver-contrasena"]');
      expect(campo().type).toBe('text');
      click(f, '[data-testid="firma-ver-contrasena"]');
      expect(campo().type).toBe('password');
    });

    it('Firmar y aprobar pasa el requerimiento al siguiente nivel', async () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-accion"]', filaDe(f, 'Pendiente'));
      escribir(f, '[data-testid="firma-contrasena"]', 'x');
      click(f, '[data-testid="firma-confirmar"]');
      await esperar(f);
      expect(q(f, '[data-testid="firma-modal"]')).toBeNull();
      expect(reqs.obtener(ids.pendiente).nivelAprobacionActual).toBe(2);
      expect(q(f, '[data-testid="resultado-firma"]')!.textContent).toContain('1 de 1 aprobadas');
    });

    it('con selección múltiple la barra informa y las acciones individuales quedan inhabilitadas', () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-seleccionar"]', filaDe(f, 'Pendiente'));
      expect(q(f, '[data-testid="barra-masiva-texto"]')!.textContent).toContain('1 de');
      expect(q(f, '[data-testid="aprobar-seleccionadas"]')).toBeTruthy();
      expect((q(f, '[data-testid="gr-accion"]') as HTMLButtonElement).disabled).toBe(true);
    });

    it('solo se pueden marcar las filas con acción masiva; «Seleccionar todos» no incluye las de «Ver expediente»', () => {
      usuarios.cambiar('especialista');
      const f = montar();
      const cajas = [...f.nativeElement.querySelectorAll('[data-testid="gr-seleccionar"]')] as HTMLInputElement[];
      const habilitadas = cajas.filter((c) => !c.disabled);
      expect(habilitadas.length).toBeGreaterThan(0);
      expect(cajas.length).toBeGreaterThan(habilitadas.length);
      click(f, '[data-testid="gr-seleccionar-todos"]');
      expect(q(f, '[data-testid="barra-masiva-texto"]')!.textContent).toContain(`${habilitadas.length} de ${habilitadas.length}`);
    });

    it('Rechazar seleccionadas exige observación y devuelve el requerimiento', async () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-seleccionar"]', filaDe(f, 'Pendiente'));
      click(f, '[data-testid="rechazar-seleccionadas"]');
      escribir(f, '[data-testid="firma-contrasena"]', 'x');
      click(f, '[data-testid="firma-confirmar"]');
      expect(q(f, '[data-testid="firma-error-observacion"]')).toBeTruthy();
      expect(reqs.obtener(ids.pendiente).etapa).toBe('PENDIENTE_APROBACION');
      escribir(f, '[data-testid="firma-observacion"]', 'Falta especificación');
      click(f, '[data-testid="firma-confirmar"]');
      await esperar(f);
      expect(reqs.obtener(ids.pendiente).estado).toBe('DEVUELTO');
      expect(q(f, '[data-testid="resultado-firma"]')!.textContent).toContain('1 de 1 rechazadas');
    });

    it('una firma fallida se informa sin detener las demás', async () => {
      usuarios.cambiar('especialista');
      const f = montar();
      click(f, '[data-testid="gr-seleccionar"]', filaDe(f, 'Pendiente'));
      click(f, '[data-testid="aprobar-seleccionadas"]');
      // otra bandeja decide el requerimiento antes de firmar
      await TestBed.inject((await import('../../data-access/services/aprobacion-flujo.service')).AprobacionFlujoService).decidir(ids.pendiente, 1, 'APROBAR');
      escribir(f, '[data-testid="firma-contrasena"]', 'x');
      click(f, '[data-testid="firma-confirmar"]');
      await esperar(f);
      expect(q(f, '[data-testid="resultado-firma"]')!.textContent).toContain('0 de 1 aprobadas');
      expect(q(f, '[data-testid="resultado-firma"]')!.classList.contains('rq-resultado--mal')).toBe(true);
    });
  });

  describe('asignación del Jefe de Compras (WI-037)', () => {
    let verificado: string;
    beforeEach(async () => {
      usuarios.cambiar('solicitante');
      const r = reqs.crear(datos(1001)); reqs.enviar(r.id);
      await firmarTodas(r.id);
      usuarios.cambiar('coordinacion');
      const rev = TestBed.inject((await import('../../data-access/services/revision.service')).RevisionService);
      rev.validarInsumo(r.id, 0, { cubre: false });
      rev.confirmarValidacion(r.id);
      verificado = r.id;
      usuarios.cambiar('jefecompras');
    });
    const fila = (f: ComponentFixture<unknown>) => qa(f, '[data-testid="gr-fila"]').findIndex((e) => e.textContent!.includes('Verificado'));
    const esperar = async (f: ComponentFixture<unknown>) => { for (let i = 0; i < 50 && !q(f, '[data-testid="resultado-firma"]'); i++) { await new Promise((r) => setTimeout(r, 10)); f.detectChanges(); } };

    it('el Verificado sin responsable ofrece «Asignar auxiliar» y abre el modal', () => {
      const f = montar();
      expect(textoFila(f, fila(f))).toContain('Asignar auxiliar');
      click(f, '[data-testid="gr-accion"]', fila(f));
      expect(q(f, '[data-testid="asignar-modal"]')).toBeTruthy();
      expect(q(f, '[data-testid="asignar-filas"]')!.textContent).toContain(reqs.obtener(verificado).numero);
      expect(q(f, '[data-testid="asignar-total"]')!.textContent).toContain('1 requerimiento');
      const inp = q(f, '[data-testid="asignar-auxiliar"] [data-testid="sf-input"]') as HTMLInputElement;
      inp.dispatchEvent(new Event('focus')); f.detectChanges();
      const opciones = qa(f, '[data-testid="sf-opcion"]');
      expect(opciones.map((o) => o.textContent)).toEqual([
        expect.stringContaining('Usuario Aux. Compras 1'), expect.stringContaining('Usuario Aux. Compras 2'), expect.stringContaining('Usuario Aux. Compras 3')
      ]);
      expect(opciones[0].textContent).toContain('en gestión');
      inp.value = 'compras 2'; inp.dispatchEvent(new Event('input')); f.detectChanges();
      expect(qa(f, '[data-testid="sf-opcion"]')).toHaveLength(1);
      expect((q(f, '[data-testid="asignar-fecha"]') as HTMLInputElement).value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('sin elegir auxiliar no asigna y lo marca', () => {
      const f = montar();
      click(f, '[data-testid="gr-accion"]', fila(f));
      click(f, '[data-testid="asignar-confirmar"]');
      expect(q(f, '[data-testid="asignar-error"]')).toBeTruthy();
      expect(reqs.obtener(verificado).auxiliarId).toBeFalsy();
    });

    it('Asignar guarda responsable y fecha, sube «en gestión» y aparece en «Mis asignadas» del auxiliar', async () => {
      const f = montar();
      click(f, '[data-testid="gr-accion"]', fila(f));
      const inp = q(f, '[data-testid="asignar-auxiliar"] [data-testid="sf-input"]') as HTMLInputElement;
      inp.dispatchEvent(new Event('focus')); f.detectChanges();
      (q(f, '[data-testid="sf-opcion"]') as HTMLElement).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); f.detectChanges();
      const fecha = q(f, '[data-testid="asignar-fecha"]') as HTMLInputElement;
      fecha.value = '2026-12-02'; fecha.dispatchEvent(new Event('input')); f.detectChanges();
      click(f, '[data-testid="asignar-confirmar"]');
      await esperar(f);
      const r = reqs.obtener(verificado);
      expect(r.auxiliarId).toBe('compras');
      expect(r.fechaAsignacion!.slice(0, 10)).toBe('2026-12-02');
      expect(q(f, '[data-testid="resultado-firma"]')!.textContent).toContain('1 de 1 asignados');
      usuarios.cambiar('compras'); f.detectChanges();
      expect(q(f, '[data-testid="filtro-accion"]')?.textContent ?? el(f).textContent).toContain('Mis asignadas');
      expect(textoFila(f, fila(f))).toContain('Gestionar cotización');
    });

    it('con selección la barra ofrece «Asignar auxiliar» y las acciones individuales se inhabilitan', () => {
      const f = montar();
      click(f, '[data-testid="gr-seleccionar"]', fila(f));
      expect(q(f, '[data-testid="barra-masiva-texto"]')!.textContent).toContain('se asignarán al auxiliar de compras que elijas');
      click(f, '[data-testid="asignar-seleccionadas"]');
      expect(q(f, '[data-testid="asignar-modal"]')).toBeTruthy();
    });

    it('solo el Jefe de Compras asigna (también en el servicio)', () => {
      usuarios.cambiar('compras');
      expect(() => reqs.asignar(verificado, 'compras')).toThrowError(/Jefe de Compras/);
    });
  });
});
