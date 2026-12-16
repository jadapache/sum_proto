import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { generarPdfSimple } from '../../../data-access/logica-con-servicios/pdf';
import { DemoService } from '../../../data-access/services/demo.service';
import { ExpedienteService } from '../../../data-access/services/expediente.service';
import { RequerimientoContextService } from '../../../data-access/services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../../data-access/services/requerimiento.service';
import { UsuarioService } from '../../../data-access/services/usuario.service';
import { ExpedienteDrawerComponent } from './expediente-drawer.component';

const datos = (productoId: number): DatosRequerimiento => ({
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' }]
});

function archivo(nombre: string, mime = 'application/pdf', bytes = generarPdfSimple('t', ['x'])): File {
  return new File([bytes as BlobPart], nombre, { type: mime });
}

describe('ExpedienteDrawerComponent (TASK-007)', () => {
  let f: ComponentFixture<ExpedienteDrawerComponent>;
  let reqs: RequerimientoService;
  let exp: ExpedienteService;
  let ctx: RequerimientoContextService;
  let usuarios: UsuarioService;
  const q = (s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const texto = () => (f.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ExpedienteDrawerComponent] });
    localStorage.clear();
    await TestBed.inject(DemoService).restablecerConCasos();
    reqs = TestBed.inject(RequerimientoService);
    exp = TestBed.inject(ExpedienteService);
    ctx = TestBed.inject(RequerimientoContextService);
    usuarios = TestBed.inject(UsuarioService);
    f = TestBed.createComponent(ExpedienteDrawerComponent);
    f.detectChanges();
  });

  it('no se muestra si no hay expediente abierto; abrir/cerrar deja la pantalla intacta', () => {
    expect(q('[data-testid="expediente-drawer"]')).toBeNull();
    const r = reqs.crear(datos(1003));
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    expect(q('[data-testid="expediente-drawer"]')).toBeTruthy();
    expect(ctx.seleccionadoId()).toBe(r.id);
    (q('[data-testid="cerrar-expediente"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(q('[data-testid="expediente-drawer"]')).toBeNull();
  });

  const abrir = (id: string) => { ctx.abrirExpediente(id); f.detectChanges(); };
  const qa = (s: string) => Array.from(f.nativeElement.querySelectorAll(s)) as HTMLElement[];
  const etapaActual = () => qa('[data-testid="exp-etapa"]').find((e) => e.classList.contains('actual'))?.textContent?.trim();

  it('D-13: cabecera del tablero (Solicitud Nro., chip, tiempo en la etapa, Ver PDF y Cerrar) sin las secciones anteriores', () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    expect(q('h3')!.textContent).toContain('Solicitud Nro. 3');
    expect(q('[data-testid="exp-estado"]')!.textContent).toContain('Aprobado');
    expect(q('[data-testid="exp-tiempo"]')!.textContent).toMatch(/en esta etapa$/);
    expect(q('[data-testid="exp-ver-pdf"]')!.textContent).toContain('Ver PDF');
    for (const viejo of ['Etapa:', 'Actor pendiente:', 'Línea de tiempo', 'Documentos relacionados', 'BORRADOR →']) expect(texto()).not.toContain(viejo);
  });

  it('D-13: línea de 6 etapas con la actual según el estado y su guía', () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    expect(qa('[data-testid="exp-etapa"]').map((e) => e.textContent!.trim())).toEqual(['Solicitado', 'En Aprobación', 'En Revisión', 'Gestión de Compra', 'OC Enviada', 'Recibido']);
    expect(etapaActual()).toBe('En Revisión');
    expect(qa('[data-testid="exp-etapa"]').filter((e) => e.classList.contains('hecho'))).toHaveLength(3);
    expect(q('[data-testid="guia-etapa"]')!.textContent).toContain('Para pasar a Gestión de Compra:');
    for (const [id, etapa] of [['demo-req-5', 'En Aprobación'], ['demo-req-8', 'Gestión de Compra'], ['demo-req-2', 'Gestión de Compra'], ['demo-req-1', 'Recibido'], ['demo-req-10', 'En Revisión']]) {
      abrir(id);
      expect(etapaActual()).toBe(etapa);
    }
  });

  it('D-13: Detalles Solicitud con servicio, impacto, tipo, prioridad y contactos', () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    const d = q('[data-testid="exp-detalles"]')!.textContent!;
    for (const t of ['Detalles Solicitud', 'Cirugía (HIC)', '2026-12-01', 'ALTO', 'Insumo', 'Crítico', 'Carolina Mejía Duarte', 'Ext. 2300 · jefe.cirugia@hic.org', 'Ext. 2314 · solicitante@hic.org']) {
      expect(d).toContain(t);
    }
  });

  it('D-13: firmas por nivel con usuario y fecha-hora', () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    const firmas = qa('[data-testid="exp-firma"]').map((e) => e.textContent!.replace(/\s+/g, ' ').trim());
    expect(firmas).toHaveLength(3);
    expect(firmas[0]).toContain('Nivel 1 · Especialista');
    expect(firmas[0]).toContain('especialista');
    expect(firmas[0]).toContain('2026-12-01 09:12');
    expect(firmas[1]).toContain('Nivel 2 · Jefe del Servicio');
    expect(firmas[1]).toContain('jefe.cirugia');
    expect(firmas[2]).toContain('Nivel 3 · Gerencia');
    expect(firmas[2]).toContain('2026-12-02 08:05');
    abrir('demo-req-5');
    expect(qa('[data-testid="exp-firma"]')[2].textContent).toContain('Pendiente');
  });

  it('D-13: bitácora en lenguaje natural, más reciente primero', () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    (q('[data-testid="tab-bitacora"]') as HTMLButtonElement).click();
    f.detectChanges();
    const ev = qa('[data-testid="exp-evento"]').map((e) => e.textContent!.replace(/\s+/g, ' ').trim());
    expect(ev[0]).toContain('Gerencia firmó el nivel 3 — pasa a Aprobado');
    expect(ev[0]).toContain('2026-12-02 08:05');
    expect(ev[1]).toContain('Jefe del Servicio firmó el nivel 2');
    expect(ev.some((e) => e.includes('Se modificó la cantidad del ítem 1 (de 2 a 3 unidades) · solicitante'))).toBe(true);
    expect(ev.at(-1)).toContain('Se creó la solicitud · solicitante');
    expect(q('[data-testid="exp-bitacora"]')!.textContent).not.toMatch(/PENDIENTE_APROBACION|BORRADOR/);
  });

  it('D-13: insumos con las columnas del tablero; solo Planeación edita la validación', () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    const cab = q('[data-testid="vp-insumos"]')!.textContent!;
    for (const c of ['Nombre del producto requerido', 'Marca y especificaciones', 'Nombre del paciente', 'Presentación', 'Forma de facturación',
      'Consumo constante', 'Cant. mensual', 'Existencia', 'Producto homólogo', '¿Cubre la necesidad?']) expect(cab).toContain(c);
    expect(cab).toContain('INS-004412');
    expect(cab).toContain('Marta L. Quintero');
    expect(q('[data-testid="vp-homologo-boton"]')!.textContent).toContain('Catéter venoso 7 Fr (otra marca)');
    expect(q('[data-testid="vp-resumen"]')!.textContent).toContain('1 de 2 insumos validados');
    expect(q('[data-testid="vp-confirmar"]')).toBeTruthy();
    for (const u of ['compras', 'gerencia', 'solicitante']) {
      usuarios.cambiar(u);
      f.detectChanges();
      expect(q('[data-testid="vp-confirmar"]')).toBeNull();
      expect(q('[data-testid="vp-cubre-si"]')).toBeNull();
      expect(q('[data-testid="vp-homologo-boton"]')).toBeNull();
    }
  });

  it('Ver PDF abre el visor con el formato de la solicitud', async () => {
    usuarios.cambiar('coordinacion');
    abrir('demo-req-3');
    await f.componentInstance.verPdf();
    f.detectChanges();
    expect(q('[data-testid="exp-visor"]')).toBeTruthy();
  });

  it('RULE-025: el solicitante de otra ubicación no accede', () => {
    const r = reqs.crear({ ...datos(1003), ubicacionId: 3, sedeId: 'ICV' });
    usuarios.cambiar('solicitante'); // ubicación 1
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    expect(q('[data-testid="exp-sin-acceso"]')).toBeTruthy();
  });

  it('D-011: el Servicio cancela una solicitud enviada con motivo; los demás roles no ven la acción', () => {
    const r = reqs.crear(datos(1003));
    reqs.enviar(r.id);
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    (q('[data-testid="exp-btn-cancelar"]') as HTMLButtonElement).click();
    f.detectChanges();
    const aviso = q('[data-testid="exp-error"]')!.textContent ?? '';
    expect(aviso.trim()).not.toBe('');
    expect(aviso).not.toContain('OBSERVACION_REQUERIDA'); // solo el mensaje, sin el código
    const input = q('[data-testid="exp-motivo-cancelar"]') as HTMLInputElement;
    input.value = 'Ya no se requiere';
    input.dispatchEvent(new Event('input'));
    (q('[data-testid="exp-btn-cancelar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(reqs.obtener(r.id).cancelacion?.motivo).toBe('Ya no se requiere');
    expect(q('[data-testid="exp-cancelar"]')).toBeNull();
    usuarios.cambiar('compras');
    f.detectChanges();
    expect(q('[data-testid="exp-cancelar"]')).toBeNull();
  });
});
