import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { USUARIOS } from '../data/seed.mock';
import { UsuarioService } from './usuario.service';

describe('UsuarioService (rol simulado)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
  });

  it('arranca con el Servicio solicitante', () => {
    const u = TestBed.inject(UsuarioService);
    expect(u.actual().usuario).toBe(USUARIOS[0].usuario);
    expect(u.actor()).toBe('ACT-01');
  });

  it('hay un usuario demo por actor y los tres auxiliares de Compras de los tableros, sin auxiliar genérico (WI-043)', () => {
    const u = TestBed.inject(UsuarioService);
    expect(u.usuarios.map((x) => x.actor)).toEqual(['ACT-01', 'ACT-02', 'ACT-04', 'ACT-05', 'ACT-05', 'ACT-05', 'ACT-11', 'ACT-12', 'ACT-13', 'ACT-15', 'ACT-16']);
    expect(u.usuarios.filter((x) => x.actor === 'ACT-05').map((x) => x.nombre))
      .toEqual(['Usuario Aux. Compras 1', 'Usuario Aux. Compras 2', 'Usuario Aux. Compras 3']);
    expect(u.usuarios.some((x) => x.nombre === 'Auxiliar de Compras')).toBe(false);
  });

  it('cambiar actualiza el actor y el usuario actual', () => {
    const u = TestBed.inject(UsuarioService);
    u.cambiar('compras');
    expect(u.actual().usuario).toBe('compras');
    expect(u.actor()).toBe('ACT-05');
  });

  it('un usuario desconocido se ignora', () => {
    const u = TestBed.inject(UsuarioService);
    u.cambiar('compras');
    u.cambiar('no-existe');
    expect(u.actor()).toBe('ACT-05');
  });

  it('el rol elegido sobrevive a una recarga (persistencia local)', () => {
    TestBed.inject(UsuarioService).cambiar('gerencia');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-04');
  });

  it('restablecer vuelve al Servicio solicitante y borra lo guardado', () => {
    const u = TestBed.inject(UsuarioService);
    u.cambiar('bodega');
    u.restablecer();
    expect(u.actor()).toBe('ACT-01');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(UsuarioService).actor()).toBe('ACT-01');
  });

  it('solo el servicio solicitante y su jefe tienen ubicación asignada (RULE-025)', () => {
    const u = TestBed.inject(UsuarioService);
    expect(u.usuarios.find((x) => x.actor === 'ACT-01')?.ubicacionId).not.toBeNull();
    expect(u.usuarios.filter((x) => x.actor !== 'ACT-01' && x.actor !== 'ACT-13').every((x) => x.ubicacionId === null)).toBe(true); // el Jefe del Servicio también ve solo su ubicación
  });
});
