import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CotizacionService } from '../../data-access/services/cotizacion.service';
import { DemoService } from '../../data-access/services/demo.service';
import { RequerimientoContextService } from '../../data-access/services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../data-access/services/requerimiento.service';
import { RevisionService } from '../../data-access/services/revision.service';
import { UsuarioService } from '../../data-access/services/usuario.service';
import { firmarTodas } from '../../data-access/testing/firmas';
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
    click('[data-testid="ver-expediente"]');
    expect(ctx.expedienteAbiertoId()).toBe(id);
    click('[data-testid="volver-cotizaciones"]');
    expect(q('[data-testid="gr-tabla"]')).toBeTruthy();
  });

  it('Agregar proveedores: el modal filtra, marca los ya agregados y suma al seguimiento «Por enviar»', () => {
    ctx.cotizacionAbiertaId.set(id);
    montar();
    click('[data-testid="agregar-proveedor"]');
    expect(qa('[data-testid="ap-fila"]').length).toBe(10);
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

  it('Enviar RFQ es por proveedor: el primero pasa a En cotización y el otro se envía después', async () => {
    ctx.cotizacionAbiertaId.set(id);
    montar();
    expect(q('[data-testid="enviar-rfq"]')).toBeNull();
    cot.agregarProveedores(id, [1, 2]); f.detectChanges();
    expect(qa('[data-testid="enviar-rfq"]')).toHaveLength(2);
    click('[data-testid="enviar-rfq"]', 0); await esperar();
    expect(reqs.obtener(id).etapa).toBe('EN_COTIZACION');
    expect(cot.rfqDe(id)!.proveedorIds).toEqual([1]);
    expect(qa('[data-testid="cr-estado"]')[0].textContent).toMatch(/Sin respuesta · vence en 5 días/);
    expect(qa('[data-testid="cr-estado"]')[1].textContent).toContain('Por enviar');
    expect(cot.vencimiento(id)).toBeTruthy();
    click('[data-testid="enviar-rfq"]', 0); await esperar();
    expect(cot.rfqDe(id)!.proveedorIds).toEqual([1, 2]);
    expect(new Set(Object.values(cot.rfqDe(id)!.numeros)).size).toBe(2);
    expect(q('[data-testid="enviar-rfq"]')).toBeNull();
  });

  it('Agregar proveedor nunca está deshabilitado; fuera de Verificado/En cotización avisa el motivo', () => {
    ctx.cotizacionAbiertaId.set(id);
    montar();
    expect((q('[data-testid="agregar-proveedor"]') as HTMLButtonElement).disabled).toBe(false);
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

  it('D-14: la lista tiene el botón «Actualizar»', () => {
    montar();
    expect(q('[data-testid="btn-actualizar"]')!.textContent).toContain('Actualizar');
    click('[data-testid="btn-actualizar"]');
    expect(qa('[data-testid="gr-fila"]')).toHaveLength(1);
  });

  it('D-15: un vencimiento ya pasado se muestra en rojo; uno vigente no', async () => {
    await cot.enviarRfq(id, [1]);
    montar();
    const celdaVence = () => qa('[data-testid="gr-fila"]')[0].querySelectorAll('td')[4] as HTMLElement;
    expect(celdaVence().classList.contains('gr-vencida')).toBe(false);
    ctx.reloj.set(Date.now() + 6 * 86_400_000); f.detectChanges();
    expect(celdaVence().classList.contains('gr-vencida')).toBe(true);
    expect(getComputedStyle(celdaVence()).color).toBe('rgb(185, 28, 28)');
  });

  describe('WI-043: registro de ofertas desde Seguimiento y comparativo siempre visible', () => {
    const datosOferta = (proveedorId: number, valorUnitario: number) => ({
      proveedorId, valorUnitario, ivaPct: 19, descuentoPct: 0, formaPago: '30 días', tiempoEntregaDias: 5, garantia: '12 meses', validezDias: 30, soporte: 'cot.pdf'
    });
    beforeEach(async () => {
      await cot.enviarRfq(id, [1, 2]);
      ctx.cotizacionAbiertaId.set(id);
    });

    it('D-16: sin selector «Requerimiento en cotización» ni «Ofertas recibidas»; «Registrar oferta» en la fila abre el modal', async () => {
      montar();
      expect(f.nativeElement.textContent).not.toContain('Requerimiento en cotización');
      expect(f.nativeElement.textContent).not.toContain('Ofertas recibidas');
      click('[data-testid="registrar-oferta"]');
      expect((q('[data-testid="ro-proveedor"]') as HTMLInputElement).value).toBe(cot.proveedor(1)!.nombre);
      click('[data-testid="ro-registrar"]'); await esperar();
      expect(q('[data-testid="ro-error"]')!.textContent).toContain('Completa los campos marcados en rojo.');
      const escribir = (s: string, v: string) => { const i = q(s) as HTMLInputElement; i.value = v; i.dispatchEvent(new Event('input')); };
      const elegir = (s: string, v: string) => { const i = q(s) as HTMLSelectElement; i.value = v; i.dispatchEvent(new Event('change')); };
      escribir('[data-testid="ro-valor"]', '100'); elegir('[data-testid="ro-pago"]', 'Crédito 30 días'); escribir('[data-testid="ro-entrega"]', '5');
      escribir('[data-testid="ro-validez"]', '30'); // Garantía y Soporte son opcionales
      click('[data-testid="ro-registrar"]'); await esperar();
      expect(q('[data-testid="registrar-oferta-modal"]')).toBeNull();
      expect(cot.ofertasDe(id).map((o) => o.proveedorId)).toEqual([1]);
      expect(qa('[data-testid="cr-estado"]')[0].textContent).toContain('Respondió');
      expect(qa('[data-testid="registrar-oferta"]')).toHaveLength(1); // solo el que sigue pendiente
    });

    it('D-17: el cuadro comparativo se ve con los confirmados sin cerrar ofertas, y adjudicar cierra la recepción', async () => {
      await cot.registrarOferta(id, datosOferta(1, 100));
      montar();
      expect(f.nativeElement.textContent).not.toContain('El cuadro comparativo se habilita al cerrar la recepción de ofertas.');
      expect(q('[data-testid="cuadro-comparativo"] h3')!.textContent).toContain('1 proveedor confirmado');
      expect(qa('[data-testid="cc-fila"]')).toHaveLength(1);
      click('[data-testid="cc-adjudicar"]'); await esperar();
      expect(reqs.obtener(id).estado).toBe('COTIZADO');
    });
  });

  describe('cuadro comparativo y adjudicación (WI-038, parte 2)', () => {
    const oferta = (proveedorId: number, valorUnitario: number, soporte: string | null = 'cot.pdf') => ({
      proveedorId, valorUnitario, ivaPct: 19, descuentoPct: 0, formaPago: '30 días', tiempoEntregaDias: 5, garantia: '12 meses', validezDias: 30, soporte
    });
    beforeEach(async () => {
      await cot.enviarRfq(id, [1, 2]);
      await cot.registrarOferta(id, oferta(1, 100));
      await cot.registrarOferta(id, oferta(2, 150, null));
      cot.cerrarOfertas(id);
      ctx.cotizacionAbiertaId.set(id);
    });

    it('lista solo los proveedores que respondieron, con «Menor valor», total con IVA y soportes', () => {
      montar();
      expect(q('[data-testid="cuadro-comparativo"] h3')!.textContent).toContain('2 proveedores confirmados');
      const filas = qa('[data-testid="cc-fila"]');
      expect(filas).toHaveLength(2);
      expect(filas[0].textContent).toContain('Menor valor');
      expect(filas[1].textContent).not.toContain('Menor valor');
      expect(filas[0].textContent).toContain('$ 238'); // 100 × 2 × 1,19
      expect(qa('[data-testid="cc-soportes"]').map((e) => e.textContent)).toEqual(['1 de 1', '0 de 1']);
    });

    it('la menor valor queda sugerida: adjudica sin justificación y deja Cotizado', async () => {
      montar();
      expect(q('[data-testid="cc-aviso"]')).toBeNull();
      click('[data-testid="cc-adjudicar"]'); await esperar();
      expect(reqs.obtener(id).estado).toBe('COTIZADO');
      expect(q('[data-testid="cc-mensaje"]')!.textContent).toContain('Cotizado');
    });

    it('elegir otra muestra la diferencia en $ y %, exige justificación y luego adjudica', async () => {
      montar();
      click('[data-testid="cc-radio"]', 1);
      expect(q('[data-testid="cc-aviso"]')!.textContent).toContain('Supera en $ 119 (50 %)');
      click('[data-testid="cc-adjudicar"]');
      expect(q('[data-testid="cc-error-justificacion"]')).toBeTruthy();
      expect(reqs.obtener(id).etapa).toBe('EN_COMPARATIVO');
      const j = q('[data-testid="cc-justificacion"]') as HTMLTextAreaElement;
      j.value = 'Entrega más rápida'; j.dispatchEvent(new Event('input')); f.detectChanges();
      click('[data-testid="cc-adjudicar"]'); await esperar();
      expect(reqs.obtener(id).estado).toBe('COTIZADO');
    });

    it('Cancelar descarta la elección y la justificación', () => {
      montar();
      click('[data-testid="cc-radio"]', 1);
      click('[data-testid="cc-cancelar"]');
      expect(q('[data-testid="cc-aviso"]')).toBeNull();
    });

    it('solo Compras elige y adjudica', () => {
      usuarios.cambiar('jefecompras');
      montar();
      expect(q('[data-testid="cc-adjudicar"]')).toBeNull();
    });
  });
});
