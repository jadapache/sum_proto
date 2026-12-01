import { describe, expect, it } from 'vitest';
import { FilaFiltrable, VistaLista } from './vista-lista';

const fila = (n: number, insumo: string, fecha: string): FilaFiltrable => ({
  req: { numero: `REQ-2026-${String(n).padStart(5, '0')}`, fechaRegistro: `${fecha}T10:00:00.000Z` },
  insumo
});

describe('VistaLista (filtros y paginación de las listas, WI-014)', () => {
  const datos = Array.from({ length: 45 }, (_, i) => fila(i + 1, i % 2 ? 'Guantes' : 'Catéter', i < 20 ? '2026-01-10' : '2026-02-20'));

  it('los filtros escritos no cambian la lista hasta buscar; limpiar los reinicia', () => {
    const v = new VistaLista(() => datos);
    v.editar({ q: 'guantes' });
    expect(v.filtradas().length).toBe(45);
    v.buscar();
    expect(v.filtradas().length).toBe(22);
    expect(v.activos()).toBe(1);
    v.limpiar();
    expect(v.filtradas().length).toBe(45);
    expect(v.hayFiltros()).toBe(false);
  });

  it('filtra por número de requerimiento y por rango de fechas de registro', () => {
    const v = new VistaLista(() => datos);
    v.editar({ q: 'REQ-2026-00007' });
    v.buscar();
    expect(v.filtradas().length).toBe(1);
    v.editar({ q: '', desde: '2026-02-01', hasta: '2026-02-28' });
    v.buscar();
    expect(v.filtradas().length).toBe(25);
    v.editar({ desde: '2026-03-01', hasta: '' });
    v.buscar();
    expect(v.filtradas().length).toBe(0);
  });

  it('pagina de 20 en 20 y vuelve a la primera página al buscar', () => {
    const v = new VistaLista(() => datos);
    expect(v.visibles().length).toBe(20);
    v.pagina.set(3);
    expect(v.visibles().length).toBe(5);
    v.porPagina.set(50);
    expect(v.visibles().length).toBe(45); // la página 3 ya no existe: se ajusta a la última
    v.pagina.set(2);
    v.buscar();
    expect(v.pagina()).toBe(1);
  });
});
