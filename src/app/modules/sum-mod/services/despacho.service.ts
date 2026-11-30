import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { Requerimiento } from '../models/requerimiento.model';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.despachos.v1';

export interface Despacho {
  id: string;
  requerimientoId: string;
  bodegaId: string;
  cantidad: number;
  usuario: string;
  fecha: string;
}

/**
 * Despacho por bodega (A24 API-006, RULE-003, TR-05). Movimiento de inventario SIMULADO (A29).
 * Limitación PROPUESTA: el despacho debe cubrir la cantidad solicitada completa (TR-05 exige igualdad;
 * no hay despacho parcial especificado).
 */
@Injectable({ providedIn: 'root' })
export class DespachoService {
  private readonly reqs = inject(RequerimientoService);
  private readonly inventario = inject(InventarioService);
  private readonly expediente = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _despachos = signal<Despacho[]>(leerJson<Despacho[]>(CLAVE, []));
  readonly despachos = this._despachos.asReadonly();

  /** Requerimientos esperando despacho. */
  pendientes(): Requerimiento[] {
    return this.reqs.lista().filter((r) => r.estado === 'EN_DESPACHO');
  }

  async despachar(requerimientoId: string, bodegaId: string, cantidad: number): Promise<Requerimiento> {
    if (this.usuarios.actor() !== 'ACT-02') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Bodega/Almacén puede registrar despachos.');
    }
    const r = this.reqs.obtener(requerimientoId);
    if (r.estado !== 'EN_DESPACHO' || !r.item.productoId) {
      throw new ServicioError('ESTADO_INVALIDO', 'La solicitud no está en despacho.');
    }
    if (!(cantidad > 0)) throw new ServicioError('VALIDACION', 'La cantidad debe ser mayor a cero.', ['cantidad']);
    const stock = this.inventario.stock(r.item.productoId, r.sedeId).find((s) => s.bodegaId === bodegaId);
    if (!stock) throw new ServicioError('VALIDACION', 'Bodega no válida para el insumo.', ['bodegaId']);
    if (cantidad !== r.item.cantidad) {
      throw new ServicioError('VALIDACION', `Debe despacharse la cantidad solicitada (${r.item.cantidad}).`, ['cantidad']);
    }
    if (stock.existencia < cantidad) {
      throw new ServicioError('VALIDACION', `Existencia insuficiente en ${bodegaId} (${stock.existencia}).`, ['bodegaId']);
    }

    const usuario = this.usuarios.actual().usuario;
    const nuevo = this.reqs.aplicar(
      requerimientoId, 'despachar', { cantidadDespachada: cantidad, cantidadSolicitada: r.item.cantidad },
      undefined, { bodegaId, cantidad }
    );
    this.inventario.registrarMovimiento({ productoId: r.item.productoId, bodegaId, delta: -cantidad, motivo: 'DESPACHO', requerimientoId, usuario });
    const d: Despacho = { id: crypto.randomUUID(), requerimientoId, bodegaId, cantidad, usuario, fecha: new Date().toISOString() };
    this._despachos.update((l) => [...l, d]);
    escribirJson(CLAVE, this._despachos());
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'DESPACHO', titulo: `Despacho ${r.numero}`, entidadOrigen: d.id },
      [`REQ-ID: ${r.numero}`, `Bodega: ${bodegaId}`, `Cantidad despachada: ${cantidad}`, `Usuario: ${usuario}`, `Estado resultante: ${nuevo.estado}`]
    );
    return nuevo;
  }

  restablecer(): void {
    this._despachos.set([]);
    borrarClave(CLAVE);
  }
}
