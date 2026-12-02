import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RequerimientoContextService } from '../../services/requerimiento-context.service';
import { DatosRequerimiento, RequerimientoService } from '../../services/requerimiento.service';
import { DemoService } from '../../services/demo.service';
import { UsuarioService } from '../../services/usuario.service';
import { ExpedienteDrawerComponent } from '../expediente/expediente-drawer.component';
import { GuiaEtapaComponent } from './guia-etapa.component';

const datos: DatosRequerimiento = {
  sedeId: 'HIC', ubicacionId: 1, prioridadId: 1, origen: 'NECESIDAD', justificacion: 'x', impactoClinico: 'ALTO',
  items: [{ productoId: 1003, presentacionId: 1, cantidad: 2, modalidadConsumo: 'PUNTUAL' }]
};

describe('Mensaje guía en el drawer del expediente', () => {
  let reqs: RequerimientoService, u: UsuarioService;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    await TestBed.inject(DemoService).restablecer();
    reqs = TestBed.inject(RequerimientoService); u = TestBed.inject(UsuarioService);
  });

  it('el componente muestra siguiente etapa, opción del menú y de quién es el turno', () => {
    u.cambiar('solicitante');
    const r = reqs.crear(datos);
    const f = TestBed.createComponent(GuiaEtapaComponent);
    f.componentRef.setInput('req', r);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('[data-testid=guia-mensaje]')?.textContent).toContain('Completa los datos');
    expect(el.querySelector('[data-testid=guia-opcion]')?.textContent).toContain('Suministros › Crear solicitud');
    expect(el.querySelector('[data-testid=guia-turno]')?.textContent).toContain('Te corresponde actuar');
    u.cambiar('compras');
    f.detectChanges();
    expect(el.querySelector('[data-testid=guia-turno]')?.textContent).toContain('Corresponde a: Servicio solicitante');
  });

  it('en estado terminal muestra el mensaje de cierre y no la opción de menú', () => {
    u.cambiar('solicitante');
    const r = reqs.cancelar(reqs.crear(datos).id);
    const f = TestBed.createComponent(GuiaEtapaComponent);
    f.componentRef.setInput('req', r);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.guia')?.classList.contains('cierre')).toBe(true);
    expect(el.querySelector('[data-testid=guia-opcion]')).toBeNull();
    expect(el.querySelector('[data-testid=guia-turno]')).toBeNull();
  });

  it('el drawer del expediente incluye la guía del requerimiento abierto', () => {
    u.cambiar('solicitante');
    const r = reqs.crear(datos);
    TestBed.inject(RequerimientoContextService).abrirExpediente(r.id);
    const f = TestBed.createComponent(ExpedienteDrawerComponent);
    f.detectChanges();
    const guia = (f.nativeElement as HTMLElement).querySelector('[data-testid=guia-etapa]');
    expect(guia).not.toBeNull();
    expect(guia?.textContent).toContain('Suministros › Crear solicitud');
  });
});
