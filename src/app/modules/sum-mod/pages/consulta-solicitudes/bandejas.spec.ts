import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { aplicarFiltros, esMia, FILTROS_VACIOS, pendienteDeMiAccion } from '../../domain/bandeja';
import { DemoService } from '../../services/demo.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { AprobacionFlujoService } from '../../services/aprobacion-flujo.service';
import { MisSolicitudesComponent } from '../mis-solicitudes/mis-solicitudes.component';
import { ConsultaSolicitudesComponent } from './consulta-solicitudes.component';
import { firmarTodas } from '../../testing/firmas';

const datos = (productoId: number | null, ubicacionId = 1): DatosRequerimiento => ({
  sedeId: ubicacionId === 3 ? 'ICV' : 'HIC', ubicacionId, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId, descripcionNuevo: productoId ? null : 'Insumo nuevo', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
});

describe('Bandejas de solicitudes (TASK-009)', () => {
  let reqs: RequerimientoService;
  let usuarios: UsuarioService;
  let ctx: RequerimientoContextService;
  let ids: { revision: string; cda: string; otra: string };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ConsultaSolicitudesComponent, MisSolicitudesComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    usuarios = TestBed.inject(UsuarioService);
    ctx = TestBed.inject(RequerimientoContextService);
    ctx.filtrosConsulta.set({ ...FILTROS_VACIOS });
    ctx.filtrosMis.set({ ...FILTROS_VACIOS });
    const a = reqs.crear(datos(1001)); reqs.enviar(a.id);            // En Revisión tras las dos firmas
    const flujo = TestBed.inject(AprobacionFlujoService);
    await firmarTodas(a.id);
    usuarios.cambiar('solicitante');
    const b = reqs.crear(datos(1003)); reqs.enviar(b.id);            // PENDIENTE (CDA, nivel 1)
    const c = reqs.crear(datos(1003, 3)); reqs.enviar(c.id);         // otra ubicación (UCI)
    ids = { revision: a.id, cda: b.id, otra: c.id };
  });

  function montar<T>(tipo: new (...a: never[]) => T): ComponentFixture<T> {
    const f = TestBed.createComponent(tipo as never) as ComponentFixture<T>;
    f.detectChanges();
    return f;
  }
  const filas = (f: ComponentFixture<unknown>) => f.nativeElement.querySelectorAll('[data-testid="bandeja-tabla"] tbody tr').length as number;

  it('Consulta: el solicitante ve solo su ubicación; compras ve todas (RULE-025)', () => {
    let f = montar(ConsultaSolicitudesComponent);
    expect(filas(f)).toBe(2);
    usuarios.cambiar('compras');
    f.detectChanges();
    expect(filas(f)).toBe(3);
  });

  it('muestra actor pendiente y días en etapa', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const txt = (f.nativeElement as HTMLElement).textContent!;
    expect(txt).toContain('Coord. Planeación');
    expect(txt).toContain('Especialista');
  });

  it('Solicitudes pendientes: columna de prioridad, orden por encabezado y filtro por tipo de producto', () => {
    usuarios.cambiar('compras');
    const f = montar(ConsultaSolicitudesComponent);
    const el = f.nativeElement as HTMLElement;
    const col = (t: string) => Array.from(el.querySelectorAll(t)).map((e) => e.textContent!.trim());
    expect(col('[data-testid="prioridad"]')).toHaveLength(3);
    expect(col('[data-testid="tipo-producto"]')[0]).toBe('Insumo');
    const numeros = () => Array.from(el.querySelectorAll('[data-testid="abrir-expediente"]')).map((e) => e.textContent!.trim());
    const click = (id: string) => { (el.querySelector(`[data-testid="${id}"]`) as HTMLElement).click(); f.detectChanges(); };
    click('ord-req');
    expect(numeros()).toEqual([...numeros()].sort());
    click('ord-req');
    expect(numeros()).toEqual([...numeros()].sort().reverse());
    click('ord-req');
    expect(el.querySelector('th[aria-sort="ascending"], th[aria-sort="descending"]')).toBeNull();
    const c = f.componentInstance;
    c.setFiltro({ tipos: ['MEDICAMENTO'] }); f.detectChanges();
    expect(filas(f)).toBe(0);
    c.setFiltro({ tipos: ['MEDICAMENTO', 'INSUMO'] }); f.detectChanges();
    expect(filas(f)).toBe(3);
  });

  it('filtros por texto, estado y fechas; el empty state aparece sin coincidencias', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const c = f.componentInstance;
    c.setFiltro({ q: 'guantes' }); f.detectChanges();
    expect(filas(f)).toBe(1);
    c.setFiltro({ q: '', estado: 'PENDIENTE' }); f.detectChanges();
    expect(filas(f)).toBe(1);
    c.setFiltro({ estado: '', desde: '2999-01-01' }); f.detectChanges();
    expect(filas(f)).toBe(0);
    expect(f.nativeElement.querySelector('[data-testid="resultados-vacio"]').textContent).toContain('filtros');
    c.limpiar(); f.detectChanges();
    expect(filas(f)).toBe(2);
  });


  it('los filtros escritos se aplican al pulsar Buscar o Enter, y Limpiar los reinicia (patrón appqas)', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const el = f.nativeElement as HTMLElement;
    const q = el.querySelector('[data-testid="f-q"]') as HTMLInputElement;
    q.value = 'guantes';
    q.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(filas(f)).toBe(2); // aún no aplicado

    (el.querySelector('[data-testid="filtros-buscar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(filas(f)).toBe(1);

    q.value = '';
    q.dispatchEvent(new Event('input'));
    q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    f.detectChanges();
    expect(filas(f)).toBe(2); // Enter aplica

    (el.querySelector('[data-testid="f-estado"]') as HTMLSelectElement).value = 'PENDIENTE';
    (el.querySelector('[data-testid="f-estado"]') as HTMLSelectElement).dispatchEvent(new Event('change'));
    (el.querySelector('[data-testid="filtros-buscar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(filas(f)).toBe(1); // el solicitante ve a y b; solo b está Pendiente
    (el.querySelector('[data-testid="filtros-limpiar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(filas(f)).toBe(2);
  });

  it('el panel de filtros se pliega mostrando cuántos hay activos, y el pie muestra el rango', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.setFiltro({ q: 'guantes' });
    f.detectChanges();
    (el.querySelector('[data-testid="panel-filtros-toggle"]') as HTMLElement).click();
    f.detectChanges();
    expect(el.querySelector('[data-testid="f-q"]')).toBeNull();
    expect(el.querySelector('[data-testid="filtros-activos"]')?.textContent).toContain('1');
    expect(el.querySelector('[data-testid="resultados-rango"]')?.textContent).toContain('Mostrando 1–1 de 1');
  });


  it('pagina los resultados: rango, página siguiente/anterior y tamaño de página', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const el = f.nativeElement as HTMLElement;
    const btn = (t: string) => el.querySelector(`[data-testid="${t}"]`) as HTMLButtonElement;
    const rango = () => el.querySelector('[data-testid="resultados-rango"]')!.textContent;

    expect(rango()).toContain('Mostrando 1–2 de 2');
    expect(btn('pag-anterior').disabled).toBe(true);
    expect(btn('pag-siguiente').disabled).toBe(true);

    f.componentInstance.porPagina.set(1); // una solicitud por página
    f.detectChanges();
    expect(filas(f)).toBe(1);
    expect(rango()).toContain('Mostrando 1–1 de 2');
    expect(btn('pag-siguiente').disabled).toBe(false);
    btn('pag-siguiente').click();
    f.detectChanges();
    expect(rango()).toContain('Mostrando 2–2 de 2');
    expect(btn('pag-siguiente').disabled).toBe(true);
    btn('pag-anterior').click();
    f.detectChanges();
    expect(rango()).toContain('Mostrando 1–1 de 2');

    const sel = el.querySelector('[data-testid="por-pagina"]') as HTMLSelectElement;
    sel.value = '50';
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(filas(f)).toBe(2);
  });

  it('filtro "pendientes de mi acción" depende del rol', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const c = f.componentInstance;
    c.setFiltro({ pendientes: true });
    usuarios.cambiar('coordinacion'); f.detectChanges();
    expect(filas(f)).toBe(1); // Planeación: solo la solicitud Aprobada (por validar)
    expect(f.nativeElement.querySelectorAll('[data-testid="tag-mia"]').length).toBe(1);
    usuarios.cambiar('especialista'); f.detectChanges();
    expect(filas(f)).toBe(2); // Especialista: b y c esperan su firma (nivel 1)
    usuarios.cambiar('bodega'); f.detectChanges();
    expect(filas(f)).toBe(0); // Bodega ya no despacha: solo recibe mercancía de OC enviada
    usuarios.cambiar('gerencia'); f.detectChanges();
    expect(filas(f)).toBe(0);
  });

  it('el filtro se restaura al volver a la pantalla (estado en servicio root)', () => {
    const f1 = montar(ConsultaSolicitudesComponent);
    f1.componentInstance.setFiltro({ q: 'catéter' });
    f1.destroy();
    const f2 = montar(ConsultaSolicitudesComponent);
    expect(f2.componentInstance.filtros.q).toBe('catéter');
  });

  it('clic en REQ-ID abre el expediente en el drawer', () => {
    const f = montar(ConsultaSolicitudesComponent);
    (f.nativeElement.querySelector('[data-testid="abrir-expediente"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(ctx.expedienteAbiertoId()).toBeTruthy();
    expect(f.nativeElement.querySelector('[data-testid="expediente-drawer"]')).toBeTruthy();
  });

  it('Actualizar relee el almacenamiento sin error', () => {
    const f = montar(ConsultaSolicitudesComponent);
    (f.nativeElement.querySelector('[data-testid="btn-actualizar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.nativeElement.querySelector('[data-testid="bandeja-error"]')).toBeNull();
    expect(filas(f)).toBe(2);
  });

  it('Mis Solicitudes: propias como solicitante y como firmante', () => {
    usuarios.cambiar('especialista');
    let f = montar(MisSolicitudesComponent);
    expect(filas(f)).toBe(1); // firmó solo la solicitud de la preparación (a)
    reqs.aplicar(ids.cda, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] }); // firma del usuario 'especialista'
    f.componentInstance.actualizar(); f.detectChanges();
    expect(filas(f)).toBe(2);
    usuarios.cambiar('solicitante'); f.detectChanges();
    expect(filas(f)).toBe(2); // 2 propias (a y b) visibles por ubicación
    expect(f.nativeElement.querySelector('h2').textContent).toBe('Mis Solicitudes');
  });
});

describe('domain/bandeja', () => {
  it('pendienteDeMiAccion: ACT-01 solo en su ubicación', () => {
    const r = { estado: 'PENDIENTE', etapa: 'BORRADOR', cancelacion: null, ubicacionId: 1, nivelAprobacionActual: null } as never;
    expect(pendienteDeMiAccion(r, 'ACT-01', 1)).toBe(true);
    expect(pendienteDeMiAccion(r, 'ACT-01', 3)).toBe(false);
    expect(pendienteDeMiAccion(r, 'ACT-05', null)).toBe(false);
  });
  it('esMia reconoce firmantes', () => {
    const r = { id: 'x', solicitanteUsuario: 'a' } as never;
    expect(esMia(r, 'b', [{ requerimientoId: 'x', usuario: 'b', evento: 'devolver' } as never])).toBe(true);
    expect(esMia(r, 'b', [{ requerimientoId: 'x', usuario: 'b', evento: 'enviar' } as never])).toBe(false);
  });
  it('aplicarFiltros combina criterios', () => {
    const l = [{ numero: 'REQ-1', estado: 'PENDIENTE', etapa: 'BORRADOR', cancelacion: null, fechaRegistro: '2026-01-05T00:00:00Z' }] as never[];
    expect(aplicarFiltros(l, { ...FILTROS_VACIOS, desde: '2026-01-06' }, () => true, () => '')).toHaveLength(0);
    expect(aplicarFiltros(l, { ...FILTROS_VACIOS, q: 'req-1', estado: 'PENDIENTE' }, () => true, () => '')).toHaveLength(1);
  });
});
