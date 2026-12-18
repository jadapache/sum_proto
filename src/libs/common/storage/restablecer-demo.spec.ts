import { Injector } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';

describe('ganchos de restablecer datos de demo', () => {
  it('ejecuta los ganchos registrados, también los asíncronos', async () => {
    // Módulo recién cargado: otros archivos de prueba pueden haber registrado ganchos reales.
    vi.resetModules();
    const { alRestablecerDemo, ejecutarRestablecimientosDemo } = await import('./restablecer-demo');
    const llamadas: string[] = [];
    alRestablecerDemo(() => { llamadas.push('a'); });
    alRestablecerDemo(async () => { await Promise.resolve(); llamadas.push('b'); });
    await ejecutarRestablecimientosDemo(Injector.create({ providers: [] }));
    expect(llamadas).toEqual(['a', 'b']);
  });
});
