import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AtajosService } from '../../../../app/core/atajos/atajos.service';
import { estadoDeEtapa } from '../../domain/migracion-estados';
import { CatalogacionService } from '../../data-access/services/catalogacion.service';
import { ComparativoService } from '../../data-access/services/comparativo.service';
import { CotizacionService } from '../../data-access/services/cotizacion.service';
import { DemoService } from '../../data-access/services/demo.service';
import { EnvioOcService } from '../../data-access/services/envio-oc.service';
import { OrdenCompraService } from '../../data-access/services/orden-compra.service';
import { RequerimientoContextService } from '../../data-access/services/requerimiento-context.service';
import { RequerimientoService } from '../../data-access/services/requerimiento.service';
import { TrazabilidadService } from '../../data-access/services/trazabilidad.service';
import { UsuarioService } from '../../data-access/services/usuario.service';
import { firmarTodas } from '../../data-access/testing/firmas';
import { revisarOferta } from '../../data-access/testing/revision-oferta';
import { verificar } from '../../data-access/testing/verificacion';
import { OrdenCompraComponent } from './orden-compra.component';

describe('Orden de compra asistida (WI-040)', () => {
  let f: ComponentFixture<OrdenCompraComponent>;
  let reqs: RequerimientoService, u: UsuarioService, envio: EnvioOcService;
  let id: string;
  const el = () => f.nativeElement as HTMLElement;
  const q = (s: string) => el().querySelector(s) as HTMLElement | null;
  const qa = (s: string) => [...el().querySelectorAll(s)] as HTMLElement[];
  const txt = (s: string) => q(s)?.textContent?.trim() ?? '';
  const render = async () => { f.detectChanges(); await f.whenStable(); f.detectChanges(); };

  /** Catéter venoso central 7 Fr × 10 adjudicado a Insumos Médicos Andinos a $ 216.000 + IVA 19 % (= $ 2.570.400). */
  async function enOrdenCompra(): Promise<string> {
    const cot = TestBed.inject(CotizacionService);
    u.cambiar('solicitante');
    const r = reqs.crear({
      sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
      items: [{ productoId: 1003, presentacionId: 1, cantidad: 10, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
    });
    reqs.enviar(r.id);
    await firmarTodas(r.id);
    u.cambiar('compras');
    verificar(r.id);
    await cot.enviarRfq(r.id, [1]);
    const o = await cot.registrarOferta(r.id, {
      proveedorId: 1, valorUnitario: 216000, ivaPct: 19, descuentoPct: 0, formaPago: 'Crédito 30 días', tiempoEntregaDias: 5, garantia: 'x', validezDias: 5
    });
    cot.cerrarOfertas(r.id);
    revisarOferta(r.id, o.id);
    await TestBed.inject(ComparativoService).seleccionar(r.id, o.id);
    TestBed.inject(CatalogacionService).continuar(r.id);
    return r.id;
  }

  async function montar(): Promise<void> {
    TestBed.inject(RequerimientoContextService).ocRequerimientoId.set(id);
    f = TestBed.createComponent(OrdenCompraComponent);
    await render();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [OrdenCompraComponent] });
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
    envio = TestBed.inject(EnvioOcService); envio.retardoMs = 0;
    id = await enOrdenCompra();
  });

  it('fila de captura: agrega un insumo con cantidad y valor, y se puede quitar', async () => {
    await montar();
    expect(q('[data-testid="oc-agregar"]')).toBeTruthy();
    expect((q('[data-testid="btn-agregar-insumo"]') as HTMLButtonElement).disabled).toBe(true);
    const c = f.componentInstance;
    c.nuevoProducto.set(c.opcAgregables()[0].id as number);
    c.nuevaCantidad.set(2); c.nuevoValor.set(1000);
    f.detectChanges();
    (q('[data-testid="btn-agregar-insumo"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(qa('[data-testid="oc-linea"]')).toHaveLength(2);
    (qa('[data-testid="oc-quitar-insumo"]')[1] as HTMLButtonElement).click();
    f.detectChanges();
    expect(qa('[data-testid="oc-linea"]')).toHaveLength(1);
  });

  it('card heredada del requerimiento con los textos del tablero y moneda es-CO', async () => {
    await montar();
    expect(el().textContent).toContain('Suministros / Procesos / Compras / Orden de compra');
    expect(q('[data-testid="volver-panel"]')).toBeNull();
    expect(txt('[data-testid="oc-solicitud"]')).toBe(reqs.obtener(id).numero);
    expect(txt('[data-testid="oc-codigo"]')).toBe('INS-004412');
    expect(txt('[data-testid="oc-sedes"]')).toBe('Activo en las 4 sedes');
    expect(txt('[data-testid="oc-proveedor"]')).toBe('Insumos Médicos Andinos S.A.S.');
    expect(txt('[data-testid="oc-total"]')).toBe('$ 2.570.400');
    expect(el().textContent).toContain('Selección aprobada');
    expect(el().textContent).toContain('IVA incluido');
    expect(qa('[data-testid="oc-asistida"] th').map((t) => t.textContent!.trim())).toEqual(['Código', 'Producto', 'Cantidad', 'Valor unitario', 'Total', '']);
    expect(qa('[data-testid="oc-linea"] td').map((t) => t.textContent!.trim())).toEqual(['INS-004412', 'Catéter venoso central 7 Fr', '', '$ 257.040', '$ 2.570.400', '']);
    expect((q('[data-testid="oc-in-cantidad"]') as HTMLInputElement).value).toBe('10');
    expect((q('[data-testid="sel-sede"]') as HTMLSelectElement).value).toBe('HIC');
    expect((q('[data-testid="sel-pago"]') as HTMLSelectElement).value).toBe('Crédito 30 días');
    expect(txt('[data-testid="horario"]')).toBe('Lun–Vie 7:00 a.m. – 4:00 p.m.');
    expect(q('[data-testid="oc-envio"]')).toBeNull();
    expect(txt('[data-testid="btn-cancelar"]')).toBe('Cancelar');
    expect(txt('[data-testid="btn-emitir"]')).toBe('Emitir orden de compra');
  });

  it('duplicidad: el modal ofrece «Ver orden existente» (abre la OC 12) o continuar entendiendo la alerta', async () => {
    await montar();
    await f.componentInstance.emitir();
    await render();
    const modal = q('[data-testid="modal-duplicada"]')!;
    expect(modal.textContent).toContain('Ya existe una orden de compra abierta');
    expect(txt('[data-testid="dup-texto"]')).toBe('Hay otra orden abierta para Catéter venoso central 7 Fr. No se puede crear una orden duplicada.');
    expect([...modal.querySelectorAll('th')].map((t) => t.textContent!.trim())).toEqual(['OC previa', 'Proveedor', 'Fecha', 'Pedida', 'Saldo']);
    expect([...modal.querySelectorAll('td')].map((t) => t.textContent!.trim())).toEqual(['12', 'MedEquip del Pacífico S.A.', '2026-11-28', '20', '10']);
    const botones = [...modal.querySelectorAll('button')].map((b) => b.textContent!.trim());
    expect(botones).toEqual(['Entiendo la alerta, continuar', 'Ver orden existente']);
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');

    (modal.querySelector('[data-testid="dup-ver"]') as HTMLElement).click();
    await render();
    expect(q('[data-testid="modal-duplicada"]')).toBeNull();
    expect(txt('[data-testid="oc-numero"]')).toBe('Orden de Compra 12');
    expect(txt('[data-testid="oc-solicitud"]')).toBe('4');
    expect(txt('[data-testid="oc-proveedor"]')).toBe('MedEquip del Pacífico S.A.');
    expect(q('[data-testid="btn-emitir"]')).toBeNull();
    expect(reqs.obtener(id).etapa).toBe('EN_ORDEN_COMPRA');
  });

  it('sin duplicidad: emite, envía el PDF y el requerimiento queda en Orden de Compra', async () => {
    TestBed.inject(OrdenCompraService).registrarRecibido('demo-req-4', 20); // la OC 12 queda sin saldo
    await montar();
    await f.componentInstance.emitir();
    await render();
    expect(q('[data-testid="modal-duplicada"]')).toBeNull();
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
    expect(estadoDeEtapa(reqs.obtener(id).etapa)).toBe('ORDEN_COMPRA');
    // al emitir pasa a «Consultar Orden» con la OC creada filtrada y el aviso del envío
    const ctx = TestBed.inject(RequerimientoContextService);
    expect(ctx.pestanaOrdenes()).toBe('CONSULTAR');
    expect(ctx.filtrosOrdenes().numero).toBe('13');
    expect(ctx.ocConsultaId()).toBeNull();
    expect(envio.envioDe(id)?.estado).toBe('ENVIADO');
    expect(ctx.mensajeOrdenes()).toBe('Orden de compra 13 emitida y enviada al proveedor.');
  });

  it('«Entiendo la alerta, continuar» emite la OC y deja el evento en la bitácora', async () => {
    await montar();
    await f.componentInstance.emitir();
    await render();
    (q('[data-testid="dup-continuar"]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 50)); await render();
    expect(q('[data-testid="modal-duplicada"]')).toBeNull();
    expect(['OC_EMITIDA', 'OC_ENVIADA']).toContain(reqs.obtener(id).etapa);
    expect(TestBed.inject(TrazabilidadService).porRequerimiento(id).some((x) => x.evento === 'reconocerOcExistente')).toBe(true);
    expect(TestBed.inject(RequerimientoContextService).pestanaOrdenes()).toBe('CONSULTAR');
  });

  it('reintento automático: dos fallos y al tercer intento se envía', async () => {
    TestBed.inject(OrdenCompraService).registrarRecibido('demo-req-4', 20);
    envio.inyectarFallos(2);
    await montar();
    await f.componentInstance.emitir();
    await render();
    expect(envio.envioDe(id)).toMatchObject({ estado: 'ENVIADO', intentos: 3 });
    expect(reqs.obtener(id).etapa).toBe('OC_ENVIADA');
  });

  it('solo el Auxiliar de Compras emite: otro rol no ve «Emitir orden de compra»', async () => {
    TestBed.inject(OrdenCompraService).generarBorrador(id);
    u.cambiar('bodega');
    await montar();
    expect(q('[data-testid="oc-asistida"]')).not.toBeNull();
    expect(q('[data-testid="btn-emitir"]')).toBeNull();
  });

  describe('WI-043: desde el menú, OC con o sin requerimiento', () => {
    let svc: OrdenCompraService;
    const elegir = (s: string, v: string) => { const e = q(s) as HTMLSelectElement; e.value = v; e.dispatchEvent(new Event('change')); f.detectChanges(); };
    /** Combo con filtro: se escribe y se pulsa la opción que coincide. */
    const elegirProducto = (id: string) => {
      const p = svc.productosActivos().find((x) => String(x.id) === id)!;
      const texto = p.nombre.slice(0, 6);
      const i = q('[data-testid="sel-producto"] input') as HTMLInputElement;
      i.dispatchEvent(new Event('focus')); i.value = texto; i.dispatchEvent(new Event('input')); f.detectChanges();
      const ops = qa('[data-testid="sf-opcion"]');
      expect(ops.length).toBeGreaterThan(0);
      expect(ops.length).toBeLessThan(svc.productosActivos().length); // el filtro redujo la lista
      const op = ops.find((o) => o.textContent!.includes(p.codigo))!;
      op.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); f.detectChanges();
    };
    const escribir = (s: string, v: string) => { const e = q(s) as HTMLInputElement; e.value = v; e.dispatchEvent(new Event('input')); f.detectChanges(); };
    async function abrirDesdeMenu(): Promise<void> {
      svc = TestBed.inject(OrdenCompraService);
      TestBed.inject(RequerimientoContextService).ocRequerimientoId.set(null);
      f = TestBed.createComponent(OrdenCompraComponent);
      await render();
    }

    it('abre «Sin solicitud» con la card del tablero y ofrece los requerimientos pendientes de OC', async () => {
      await abrirDesdeMenu();
      expect(q('[data-testid="oc-asistida"] h3')!.textContent).toBe('Orden de Compra');
      const sel = q('[data-testid="sel-solicitud"]') as HTMLSelectElement;
      expect(sel.value).toBe('');
      const opciones = [...sel.querySelectorAll('option')].map((o) => o.textContent!.trim());
      expect(opciones[0]).toBe('Sin solicitud');
      expect(opciones).toContain(reqs.obtener(id).numero);
      expect(q('[data-testid="sel-sede"]')).not.toBeNull();
    });

    it('crea una OC sin requerimiento: no cambia el estado de ningún requerimiento', async () => {
      await abrirDesdeMenu();
      const antes = reqs.lista().map((r) => [r.id, r.etapa]);
      elegirProducto('1001');
      elegir('[data-testid="sel-proveedor"]', '1');
      escribir('[data-testid="in-cantidad"]', '5');
      escribir('[data-testid="in-unitario"]', '1000');
      expect(txt('[data-testid="oc-total"]')).toBe('$ 5.950');
      await f.componentInstance.emitir();
      await render();
      const oc = svc.ordenes().at(-1)!;
      expect(oc).toMatchObject({ requerimientoId: null, origen: 'INDEPENDIENTE', productoId: 1001, proveedorId: 1, cantidad: 5, valorTotal: 5950, estado: 'EMITIDA' });
      expect(reqs.lista().map((r) => [r.id, r.etapa])).toEqual(antes);
      // el formulario queda limpio para la siguiente OC
      expect(f.componentInstance.ind()).toEqual({ proveedorId: null, ivaPct: 19, lineas: [{ productoId: null, cantidad: null, valorUnitario: null }] });
      const ctx = TestBed.inject(RequerimientoContextService);
      expect(ctx.pestanaOrdenes()).toBe('CONSULTAR');
      expect(ctx.filtrosOrdenes().numero).toBe(oc.numero);
      expect(ctx.mensajeOrdenes()).toBe(`Orden de compra ${oc.numero} emitida y enviada al proveedor.`);
    });

    it('sin datos no emite y marca en rojo; la duplicidad también bloquea la OC independiente', async () => {
      await abrirDesdeMenu();
      const n = svc.ordenes().length;
      await f.componentInstance.emitir();
      await render();
      expect(q('[data-testid="error-oc"]')).not.toBeNull();
      expect(q('[data-testid="sel-producto"]')!.classList.contains('oc-mal')).toBe(true);
      elegirProducto('1003');
      elegir('[data-testid="sel-proveedor"]', '1');
      escribir('[data-testid="in-cantidad"]', '10');
      escribir('[data-testid="in-unitario"]', '216000');
      await f.componentInstance.emitir();
      await render();
      expect(txt('[data-testid="dup-texto"]')).toBe('Hay otra orden abierta para Catéter venoso central 7 Fr. No se puede crear una orden duplicada.');
      expect(svc.ordenes()).toHaveLength(n);
    });

    it('elegir una Solicitud sigue el flujo del requerimiento (borrador heredado)', async () => {
      await abrirDesdeMenu();
      elegir('[data-testid="sel-solicitud"]', id);
      await render();
      expect((q('[data-testid="sel-solicitud"]') as HTMLSelectElement).value).toBe(id);
      expect(txt('[data-testid="oc-proveedor"]')).toBe('Insumos Médicos Andinos S.A.S.');
      expect(txt('[data-testid="oc-total"]')).toBe('$ 2.570.400');
      expect(svc.ordenDe(id)?.estado).toBe('BORRADOR');
    });
  });
});
