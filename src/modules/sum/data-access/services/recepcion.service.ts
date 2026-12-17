import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, generarUuid, leerJson } from '@sahi/common';
import { lineasDeOc } from '../../domain/models/orden-compra.model';
import { DatosRecepcion, Recepcion } from '../../domain/models/recepcion.model';
import { Requerimiento } from '../../domain/models/requerimiento.model';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { OrdenCompraService } from './orden-compra.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.recepciones.v1';

/**
 * Recepción y cierre (A24 API-022; RULE-022; TR-25/26). Bodega registra cantidad, lote y vencimiento contra la
 * OC. Total → CERRADO; parcial → RECEPCION_PARCIAL (Q-020 PROPUESTO) y se admiten recepciones posteriores.
 * El movimiento de inventario es simulado (A29).
 */
@Injectable({ providedIn: 'root' })
export class RecepcionService {
  private readonly reqs = inject(RequerimientoService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly inventario = inject(InventarioService);
  private readonly expediente = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _recepciones = signal<Recepcion[]>(leerJson<Recepcion[]>(CLAVE, []));
  readonly recepciones = this._recepciones.asReadonly();

  recepcionesDe(requerimientoId: string): Recepcion[] { return this._recepciones().filter((r) => r.requerimientoId === requerimientoId); }
  /** Total recibido de la OC o, con `linea`, solo el de esa línea (insumo). */
  recibido(requerimientoId: string, linea?: number): number {
    return this.recepcionesDe(requerimientoId).filter((r) => linea === undefined || (r.lineaIndex ?? 0) === linea).reduce((a, r) => a + r.cantidad, 0);
  }

  /** Detalle por línea de la OC: ordenado, recibido y pendiente de cada insumo (WI-024). */
  lineasDe(requerimientoId: string): { indice: number; productoId: number; insumo: string; ordenado: number; recibido: number; pendiente: number }[] {
    const oc = this.ordenes.ordenDe(requerimientoId);
    if (!oc) return [];
    return lineasDeOc(oc).map((l, indice) => {
      const recibido = this.recibido(requerimientoId, indice);
      return { indice, productoId: l.productoId, insumo: l.insumo, ordenado: l.cantidad, recibido, pendiente: l.cantidad - recibido };
    });
  }

  /** OC enviadas o con recepción parcial, esperando mercancía. */
  pendientes(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'OC_ENVIADA' || r.etapa === 'RECEPCION_PARCIAL');
  }

  /** Cantidad pendiente de recibir de la OC del requerimiento o, con `linea`, de esa línea. */
  pendiente(requerimientoId: string, linea?: number): number {
    const oc = this.ordenes.ordenDe(requerimientoId);
    if (!oc) return 0;
    if (linea === undefined) return oc.cantidad - this.recibido(requerimientoId);
    return this.lineasDe(requerimientoId)[linea]?.pendiente ?? 0;
  }

  /** API-022: registra una recepción (total o parcial) y aplica TR-25/TR-26. */
  async recibir(requerimientoId: string, datos: DatosRecepcion, hoy = new Date()): Promise<{ recepcion: Recepcion; requerimiento: Requerimiento }> {
    if (this.usuarios.actor() !== 'ACT-02') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Bodega/Almacén registra recepciones.');
    }
    const r = this.reqs.obtener(requerimientoId);
    if ((r.etapa !== 'OC_ENVIADA' && r.etapa !== 'RECEPCION_PARCIAL') || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `La recepción se registra en OC_ENVIADA o RECEPCION_PARCIAL (actual: ${r.estado}).`);
    }
    const oc = this.ordenes.ordenDe(requerimientoId);
    if (!oc?.numero) throw new ServicioError('NO_ENCONTRADO', 'No hay una OC emitida para este requerimiento.');

    const lineas = lineasDeOc(oc);
    const linea = datos.lineaIndex ?? 0;
    const mal: string[] = [];
    if (!Number.isInteger(linea) || linea < 0 || linea >= lineas.length || (lineas.length > 1 && datos.lineaIndex === undefined)) mal.push('lineaIndex');
    if (!Number.isInteger(datos.cantidad) || datos.cantidad <= 0) mal.push('cantidad');
    if (!datos.lote?.trim()) mal.push('lote');
    if (!datos.vencimiento || Number.isNaN(Date.parse(datos.vencimiento)) || new Date(datos.vencimiento + 'T23:59:59') <= hoy) mal.push('vencimiento');
    if (mal.length) throw new ServicioError('VALIDACION', `Datos de recepción inválidos: ${mal.join(', ')}.`, mal);

    const pendiente = this.pendiente(requerimientoId, linea);
    if (datos.cantidad > pendiente) {
      throw new ServicioError('CANTIDAD_EXCEDE', `La cantidad (${datos.cantidad}) excede lo pendiente ${lineas.length > 1 ? 'del insumo' : 'de la OC'} (${pendiente}).`, ['cantidad']);
    }

    const usuario = this.usuarios.actual().usuario;
    const acumulado = this.recibido(requerimientoId) + datos.cantidad;
    const productoId = lineas[linea].productoId;
    const bodegaId = datos.bodegaId ?? this.bodegaPorDefecto(productoId, oc.sedeEntregaId ?? r.sedeId);
    const nuevo = this.reqs.aplicar(requerimientoId, 'recibir', { acumuladoRecibido: acumulado, cantidadOC: oc.cantidad }, usuario, {
      cantidad: datos.cantidad, lote: datos.lote.trim(), acumulado, cantidadOC: oc.cantidad
    });
    const recepcion: Recepcion = {
      id: generarUuid(), requerimientoId, ocNumero: oc.numero, productoId, ...(lineas.length > 1 ? { lineaIndex: linea } : {}), bodegaId,
      cantidad: datos.cantidad, lote: datos.lote.trim(), vencimiento: datos.vencimiento, acumulado, cantidadOC: oc.cantidad,
      usuario, fecha: new Date().toISOString()
    };
    this._recepciones.update((l) => [...l, recepcion]);
    escribirJson(CLAVE, this._recepciones());
    this.ordenes.registrarRecibido(requerimientoId, acumulado, linea);
    this.inventario.registrarMovimiento({ productoId, bodegaId, delta: datos.cantidad, motivo: 'RECEPCION', requerimientoId, usuario });
    const n = this.recepcionesDe(requerimientoId).length;
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'RECEPCION', titulo: `Recepción ${n} de ${oc.numero} - ${r.numero}`, entidadOrigen: recepcion.id },
      [`REQ-ID: ${r.numero}`, `OC: ${oc.numero}`, `Insumo: ${lineas[linea].insumo}`, `Cantidad recibida: ${datos.cantidad}`,
        `Lote: ${recepcion.lote}`, `Vencimiento: ${recepcion.vencimiento}`, `Acumulado: ${acumulado} de ${oc.cantidad}`,
        `Resultado: ${nuevo.estado}`, `Recibido por: ${usuario}`]
    );
    return { recepcion, requerimiento: nuevo };
  }

  restablecer(): void {
    this._recepciones.set([]);
    borrarClave(CLAVE);
  }

  /** Bodega de la sede con el producto o, si no tiene existencias sembradas, `<sede>-ALM`. */
  private bodegaPorDefecto(productoId: number, sede: string): string {
    return this.inventario.stock(productoId).find((s) => s.sedeId === sede && !s.consignacion)?.bodegaId ?? `${sede}-ALM`;
  }
}
