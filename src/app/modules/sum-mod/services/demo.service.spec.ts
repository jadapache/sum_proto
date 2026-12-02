import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AprobacionService } from './aprobacion.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { DemoService } from './demo.service';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { RequerimientoService } from './requerimiento.service';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

describe('DemoService (Restablecer datos de demo, D-002)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('limpia requerimientos, trazabilidad, expediente, inventario, outbox y configuración, y vuelve al rol inicial', async () => {
    const reqs = TestBed.inject(RequerimientoService), traza = TestBed.inject(TrazabilidadService);
    const exp = TestBed.inject(ExpedienteService), inv = TestBed.inject(InventarioService);
    const outbox = TestBed.inject(CorreoOutboxService), apr = TestBed.inject(AprobacionService), u = TestBed.inject(UsuarioService);

    const r = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1001, presentacionId: 1, cantidad: 1, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    });
    await exp.registrarDocumentoSistema(r.id, { tipo: 'PRUEBA', titulo: 'Doc' }, ['linea']);
    inv.registrarMovimiento({ productoId: 1001, bodegaId: 'CSH-ALM', delta: -1, motivo: 'DESPACHO', requerimientoId: r.id, usuario: 'u' });
    outbox.encolar({ requerimientoId: r.id, destinatario: 'a@b.c', asunto: 's', cuerpo: 'c' });
    u.cambiar('compras');
    expect(reqs.lista()).toHaveLength(1);

    await TestBed.inject(DemoService).restablecer();

    expect(reqs.lista()).toEqual([]);
    expect(traza.eventos()).toEqual([]);
    expect(exp.documentos()).toEqual([]);
    expect(exp.versiones()).toEqual([]);
    expect(inv.movimientos()).toEqual([]);
    expect(inv.existenciaTotal(1001, 'HIC')).toBe(500);
    expect(outbox.correos()).toEqual([]);
    expect(apr.nivelesActivos()).toEqual([1, 2, 3, 4]);
    expect(u.actor()).toBe('ACT-01');
  });

  it('borra también el almacenamiento local de los datos de demo', async () => {
    const reqs = TestBed.inject(RequerimientoService);
    reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1001, presentacionId: 1, cantidad: 1, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    });
    expect(localStorage.getItem('sum.requerimientos.v1')).not.toBeNull();
    await TestBed.inject(DemoService).restablecer();
    expect(JSON.parse(localStorage.getItem('sum.requerimientos.v1') ?? '[]')).toEqual([]);
    expect(localStorage.getItem('sum.usuarioActual.v1')).toBeNull();
  });

  it('reinicia la numeración de REQ-ID', async () => {
    const reqs = TestBed.inject(RequerimientoService);
    const datos = {
      sedeId: 'HIC' as const, ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD' as const, justificacion: 'x', impactoClinico: 'ALTO' as const,
      items: [{ productoId: 1001, presentacionId: 1, cantidad: 1, modalidadConsumo: 'PUNTUAL' as const, formaFacturacion: 'CONSUMO' as const }]
    };
    reqs.crear(datos);
    await TestBed.inject(DemoService).restablecer();
    expect(reqs.crear(datos).numero).toMatch(/^REQ-\d{4}-00001$/);
  });

  it('es idempotente: restablecer dos veces no falla', async () => {
    const demo = TestBed.inject(DemoService);
    await demo.restablecer();
    await expect(demo.restablecer()).resolves.toBeUndefined();
  });
});
