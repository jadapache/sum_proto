/** Filtros de Orden de compra › Consultar Orden (el aviso y el filtro por número los fija la pestaña Crear Orden al emitir). */
export interface FiltrosOrdenes {
  /** Número exacto de la OC. */
  numero: string;
  /** Texto libre: solicitud, insumo o proveedor. */
  q: string;
  proveedorId: number | null;
  sede: string;
  origen: '' | 'SOLICITUD' | 'INDEPENDIENTE';
}

export const FILTROS_OC_VACIOS: FiltrosOrdenes = { numero: '', q: '', proveedorId: null, sede: '', origen: '' };

export interface FilaFiltrableOc {
  numero: string;
  solicitud: string;
  insumo: string;
  proveedor: string;
  proveedorId: number;
  sede: string;
  origen: 'SOLICITUD' | 'INDEPENDIENTE';
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Aplica los filtros; el número de OC se compara exacto y el texto libre ignora mayúsculas y tildes. */
export function filtrarOrdenes<T extends FilaFiltrableOc>(filas: readonly T[], f: FiltrosOrdenes): T[] {
  const q = norm(f.q);
  const numero = f.numero.trim().replace(/^oc\s*/i, '');
  return filas.filter((x) =>
    (!numero || x.numero === numero)
    && (!q || [x.solicitud, x.insumo, x.proveedor].some((t) => norm(t).includes(q)))
    && (f.proveedorId === null || x.proveedorId === f.proveedorId)
    && (!f.sede || x.sede === f.sede)
    && (!f.origen || x.origen === f.origen));
}

export function hayFiltrosOrdenes(f: FiltrosOrdenes): boolean {
  return !!(f.numero.trim() || f.q.trim() || f.proveedorId !== null || f.sede || f.origen);
}
