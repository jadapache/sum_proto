import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { generarPdfSimple } from '../../domain/pdf';
import { DemoService } from '../../services/demo.service';
import { ExpedienteService } from '../../services/expediente.service';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { UsuarioService } from '../../services/usuario.service';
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
    await TestBed.inject(DemoService).restablecer();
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

  it('TEST-036: encabezado con actor pendiente (nivel 2 = Jefe del Servicio), etapa y chip de estado', () => {
    const r = reqs.crear(datos(1003));
    reqs.enviar(r.id);
    reqs.aplicar(r.id, 'aprobar', { nivelActual: 1, nivelesActivos: [1, 2] });
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    expect(q('[data-testid="exp-actor"]')!.textContent).toContain('Jefe del Servicio');
    expect(texto()).toContain('Catéter venoso central');
    expect(texto()).toContain('Etapa: Requerimiento');
    expect(q('.chip')!.getAttribute('data-estado')).toBe('PENDIENTE_APROBACION');
  });

  it('línea de tiempo lista los eventos, incluida la cancelación con motivo', () => {
    const r = reqs.crear(datos(1003));
    reqs.enviar(r.id);
    reqs.cancelar(r.id, 'Falta soporte');
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('[data-testid="exp-eventos"] tbody tr').length).toBe(4);
    expect(texto()).toContain('cancelar');
  });

  it('documentos: empty state; solo el actor con acción vigente ve la carga (TEST-035)', () => {
    const r = reqs.crear(datos(1003));
    reqs.enviar(r.id); // pendiente: CDA
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    (q('[data-testid="tab-documentos"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(q('[data-testid="exp-vacio"]')).toBeTruthy();
    for (const [u, ve] of [['solicitante', false], ['compras', false], ['gerencia', false], ['junior', false], ['especialista', true]] as const) {
      usuarios.cambiar(u);
      f.detectChanges();
      expect(!!q('[data-testid="exp-cargar"]'), u).toBe(ve);
    }
    expect(texto()).toContain('máximo 10 MB');
  });

  it('TEST-037: historial de versiones, sin botón Eliminar', async () => {
    const r = reqs.crear(datos(1003));
    reqs.enviar(r.id);
    const { documento } = await exp.agregarDocumento(r.id, { tipo: 'FICHA_TECNICA', titulo: 'Ficha' }, { nombre: 'a.pdf', mime: 'application/pdf', bytes: generarPdfSimple('a', []) });
    await exp.nuevaVersion(documento.id, { nombre: 'b.pdf', mime: 'application/pdf', bytes: generarPdfSimple('b', []) });
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    (q('[data-testid="tab-documentos"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(texto()).toContain('v2');
    (q('[data-testid="btn-historial"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-version"]').length).toBe(2);
    expect(texto().toLowerCase()).not.toContain('eliminar');
    expect(texto().toLowerCase()).not.toContain('borrar');
  });

  it('TEST-044: la carga rechaza JPG y PDF > 10 MB mostrando el error y sin guardar', async () => {
    const r = reqs.crear(datos(1003));
    reqs.enviar(r.id);
    usuarios.cambiar('especialista');
    ctx.abrirExpediente(r.id);
    f.detectChanges();
    f.componentInstance.setPestana('documentos');
    f.componentInstance.tituloNuevo.set('Soporte');
    f.detectChanges();
    const subir = async (file: File) => {
      const input = q('[data-testid="exp-cargar"] input[type="file"]') as HTMLInputElement;
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      await f.componentInstance.cargarDocumento({ target: input } as unknown as Event);
      f.detectChanges();
    };
    await subir(archivo('a.jpg', 'image/jpeg', new Uint8Array([0xff, 0xd8, 0xff, 1, 2])));
    expect(q('[data-testid="exp-error"]')!.textContent).toContain('PDF');
    const grande = new Uint8Array(10_485_760 + 100);
    grande.set(generarPdfSimple('g', []));
    await subir(archivo('g.pdf', 'application/pdf', grande));
    expect(q('[data-testid="exp-error"]')!.textContent).toContain('10 MB');
    expect(exp.documentosDe(r.id)).toHaveLength(0);
    await subir(archivo('ok.pdf'));
    expect(exp.documentosDe(r.id)).toHaveLength(1);
    expect(q('[data-testid="exp-error"]')).toBeNull();
  });

  it('estado terminal: solo lectura (sin carga) y mensaje', () => {
    const r = reqs.crear(datos(1001));
    reqs.cancelar(r.id);
    usuarios.cambiar('compras');
    ctx.abrirExpediente(r.id);
    f.componentInstance.setPestana('documentos');
    f.detectChanges();
    expect(q('[data-testid="exp-cargar"]')).toBeNull();
    expect(texto()).toContain('solo lectura');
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
    expect(q('[data-testid="exp-error"]')!.textContent).toContain('OBSERVACION_REQUERIDA');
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

  it('relacionados: empty state', () => {
    const r = reqs.crear(datos(1003));
    ctx.abrirExpediente(r.id);
    f.componentInstance.setPestana('relacionados');
    f.detectChanges();
    expect(q('[data-testid="exp-relacionados-vacio"]')).toBeTruthy();
  });
});
