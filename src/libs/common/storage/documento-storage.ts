import { Injectable } from '@angular/core';

const DB = 'sum-expediente';
const STORE = 'binarios';

/**
 * Binarios del expediente (D-002, RISK-009). IndexedDB en el navegador; si no existe
 * (SSR, modo privado), usa memoria del proceso.
 */
@Injectable({ providedIn: 'root' })
export class DocumentoStorage {
  private readonly memoria = new Map<string, ArrayBuffer>();
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  private abrir(): Promise<IDBDatabase | null> {
    this.dbPromise ??= new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  private async tx<T>(modo: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
    const db = await this.abrir();
    if (!db) return undefined;
    return new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction(STORE, modo);
      const r = op(t.objectStore(STORE));
      t.oncomplete = () => resolve(r.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }

  async guardar(ref: string, datos: ArrayBuffer): Promise<void> {
    if (!(await this.abrir())) {
      this.memoria.set(ref, datos);
      return;
    }
    await this.tx('readwrite', (s) => s.put(datos, ref));
  }

  async leer(ref: string): Promise<ArrayBuffer | null> {
    if (!(await this.abrir())) return this.memoria.get(ref) ?? null;
    return ((await this.tx('readonly', (s) => s.get(ref))) as ArrayBuffer | undefined) ?? null;
  }

  async borrarTodo(): Promise<void> {
    this.memoria.clear();
    if (await this.abrir()) await this.tx('readwrite', (s) => s.clear());
  }
}
