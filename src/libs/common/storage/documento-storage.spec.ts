import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentoStorage } from './documento-storage';

const buf = (...n: number[]) => new Uint8Array(n).buffer as ArrayBuffer;
const bytes = (b: ArrayBuffer | null) => (b ? [...new Uint8Array(b)] : null);

describe('DocumentoStorage (binarios del expediente, D-002)', () => {
  afterEach(() => vi.unstubAllGlobals());

  describe('con IndexedDB', () => {
    let s: DocumentoStorage;
    beforeEach(async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      s = TestBed.inject(DocumentoStorage);
      await s.borrarTodo();
    });

    it('guarda y lee un binario por referencia', async () => {
      await s.guardar('doc-1:v1', buf(1, 2, 3));
      expect(bytes(await s.leer('doc-1:v1'))).toEqual([1, 2, 3]);
    });

    it('leer una referencia inexistente devuelve null', async () => {
      expect(await s.leer('no-existe')).toBeNull();
    });

    it('cada versión conserva su contenido (RULE-026: no se sobrescribe otra versión)', async () => {
      await s.guardar('doc:v1', buf(1));
      await s.guardar('doc:v2', buf(2));
      expect(bytes(await s.leer('doc:v1'))).toEqual([1]);
      expect(bytes(await s.leer('doc:v2'))).toEqual([2]);
    });

    it('los binarios persisten entre instancias del servicio (misma base)', async () => {
      await s.guardar('persistente', buf(9, 9));
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      expect(bytes(await TestBed.inject(DocumentoStorage).leer('persistente'))).toEqual([9, 9]);
    });

    it('borrarTodo elimina todos los binarios', async () => {
      await s.guardar('a', buf(1));
      await s.guardar('b', buf(2));
      await s.borrarTodo();
      expect(await s.leer('a')).toBeNull();
      expect(await s.leer('b')).toBeNull();
    });
  });

  describe('sin IndexedDB (SSR / modo privado)', () => {
    it('usa la memoria del proceso', async () => {
      vi.stubGlobal('indexedDB', undefined);
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({});
      const s = TestBed.inject(DocumentoStorage);
      await s.guardar('m', buf(5));
      expect(bytes(await s.leer('m'))).toEqual([5]);
      expect(await s.leer('otro')).toBeNull();
      await s.borrarTodo();
      expect(await s.leer('m')).toBeNull();
    });
  });
});
