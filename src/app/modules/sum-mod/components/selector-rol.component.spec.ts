import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { UsuarioService } from '../services/usuario.service';
import { SelectorRolComponent } from './selector-rol.component';

describe('SelectorRolComponent (TASK-006)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SelectorRolComponent] });
    TestBed.inject(UsuarioService).restablecer();
  });

  it('lista un usuario por actor y cambiar el rol actualiza el actor actual', () => {
    const f = TestBed.createComponent(SelectorRolComponent);
    f.detectChanges();
    const sel = f.nativeElement.querySelector('[data-testid="selector-rol"]') as HTMLSelectElement;
    expect(sel.options.length).toBe(7);

    const u = TestBed.inject(UsuarioService);
    expect(u.actor()).toBe('ACT-01');
    sel.value = 'gerencia';
    sel.dispatchEvent(new Event('change'));
    expect(u.actor()).toBe('ACT-04');
  });
});
