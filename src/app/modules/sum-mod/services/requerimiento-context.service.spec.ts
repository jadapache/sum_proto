import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FILTROS_VACIOS } from '../domain/bandeja';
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
    expect(ctx.filtrosConsulta()).toEqual(FILTROS_VACIOS);
    expect(ctx.filtrosMis()).toEqual(FILTROS_VACIOS);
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

  it('los filtros de cada bandeja son independientes y se conservan', () => {
    ctx.filtrosConsulta.set({ ...FILTROS_VACIOS, estado: 'EN_REVISION', q: 'guantes' });
    expect(ctx.filtrosMis()).toEqual(FILTROS_VACIOS);
    expect(ctx.filtrosConsulta()).toMatchObject({ estado: 'EN_REVISION', q: 'guantes' });
  });

  it('es un singleton: otra inyección ve el mismo estado', () => {
    ctx.abrirExpediente('x');
    expect(TestBed.inject(RequerimientoContextService).expedienteAbiertoId()).toBe('x');
  });
});
