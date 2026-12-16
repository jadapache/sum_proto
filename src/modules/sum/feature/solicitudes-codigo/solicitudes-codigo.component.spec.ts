import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CatalogacionService } from '../../data-access/services/catalogacion.service';
import { DemoService } from '../../data-access/services/demo.service';
import { SolicitudCodigoService } from '../../data-access/services/solicitud-codigo.service';
import { UsuarioService } from '../../data-access/services/usuario.service';
import { SolicitudesCodigoComponent } from './solicitudes-codigo.component';

describe('Solicitudes de código (WI-039)', () => {
  let f: ComponentFixture<SolicitudesCodigoComponent>;
  const el = () => f.nativeElement as HTMLElement;
  const q = (s: string) => el().querySelector(s) as HTMLElement | null;
  const qa = (s: string) => [...el().querySelectorAll(s)] as HTMLElement[];
  const render = async () => { f.detectChanges(); await f.whenStable(); f.detectChanges(); };
  const revisarFila = async (i: number) => { qa('[data-testid="gr-accion"]')[i].click(); await render(); };

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [SolicitudesCodigoComponent] });
    await TestBed.inject(DemoService).restablecer();
    TestBed.inject(UsuarioService).cambiar('tablas');
    f = TestBed.createComponent(SolicitudesCodigoComponent);
    await render();
  });

  it('grilla con título, miga, columnas y chips de soportes (rojo si faltan, verde con 4 de 4)', () => {
    expect(el().textContent).toContain('Suministros / Insumos / Solicitudes de código');
    expect(el().textContent).toContain('Solicitudes de creación de código');
    const ths = qa('[data-testid="gr-tabla"] th').map((t) => t.textContent!.replace(/[↕↑↓]/g, '').trim());
    expect(ths).toEqual(['ID', 'Producto nuevo', 'Tipo', 'Proveedor adjudicado', 'Solicitado por', 'Fecha', 'Soportes', 'Acción']);
    const chips = qa('[data-testid="gr-chip"]');
    expect(chips.map((c) => c.textContent!.trim())).toEqual(['3 de 4', '4 de 4', '4 de 4']);
    expect(chips[0].style.color).toBe('rgb(185, 28, 28)');
    expect(chips[1].style.color).toBe('rgb(22, 101, 52)');
    expect(qa('[data-testid="gr-accion"]').map((b) => b.textContent!.trim())).toEqual(['Revisar', 'Revisar', 'Revisar']);
  });

  it('sin los 4 soportes: mensaje rojo y «Crear y activar código» deshabilitado; Cancelar cierra la card', async () => {
    await revisarFila(0);
    expect(q('[data-testid="revisar-codigo"]')).not.toBeNull();
    expect(q('[data-testid="rc-faltan"]')!.textContent).toContain('Faltan soportes: no se puede crear ni activar el código');
    expect((q('[data-testid="rc-crear"]') as HTMLButtonElement).disabled).toBe(true);
    expect(q('[data-testid="rc-falta"]')!.textContent).toContain('Falta el soporte');
    expect(q('.gr-resaltada')).not.toBeNull();
    q('[data-testid="rc-cancelar"]')!.click();
    await render();
    expect(q('[data-testid="revisar-codigo"]')).toBeNull();
  });

  it('«Ver» de un soporte abre el visor con un PDF en blanco', async () => {
    await revisarFila(1);
    q('[data-testid="rc-ver"]')!.click();
    await render();
    expect(q('[data-testid="visor-pdf"]')).toBeTruthy();
    expect(q('[data-testid="visor-pdf"] iframe')).toBeTruthy();
    q('[data-testid="visor-pdf-x"]')!.click();
    await render();
    expect(q('[data-testid="visor-pdf"]')).toBeNull();
  });

  it('con 4 soportes crea y activa solo las sedes marcadas y la solicitud sale de la lista (Creada)', async () => {
    await revisarFila(1);
    expect(q('[data-testid="rc-faltan"]')).toBeNull();
    (q('[data-testid="rc-sede-ICV"]') as HTMLInputElement).click();
    (q('[data-testid="rc-sede-COM"]') as HTMLInputElement).click();
    await render();
    q('[data-testid="rc-crear"]')!.click();
    await render(); await render();
    const cat = TestBed.inject(CatalogacionService);
    expect(cat.sedesDe(cat.productos()[0].id).map((s) => s.sedeId)).toEqual(['HIC', 'IMAP']);
    expect(qa('[data-testid="gr-fila"]')).toHaveLength(2);
  });

  it('Devolver al auxiliar exige observación (rojo) y deja la solicitud Devuelta, solo en consulta', async () => {
    await revisarFila(0);
    q('[data-testid="rc-devolver"]')!.click();
    await render();
    q('[data-testid="devolver-confirmar"]')!.click();
    await render();
    expect(q('[data-testid="devolver-error"]')!.textContent).toContain('obligatoria');
    const ta = q('[data-testid="devolver-observacion"]') as HTMLTextAreaElement;
    ta.value = 'Falta el código UDI'; ta.dispatchEvent(new Event('input'));
    q('[data-testid="devolver-confirmar"]')!.click();
    await render();
    const s = TestBed.inject(SolicitudCodigoService).lista().find((x) => x.numero === '21')!;
    expect(s.estado).toBe('DEVUELTA');
    expect(qa('[data-testid="gr-accion"]').map((b) => b.textContent!.trim())).toContain('Ver');
  });
});
