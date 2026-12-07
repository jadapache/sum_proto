import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CotizacionService } from '../../services/cotizacion.service';
import { DemoService } from '../../services/demo.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { RevisionService } from '../../services/revision.service';
import { UsuarioService } from '../../services/usuario.service';
import { firmarTodas } from '../../testing/firmas';
import { CotizacionesComponent } from './cotizaciones.component';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId: 1001, descripcionNuevo: null, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
};

describe('Cotizaciones: lista y espacio por requerimiento (WI-038)', () => {
  let usuarios: UsuarioService;
  let reqs: RequerimientoService;
  let cot: CotizacionService;
  let ctx: RequerimientoContextService;
  let id: string;
  let f: ComponentFixture<CotizacionesComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [CotizacionesComponent] });
    await TestBed.inject(DemoService).restablecer();
    usuarios = TestBed.inject(UsuarioService);
    reqs = TestBed.inject(RequerimientoService);
    cot = TestBed.inject(CotizacionService);
    ctx = TestBed.inject(RequerimientoContextService);
    ctx.cotizacionAbiertaId.set(null);
    usuarios.cambiar('solicitante');
    const r = reqs.crear(datos); reqs.enviar(r.id); id = r.id;
    await firmarTodas(id);
    usuarios.cambiar('coordinacion');
    const rev = TestBed.inject(RevisionService);
    rev.validarInsumo(id, 0, { cubre: false });
    rev.confirmarValidacion(id);
    usuarios.cambiar('jefecompras');
    reqs.asignar(id, 'compras');
    usuarios.cambiar('compras');
  });

  const montar = () => { f = TestBed.createComponent(CotizacionesComponent); f.detectChanges(); return f; };
  const q = (s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const qa = (s: string) => Array.from(f.nativeElement.querySelectorAll(s)) as HTMLElement[];
  const click = (s: string, i = 0) => { qa(s)[i].click(); f.detectChanges(); };
  const esperar = async () => { for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 10)); f.detectChanges(); } };

  it('lista los requerimientos por cotizar del auxiliar, sin insumo ni cantidad', () => {
    montar();
    expect(q('[data-testid="gr-tabla"]')!.textContent).not.toContain('Cantidad');
    expect(qa('[data-testid="gr-fila"]')).toHaveLength(1);
    const fila = qa('[data-testid="gr-fila"]')[0].textContent!.replace(/\s+/g, ' ');
    expect(fila).toContain('RFQ sin enviar');
    expect(fila).toContain('Gestionar cotización');
    expect(q('app-filtro-accion')!.textContent).toContain('Mis asignadas');
  });

  it('otro auxiliar no ve requerimientos ajenos', () => {
    usuarios.cambiar('jefecompras');
    montar();
    expect(qa('[data-testid="gr-fila"]')).toHaveLength(1); // el Jefe ve los asignados, sin acción de gestionar
    expect(qa('[data-testid="gr-fila"]')[0].textContent).toContain('Ver expediente');
  });

  it('Gestionar cotización abre el espacio del requerimiento con la miga y «Volver»', () => {
    montar();
    click('[data-testid="gr-accion"]');
    expect(q('[data-testid="cr-miga"]')!.textContent).toContain(`Cotizaciones / Requerimiento ${reqs.obtener(id).numero}`);
    click('[data-testid="volver-cotizaciones"]');
    expect(q('[data-testid="gr-tabla"]')).toBeTruthy();
  });

  it('Agregar proveedores: el modal filtra, marca los ya agregados y suma al seguimiento «Por enviar»', () => {
    ctx.cotizacionAbiertaId.set(id);
    montar();
    click('[data-testid="agregar-proveedor"]');
    expect(qa('[data-testid="ap-fila"]').length).toBe(4);
    const cat = q('[data-testid="ap-categoria"]') as HTMLSelectElement;
    cat.value = 'Reactivos'; cat.dispatchEvent(new Event('change')); f.detectChanges();
    expect(qa('[data-testid="ap-fila"]')).toHaveLength(1);
    click('[data-testid="ap-limpiar"]');
    click('[data-testid="ap-check"]', 0);
    click('[data-testid="ap-check"]', 1);
    expect(q('[data-testid="ap-total"]')!.textContent).toContain('2 proveedores seleccionados');
    click('[data-testid="ap-agregar"]');
    expect(qa('[data-testid="cr-proveedor"]')).toHaveLength(2);
    expect(qa('[data-testid="cr-estado"]')[0].textContent).toContain('Por enviar');
    click('[data-testid="agregar-proveedor"]');
    expect(qa('[data-testid="ap-fila"]')[0].textContent).toContain('Ya agregado');
  });

  it('Enviar RFQ sin proveedores avisa; con proveedores pasa a En cotización y muestra el vencimiento', async () => {
    ctx.cotizacionAbiertaId.set(id);
    montar();
    click('[data-testid="enviar-rfq"]'); await esperar();
    expect(q('[data-testid="cr-mensaje"]')!.textContent).toContain('proveedor');
    cot.agregarProveedores(id, [1, 2]); f.detectChanges();
    click('[data-testid="enviar-rfq"]'); await esperar();
    expect(reqs.obtener(id).etapa).toBe('EN_COTIZACION');
    expect(qa('[data-testid="cr-estado"]')[0].textContent).toMatch(/Sin respuesta · vence en 5 días/);
    expect((q('[data-testid="enviar-rfq"]') as HTMLButtonElement).disabled).toBe(true);
    expect(cot.vencimiento(id)).toBeTruthy();
  });

  it('con la RFQ enviada ofrece recordatorio, y una vencida lo indica', async () => {
    ctx.cotizacionAbiertaId.set(id);
    await cot.enviarRfq(id, [1]);
    montar();
    click('[data-testid="recordatorio"]'); await esperar();
    expect(q('[data-testid="cr-mensaje"]')!.textContent).toContain('Recordatorio enviado');
    const vencida = cot.estadoProveedor(id, 1, Date.now() + 6 * 86_400_000);
    expect(vencida.estado).toBe('VENCIDA');
  });

  it('la lista muestra «n de m recibidas» una vez enviada la RFQ', async () => {
    await cot.enviarRfq(id, [1, 2]);
    montar();
    expect(qa('[data-testid="gr-fila"]')[0].textContent).toContain('0 de 2 recibidas');
  });

  it('solo Compras agrega proveedores (servicio)', () => {
    usuarios.cambiar('jefecompras');
    expect(() => cot.agregarProveedores(id, [1])).toThrowError(/Compras/);
  });
});
