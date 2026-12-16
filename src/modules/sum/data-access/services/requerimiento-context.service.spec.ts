import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FILTROS_REQ_VACIOS } from '../../domain/filtros-requerimientos';
import { RequerimientoContextService } from './requerimiento-context.service';

describe('RequerimientoContextService (estado compartido entre pantallas, TEST-045)', () => {
  let ctx: RequerimientoContextService;
  beforeEach(() => {
    TestBed.configureTestingModule({});
    ctx = TestBed.inject(RequerimientoContextService);
  });

  it('arranca sin selección, sin expediente abierto, sin borrador y con filtros vacíos', () => {
    expect(ctx.seleccionadoId()).toBeNull();
    expect(ctx.expedienteAbiertoId()).toBeNull();
    expect(ctx.edicionId()).toBeNull();
    expect(ctx.borradorFormulario()).toBeNull();
    expect(ctx.filtrosRequerimientos()).toEqual(FILTROS_REQ_VACIOS);
    expect(ctx.pestanaRequerimientos()).toBe('CONSULTAR');
  });

  it('abrirExpediente selecciona y abre; cerrar solo cierra el drawer', () => {
    ctx.abrirExpediente('r-1');
    expect(ctx.seleccionadoId()).toBe('r-1');
    expect(ctx.expedienteAbiertoId()).toBe('r-1');
    ctx.cerrarExpediente();
    expect(ctx.expedienteAbiertoId()).toBeNull();
    expect(ctx.seleccionadoId()).toBe('r-1');
  });

  it('solo hay un expediente abierto a la vez', () => {
    ctx.abrirExpediente('a');
    ctx.abrirExpediente('b');
    expect(ctx.expedienteAbiertoId()).toBe('b');
  });

  it('los filtros de Requerimientos se conservan al cambiar de pantalla', () => {
    ctx.filtrosRequerimientos.set({ ...FILTROS_REQ_VACIOS, estado: 'APROBADO', q: 'guantes' });
    expect(ctx.filtrosRequerimientos()).toMatchObject({ estado: 'APROBADO', q: 'guantes' });
  });

  it('es un singleton: otra inyección ve el mismo estado', () => {
    ctx.abrirExpediente('x');
    expect(TestBed.inject(RequerimientoContextService).expedienteAbiertoId()).toBe('x');
  });
});
