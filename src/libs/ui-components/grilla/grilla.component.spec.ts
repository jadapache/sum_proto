import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AccionFila, ColumnaGrilla, GrillaComponent } from './grilla.component';

interface Fila { id: string; prio: number; servicio: string; estado: string }
const DATOS: Fila[] = Array.from({ length: 23 }, (_, i) => ({
  id: String(i + 1), prio: (i % 3) + 1, servicio: `S${String(23 - i).padStart(2, '0')}`, estado: i % 2 ? 'APROBADO' : 'PENDIENTE'
}));
const COLUMNAS: ColumnaGrilla<Fila>[] = [
  { clave: 'id', titulo: 'Id\nReq.', tipo: 'enlace', valor: (f) => f.id, orden: (f) => Number(f.id) },
  { clave: 'servicio', titulo: 'Servicio', valor: (f) => f.servicio },
  { clave: 'estado', titulo: 'Estado', tipo: 'estado', valor: (f) => (f.estado === 'APROBADO' ? 'Aprobado' : 'Pendiente'), orden: (f) => f.estado,
    chip: () => ({ fondo: '#dcfce7', texto: '#166534' }) }
];

@Component({
  standalone: true,
  imports: [GrillaComponent],
  template: `<app-grilla titulo="Requerimientos" [columnas]="cols" [filas]="filas()" [idDe]="idDe" [seleccionable]="true"
    [accionDe]="accionDe" [ordenPorDefecto]="porDefecto" (abrir)="abiertos.push($event.id)" (accion)="acciones.push($event.fila.id)">
    <button grilla-barra data-testid="barra-aprobar">Aprobar seleccionadas</button>
  </app-grilla>`
})
class Host {
  cols = COLUMNAS;
  filas = signal<Fila[]>(DATOS);
  idDe = (f: Fila) => f.id;
  accionDe = (f: Fila): AccionFila | null => (f.estado === 'APROBADO' ? { texto: 'Revisar requerimiento' } : null);
  porDefecto = (a: Fila, b: Fila) => b.prio - a.prio || Number(a.id) - Number(b.id);
  abiertos: string[] = [];
  acciones: string[] = [];
}

function montar() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const q = <E extends Element>(s: string) => el.querySelector(s) as E | null;
  const qa = (s: string) => Array.from(el.querySelectorAll(s));
  const click = (s: string, i = 0) => { (qa(s)[i] as HTMLElement).click(); f.detectChanges(); };
  const ids = () => qa('[data-testid="gr-abrir"]').map((e) => e.textContent!.trim());
  return { f, el, q, qa, click, ids };
}

describe('GrillaComponent (WI-031)', () => {
  it('pagina de 10 en 10 con «Mostrando 1–10 de 23» y números de página', () => {
    const { q, qa, click } = montar();
    expect(qa('[data-testid="gr-fila"]')).toHaveLength(10);
    expect(q('[data-testid="resultados-rango"]')!.textContent).toBe('Mostrando 1–10 de 23');
    expect(qa('.tr-num')).toHaveLength(3);
    click('[data-testid="pag-3"]');
    expect(qa('[data-testid="gr-fila"]')).toHaveLength(3);
    expect(q('[data-testid="resultados-rango"]')!.textContent).toBe('Mostrando 21–23 de 23');
  });

  it('orden por defecto (prioridad y antigüedad) y por encabezado asc → desc → defecto', () => {
    const { click, ids } = montar();
    const base = ids();
    expect(base[0]).toBe('3'); // prioridad 3 primero, luego por id
    click('[data-testid="gr-ord-id"]');
    expect(ids()[0]).toBe('1');
    click('[data-testid="gr-ord-id"]');
    expect(ids()[0]).toBe('23');
    click('[data-testid="gr-ord-id"]');
    expect(ids()).toEqual(base);
  });

  it('los encabezados con salto de línea se muestran en dos renglones y la flecha cambia', () => {
    const { q, click } = montar();
    expect(q('[data-testid="gr-ord-id"]')!.innerHTML).toContain('<br');
    expect(q('[data-testid="gr-ord-id"] .gr-flecha')!.textContent).toBe('↕');
    click('[data-testid="gr-ord-id"]');
    expect(q('[data-testid="gr-ord-id"] .gr-flecha')!.textContent).toBe('↑');
  });

  it('el chip de estado usa la etiqueta y el color del estado', () => {
    const { qa } = montar();
    const chip = qa('[data-testid="gr-estado"]').find((e) => e.textContent!.trim() === 'Aprobado') as HTMLElement;
    expect(chip.style.color).toBe('rgb(22, 101, 52)');
  });

  it('la acción solo aparece donde hay acción para el estado', () => {
    const { qa } = montar();
    expect(qa('[data-testid="gr-accion"]').length).toBeLessThan(qa('[data-testid="gr-fila"]').length);
    expect(qa('[data-testid="gr-accion"]')[0].textContent).toContain('Revisar requerimiento');
  });

  it('seleccionar todos actúa sobre todo el resultado, no solo la página; barra y contador aparecen', () => {
    const { q, qa, click } = montar();
    expect(q('[data-testid="gr-barra"]')).toBeNull();
    expect(q('.tr-head__pista')!.textContent).toContain('0 de 23 seleccionadas');
    click('[data-testid="gr-seleccionar-todos"]');
    expect(q('.tr-head__pista')!.textContent).toContain('23 de 23 seleccionadas');
    expect(q('[data-testid="barra-aprobar"]')).toBeTruthy();
    expect(qa('[data-testid="gr-seleccionar"]').every((e) => (e as HTMLInputElement).checked)).toBe(true);
  });

  it('selección parcial: indeterminado y acciones individuales inhabilitadas', () => {
    const { q, qa, click } = montar();
    click('[data-testid="gr-seleccionar"]', 0);
    expect((q('[data-testid="gr-seleccionar-todos"]') as HTMLInputElement).indeterminate).toBe(true);
    expect(q('.tr-head__pista')!.textContent).toContain('1 de 23 seleccionadas');
    expect(qa('[data-testid="gr-accion"]').every((e) => (e as HTMLButtonElement).disabled)).toBe(true);
    click('[data-testid="gr-seleccionar"]', 0);
    expect(qa('[data-testid="gr-accion"]').every((e) => !(e as HTMLButtonElement).disabled)).toBe(true);
  });

  it('un cambio en los datos descarta la selección de filas que ya no están', () => {
    const { f, q, click } = montar();
    click('[data-testid="gr-seleccionar-todos"]');
    f.componentInstance.filas.set(DATOS.slice(0, 5));
    f.detectChanges();
    expect(q('.tr-head__pista')!.textContent).toContain('5 de 5 seleccionadas');
    f.componentInstance.filas.set(DATOS.slice(0, 2));
    f.detectChanges();
    expect(q('.tr-head__pista')!.textContent).toContain('2 de 2 seleccionadas');
  });

  it('sin filas muestra el estado vacío', () => {
    const { f, q } = montar();
    f.componentInstance.filas.set([]);
    f.detectChanges();
    expect(q('[data-testid="resultados-vacio"]')).toBeTruthy();
  });
});
