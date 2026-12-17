import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DatosRequerimiento, RequerimientoService } from '../../../data-access/services/requerimiento.service';
import { AprobacionFlujoService } from '../../../data-access/services/aprobacion-flujo.service';
import { DemoService } from '../../../data-access/services/demo.service';
import { RevisionService } from '../../../data-access/services/revision.service';
import { UsuarioService } from '../../../data-access/services/usuario.service';
import { ValidacionPlaneacionComponent } from './validacion-planeacion.component';

const datos = (productos: number[]): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: productos.map((p) => ({ productoId: p, descripcionNuevo: null, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' as const, formaFacturacion: 'CONSUMO' as const }))
});

describe('Validación de Planeación (WI-035)', () => {
  let reqs: RequerimientoService;
  let usuarios: UsuarioService;
  let revision: RevisionService;
  let id: string;
  let f: ComponentFixture<ValidacionPlaneacionComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ValidacionPlaneacionComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService);
    usuarios = TestBed.inject(UsuarioService);
    revision = TestBed.inject(RevisionService);
    usuarios.cambiar('solicitante');
    const r = reqs.crear(datos([1003, 1002]));
    reqs.enviar(r.id);
    id = r.id;
    const flujo = TestBed.inject(AprobacionFlujoService);
    for (const [u, n] of [['especialista', 1], ['jefe', 2], ['gerencia', 3]] as const) { usuarios.cambiar(u); await flujo.decidir(id, n, 'APROBAR'); }
    usuarios.cambiar('coordinacion');
  });

  function montar(): ComponentFixture<ValidacionPlaneacionComponent> {
    f = TestBed.createComponent(ValidacionPlaneacionComponent);
    f.componentRef.setInput('req', reqs.obtener(id));
    f.detectChanges();
    return f;
  }
  const q = (s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const qa = (s: string) => Array.from(f.nativeElement.querySelectorAll(s)) as HTMLElement[];

  it('el requerimiento llega Aprobado y Planeación ve sus insumos sin validar', () => {
    expect(reqs.obtener(id).etapa).toBe('APROBADO');
    montar();
    expect(qa('[data-testid="fila-item"]')).toHaveLength(2);
    expect(q('[data-testid="vp-resumen"]')!.textContent).toContain('0 de 2 insumos validados');
  });

  it('con insumos sin validar «Confirmar validación» está deshabilitado y el servicio lo rechaza', () => {
    montar();
    expect((q('[data-testid="vp-confirmar"]') as HTMLButtonElement).disabled).toBe(true);
    expect(() => revision.confirmarValidacion(id)).toThrowError(/Faltan 2 de 2/);
    expect(reqs.obtener(id).etapa).toBe('APROBADO');
  });

  it('todos cubren → Atendido sin compra', () => {
    montar();
    for (const i of [0, 1]) { qa('[data-testid="vp-cubre-si"]')[i].click(); f.detectChanges(); }
    expect(q('[data-testid="vp-resumen"]')!.textContent).toContain('Sí cubre 2');
    q('[data-testid="vp-confirmar"]')!.click(); f.detectChanges();
    expect(reqs.obtener(id).estado).toBe('ATENDIDO_SIN_COMPRA');
  });

  it('si algún insumo no cubre → Verificado', () => {
    montar();
    qa('[data-testid="vp-cubre-si"]')[0].click(); f.detectChanges();
    qa('[data-testid="vp-cubre-no"]')[1].click(); f.detectChanges();
    q('[data-testid="vp-confirmar"]')!.click(); f.detectChanges();
    expect(reqs.obtener(id).estado).toBe('VERIFICADO');
  });

  it('la lupa abre el modal con la consignación separada de las bodegas', () => {
    montar();
    q('[data-testid="vp-lupa"]')!.click(); f.detectChanges();
    expect(q('[data-testid="existencias-modal"]')).toBeTruthy();
    expect(q('[data-testid="existencias-bodegas"]')).toBeTruthy();
    // Catéter (1003, tablero DetalleExistencias): consignación de BioSuministros y Andinos aparte de las bodegas propias.
    expect(q('[data-testid="existencias-consignacion"]')!.textContent).toContain('BioSuministros Colombia Ltda.');
    expect(q('[data-testid="existencias-bodegas"]')!.textContent).toContain('ICV');
    expect(q('[data-testid="existencias-bodegas"]')!.textContent).not.toContain('BioSuministros');
    q('[data-testid="existencias-cerrar"]')!.click(); f.detectChanges();
    expect(q('[data-testid="existencias-modal"]')).toBeNull();
  });

  it('el desplegable de homólogos filtra al escribir y elegir guarda el homólogo', () => {
    montar();
    q('[data-testid="vp-homologo-boton"]')!.click(); f.detectChanges();
    const inp = q('[data-testid="vp-homologo"]') as HTMLInputElement;
    const todos = qa('[data-testid="vp-homologo-opcion"]').length;
    expect(todos).toBeGreaterThan(0);
    expect(q('[data-testid="vp-homologos"]')!.textContent).not.toMatch(/Homólogos de/);
    expect(q('[data-testid="vp-sin-homologo"]')!.textContent).toContain('Sin homólogo');
    const nombre = qa('[data-testid="vp-homologo-opcion"]')[0].getAttribute('data-nombre')!;
    inp.value = nombre.slice(0, 4); inp.dispatchEvent(new Event('input')); f.detectChanges();
    expect(qa('[data-testid="vp-homologo-opcion"]').length).toBeLessThanOrEqual(todos);
    qa('[data-testid="vp-homologo-opcion"]')[0].click(); f.detectChanges();
    expect(revision.insumosDe(id)[0].homologoId).not.toBeNull();
    expect(q('[data-testid="vp-homologo-boton"]')!.textContent).toContain(nombre);
  });

  it('los demás roles ven la validación en solo lectura', () => {
    usuarios.cambiar('compras');
    montar();
    expect(q('[data-testid="vp-confirmar"]')).toBeNull();
    expect(q('[data-testid="vp-cubre-si"]')).toBeNull();
    expect(() => revision.validarInsumo(id, 0, { cubre: true })).toThrowError(/Planeación/);
  });
});
