import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionFlujoService } from '../../services/aprobacion-flujo.service';
import { CorreoOutboxService } from '../../services/correo-outbox.service';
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

  /** Crea y firma otra solicitud con la prioridad y el tipo de producto dados (queda en revisión). */
  async function otra(prioridadId: number, tipoProducto: 'INSUMO' | 'MEDICAMENTO' | 'REACTIVO' = 'INSUMO'): Promise<string> {
    u.cambiar('solicitante');
    const productoId = tipoProducto === 'MEDICAMENTO' ? 2001 : tipoProducto === 'REACTIVO' ? 4001 : 1003;
    const i = reqs.crear({ ...datos, prioridadId, tipoProducto, items: [{ ...datos.items[0], productoId }] }).id;
    reqs.enviar(i);
    await firmarTodas(i);
    u.cambiar('compras');
    return i;
  }
  const numeros = (f: ComponentFixture<unknown>) =>
    [...f.nativeElement.querySelectorAll('[data-testid="fila-revision"] button.link')].map((b) => (b as HTMLElement).textContent!.trim());

  it('muestra la prioridad y ordena por defecto: Crítico, Alto, Medio, Bajo', async () => {
    const bajo = await otra(7), critico = await otra(5), medio = await otra(9);
    const f = montar();
    const num = (i: string) => reqs.obtener(i).numero;
    // id (prioridad 1 = «Antes de 6 Horas» → Alto) más los tres creados arriba
    expect(numeros(f)).toEqual([num(critico), num(id), num(medio), num(bajo)]);
    expect([...f.nativeElement.querySelectorAll('[data-testid="prioridad"]')].map((e) => (e as HTMLElement).textContent!.trim()))
      .toEqual(['Crítico', 'Alto', 'Medio', 'Bajo']);
  });

  it('el encabezado ordena: primer clic asc, segundo desc, tercero vuelve al orden por prioridad', async () => {
    const critico = await otra(5);
    const f = montar();
    const num = (i: string) => reqs.obtener(i).numero;
    click(f, '[data-testid="ord-solicitud"]');
    expect(numeros(f)).toEqual([num(id), num(critico)]);
    click(f, '[data-testid="ord-solicitud"]');
    expect(numeros(f)).toEqual([num(critico), num(id)]);
    click(f, '[data-testid="ord-solicitud"]');
    expect(numeros(f)).toEqual([num(critico), num(id)]); // prioridad: Crítico primero
    click(f, '[data-testid="ord-prioridad"]');
    expect(numeros(f)).toEqual([num(id), num(critico)]); // asc → desc invierte
  });

  it('filtra por tipo de producto con selección múltiple', async () => {
    const med = await otra(9, 'MEDICAMENTO'), rea = await otra(9, 'REACTIVO');
    const f = montar();
    const num = (i: string) => reqs.obtener(i).numero;
    expect(numeros(f)).toHaveLength(3);
    expect(q(f, '[data-testid="f-tipo-MEDICAMENTO"]')).toBeNull(); // desplegable cerrado
    click(f, '[data-testid="f-tipos"]');
    click(f, '[data-testid="f-tipo-MEDICAMENTO"]');
    click(f, '[data-testid="f-tipo-REACTIVO"]');
    (q(f, 'app-panel-filtros button.pri, app-panel-filtros button[type="submit"], app-panel-filtros .btn-buscar') as HTMLElement | null)?.click();
    f.componentInstance.vista.buscar();
    f.detectChanges();
    expect(q(f, '[data-testid="ms-resumen"]')!.textContent).toBe('Medicamento, Reactivo');
    expect(numeros(f).sort()).toEqual([num(med), num(rea)].sort());
  });

  it('lista las solicitudes En Revisión y muestra el detalle al elegir una', () => {
    const f = montar();
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-revision"]').length).toBe(1);
    expect(q(f, '[data-testid="detalle-revision"]')).toBeNull();
    click(f, '[data-testid="fila-revision"]');
    expect(q(f, '[data-testid="detalle-revision"]')).toBeTruthy();
    expect(q(f, '[data-testid="celda-EXISTENCIA-0"]')!.textContent).toContain('Pendiente');
  });

  it('recorre existencias: validan Compras y Coordinación y cierra en Recibido, sin confirmación por otro medio', () => {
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
    expect(q(f, '[data-testid="sel-medio"]')).toBeNull();
    expect(q(f, '[data-testid="btn-confirmar-servicio"]')).toBeNull();
    click(f, '[data-testid="btn-cerrar-existencia"]');
    expect(reqs.obtener(id).etapa).toBe('ATENDIDO');
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-revision"]').length).toBe(0);
  });

  it('aviso al solicitante: el correo se envía solo al pulsar el botón, al correo registrado en la requisición', async () => {
    u.cambiar('solicitante');
    const conCorreo = reqs.crear({ ...datos, contactos: { jefeNombre: 'Julio Florez', jefeCelular: '3134231122', jefeCorreo: 'julioflorez@fcv.org', solicitanteNombre: 'Ana Ruiz', solicitanteCelular: '3001112233', solicitanteCorreo: 'ana.ruiz@fcv.org' } });
    reqs.enviar(conCorreo.id);
    await firmarTodas(conCorreo.id);
    const outbox = TestBed.inject(CorreoOutboxService);
    const base = outbox.correos().length; // correos automáticos previos del flujo de firmas
    const f = montar();
    u.cambiar('compras'); f.detectChanges();
    const fila = [...f.nativeElement.querySelectorAll('[data-testid="fila-revision"]')].find((e) => (e as HTMLElement).textContent!.includes(conCorreo.numero)) as HTMLElement;
    fila.click(); f.detectChanges();
    expect(q(f, '[data-testid="correo-solicitante"]')!.textContent).toBe('ana.ruiz@fcv.org');
    expect(outbox.correos()).toHaveLength(base); // abrir la solicitud no envía nada
    click(f, '[data-testid="btn-enviar-correo"]');
    expect(outbox.correos()).toHaveLength(base + 1);
    expect(outbox.correos().at(-1)).toMatchObject({ destinatario: 'ana.ruiz@fcv.org', requerimientoId: conCorreo.id });
    expect(q(f, '[data-testid="mensaje"]')!.textContent).toContain('ana.ruiz@fcv.org');
  });

  it('aviso al solicitante: sin correo registrado no hay botón de envío', () => {
    const f = montar();
    click(f, '[data-testid="fila-revision"]');
    expect(q(f, '[data-testid="sin-correo"]')).toBeTruthy();
    expect(q(f, '[data-testid="btn-enviar-correo"]')).toBeNull();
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
