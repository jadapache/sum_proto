import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MultiselectDropdownComponent } from './multiselect-dropdown.component';

@Component({
  standalone: true,
  imports: [MultiselectDropdownComponent],
  template: `<app-multiselect-dropdown etiqueta="Tipo" testid="ms" [opciones]="ops" [seleccion]="sel()" (alternar)="alt($event)" /><p id="fuera">x</p>`
})
class Anfitrion {
  ops = [{ id: 'A', nombre: 'Alfa' }, { id: 'B', nombre: 'Beta' }, { id: 'C', nombre: 'Gamma' }];
  sel = signal<string[]>([]);
  alt(id: string) { this.sel.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])); }
}

describe('MultiselectDropdownComponent', () => {
  it('abre y cierra, resume la selección y cierra al hacer clic fuera', () => {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const q = (s: string) => el.querySelector(s) as HTMLElement | null;
    expect(q('[data-testid="ms-resumen"]')!.textContent).toBe('Todos');
    expect(q('[data-testid="ms-panel"]')).toBeNull();
    q('[data-testid="ms"]')!.click(); f.detectChanges();
    expect(q('[data-testid="ms-panel"]')).not.toBeNull();
    q('[data-testid="f-tipo-A"]')!.click(); f.detectChanges();
    expect(q('[data-testid="ms-resumen"]')!.textContent).toBe('Alfa');
    q('[data-testid="f-tipo-B"]')!.click(); q('[data-testid="f-tipo-C"]')!.click(); f.detectChanges();
    expect(q('[data-testid="ms-resumen"]')!.textContent).toBe('3 seleccionados');
    q('#fuera')!.click(); f.detectChanges();
    expect(q('[data-testid="ms-panel"]')).toBeNull();
  });
});
