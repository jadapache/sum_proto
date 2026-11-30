import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { aplicarFiltros, esMia, FILTROS_VACIOS, pendienteDeMiAccion } from '../../domain/bandeja';
import { DemoService } from '../../services/demo.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
import { MisSolicitudesComponent } from '../mis-solicitudes/mis-solicitudes.component';
import { ConsultaSolicitudesComponent } from './consulta-solicitudes.component';

const datos = (productoId: number | null, ubicacionId = 1): DatosRequerimiento => ({
  sedeId: ubicacionId === 3 ? 'ICV' : 'HIC', ubicacionId, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  item: { productoId, descripcionNuevo: productoId ? null : 'Insumo nuevo', presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }
});

describe('Bandejas de solicitudes (TASK-009)', () => {
  let reqs: RequerimientoService;
  let usuarios: UsuarioService;
  let ctx: RequerimientoContextService;
  let ids: { despacho: string; cda: string; otra: string };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ConsultaSolicitudesComponent, MisSolicitudesComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    usuarios = TestBed.inject(UsuarioService);
    ctx = TestBed.inject(RequerimientoContextService);
    ctx.filtrosConsulta.set({ ...FILTROS_VACIOS });
    ctx.filtrosMis.set({ ...FILTROS_VACIOS });
    const a = reqs.crear(datos(1001)); reqs.enviar(a.id);            // EN_DESPACHO
    const b = reqs.crear(datos(1003)); reqs.enviar(b.id);            // PENDIENTE (CDA, nivel 1)
    const c = reqs.crear(datos(1003, 3)); reqs.enviar(c.id);         // otra ubicación (UCI)
    ids = { despacho: a.id, cda: b.id, otra: c.id };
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
    expect(txt).toContain('Profesional Junior CDA');
    expect(txt).toContain('Bodega/Almacén');
  });

  it('filtros por texto, estado y fechas; el empty state aparece sin coincidencias', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const c = f.componentInstance;
    c.setFiltro({ q: 'guantes' }); f.detectChanges();
    expect(filas(f)).toBe(1);
    c.setFiltro({ q: '', estado: 'PENDIENTE_APROBACION' }); f.detectChanges();
    expect(filas(f)).toBe(1);
    c.setFiltro({ estado: '', desde: '2999-01-01' }); f.detectChanges();
    expect(filas(f)).toBe(0);
    expect(f.nativeElement.querySelector('[data-testid="bandeja-vacia"]').textContent).toContain('filtros');
    c.limpiar(); f.detectChanges();
    expect(filas(f)).toBe(2);
  });

  it('filtro "pendientes de mi acción" depende del rol', () => {
    const f = montar(ConsultaSolicitudesComponent);
    const c = f.componentInstance;
    c.setFiltro({ pendientes: true });
    usuarios.cambiar('cda'); f.detectChanges();
    expect(filas(f)).toBe(2); // CDA: b y c pendientes de nivel 1
    expect(f.nativeElement.querySelectorAll('[data-testid="tag-mia"]').length).toBe(2);
    usuarios.cambiar('bodega'); f.detectChanges();
    expect(filas(f)).toBe(1); // solo el EN_DESPACHO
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
    usuarios.cambiar('cda');
    let f = montar(MisSolicitudesComponent);
    expect(filas(f)).toBe(0); // CDA aún no firmó nada
    reqs.aplicar(ids.cda, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] }); // firma del usuario 'cda'
    f.componentInstance.actualizar(); f.detectChanges();
    expect(filas(f)).toBe(1);
    usuarios.cambiar('solicitante'); f.detectChanges();
    expect(filas(f)).toBe(2); // 2 propias (a y b) visibles por ubicación
    expect(f.nativeElement.querySelector('h2').textContent).toBe('Mis Solicitudes');
  });
});

describe('domain/bandeja', () => {
  it('pendienteDeMiAccion: ACT-01 solo en su ubicación', () => {
    const r = { estado: 'BORRADOR', ubicacionId: 1, nivelAprobacionActual: null } as never;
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
    const l = [{ numero: 'REQ-1', estado: 'BORRADOR', fechaRegistro: '2026-01-05T00:00:00Z' }] as never[];
    expect(aplicarFiltros(l, { ...FILTROS_VACIOS, desde: '2026-01-06' }, () => true, () => '')).toHaveLength(0);
    expect(aplicarFiltros(l, { ...FILTROS_VACIOS, q: 'req-1', estado: 'BORRADOR' }, () => true, () => '')).toHaveLength(1);
  });
});
