import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RolDemoService } from '@sahi/common';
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

  it('el selector tiene un usuario demo por actor; los auxiliares 2 y 3 solo existen para la asignación (WI-044)', () => {
    const u = TestBed.inject(UsuarioService);
    expect(u.usuarios.map((x) => x.actor)).toEqual(['ACT-01', 'ACT-02', 'ACT-04', 'ACT-05', 'ACT-11', 'ACT-12', 'ACT-13', 'ACT-15', 'ACT-16', 'ACT-17', 'ACT-18', 'ACT-19']);
    expect(u.usuarios.filter((x) => x.actor === 'ACT-05').map((x) => x.nombre))
      .toEqual(['Usuario Aux. Compras 1']);
    expect(u.usuarios.some((x) => x.nombre === 'Auxiliar de Compras')).toBe(false);
  });

  it('los roles de Embargos (Auxiliar Jr. y Prof. Nómina) se comparten con el módulo de Embargos al cambiar de rol', () => {
    const u = TestBed.inject(UsuarioService);
    const rol = TestBed.inject(RolDemoService);
    expect(u.usuarios.filter((x) => x.actor === 'ACT-17' || x.actor === 'ACT-18').map((x) => x.nombre)).toEqual(['Auxiliar Jr. Nómina', 'Prof. Nómina']);
    // El selector lista solo los roles del módulo activo.
    expect(u.delModulo().length).toBe(9);
    rol.fijarModulo('adp');
    expect(u.delModulo().map((x) => x.nombre)).toEqual(['Auxiliar Jr. Nómina', 'Prof. Nómina', 'Jefe de Nómina']);
    u.cambiar('auxnomina');
    expect(rol.usuario()).toBe('auxnomina');
    u.restablecer();
    expect(rol.usuario()).toBe('');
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
