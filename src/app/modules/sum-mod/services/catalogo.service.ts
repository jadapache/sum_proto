import { Injectable } from '@angular/core';
import {
  PRESENTACIONES, PRIORIDADES, PRODUCTOS, ProductoMock, UBICACIONES,
  Presentacion, Prioridad, TIPOS_COMPRA, TipoCompra, Ubicacion
} from '../data/seed.mock';

/** Catálogos de solo lectura (mock). RULE-024: solo insumos tipo 3. */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  ubicaciones(): Ubicacion[] { return UBICACIONES; }
  prioridades(): Prioridad[] { return PRIORIDADES; }
  presentaciones(): Presentacion[] { return PRESENTACIONES; }
  tiposCompra(): TipoCompra[] { return TIPOS_COMPRA; }

  /** Insumos activos (IdProductoTipo = 3). */
  insumos(q = ''): ProductoMock[] {
    const t = q.trim().toLowerCase();
    return PRODUCTOS.filter(
      (p) => p.tipoProducto === 3 && p.activo && (!t || p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t))
    );
  }

  producto(id: number): ProductoMock | undefined {
    return PRODUCTOS.find((p) => p.id === id);
  }
}
