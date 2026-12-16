import { Injectable } from '@angular/core';
import {
  ATENCIONES, AtencionPaciente, PRESENTACIONES, PRIORIDADES, PRODUCTOS, ProductoMock, UBICACIONES,
  Presentacion, Prioridad, Ubicacion
} from '../data/seed.mock';

/** Catálogos de solo lectura (mock). RULE-024: solo insumos tipo 3. */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  ubicaciones(): Ubicacion[] { return UBICACIONES; }
  prioridades(): Prioridad[] { return PRIORIDADES; }
  presentaciones(): Presentacion[] { return PRESENTACIONES; }

  /** Insumos activos (IdProductoTipo = 3). */
  insumos(q = ''): ProductoMock[] {
    return this.productos(3, q);
  }

  /**
   * Productos activos de un tipo del catálogo. La búsqueda es tipo «like»: sin comodín busca el texto en el código o el
   * nombre; con `*` cada asterisco admite cualquier texto (p. ej. `Cat*7` lista los catéteres de 7 Fr).
   */
  productos(tipoCodigo: number, q = ''): ProductoMock[] {
    const t = q.trim().toLowerCase();
    const escapar = (x: string) => x.replace(/[.+?^${}()|[\]\\]/g, (c) => '\\' + c);
    const patron = t.includes('*') ? new RegExp(t.split('*').map(escapar).join('.*')) : null;
    const coincide = (x: string) => (patron ? patron.test(x) : x.includes(t));
    return PRODUCTOS.filter((p) => p.tipoProducto === tipoCodigo && p.activo && (!t || coincide(p.nombre.toLowerCase()) || coincide(p.codigo.toLowerCase())));
  }

  /** Atención de paciente por número (mock); null si no existe. */
  atencion(numero: string): AtencionPaciente | null {
    const n = numero.trim();
    return n ? ATENCIONES.find((a) => a.numero === n) ?? null : null;
  }

  /** Atenciones de un cliente por nombre o documento (parcial, sin distinguir mayúsculas); más recientes primero. */
  buscarAtenciones(texto: string): AtencionPaciente[] {
    const t = texto.trim().toLowerCase();
    return ATENCIONES.filter((a) => !t || a.nombre.toLowerCase().includes(t) || a.cedula.includes(t) || a.numero.startsWith(t))
      .sort((a, b) => b.fechaIngreso.localeCompare(a.fechaIngreso));
  }

  producto(id: number): ProductoMock | undefined {
    return PRODUCTOS.find((p) => p.id === id);
  }
}
