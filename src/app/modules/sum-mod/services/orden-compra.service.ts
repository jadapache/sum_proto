import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { PRODUCTOS } from '../data/seed.mock';
import { ACTORES_COMPRAS, SedeId } from '../models/enums';
import {
  DatosHomologoOC, DetalleOcDuplicada, ESTADOS_OC_ABIERTOS, MODALIDADES_PAGO, OC_ABIERTAS_DEMO, OrdenCompra, ParametrosOC, SEDES_ENTREGA
} from '../models/orden-compra.model';
import { Requerimiento } from '../models/requerimiento.model';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { RevisionService } from './revision.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { cantidadTotal } from '../domain/items-requerimiento';

/** v2 (WI-040): incluye la OC abierta de demo y la duplicidad es por producto. */
const CLAVE = 'sum.oc.v2';
const CLAVE_SEQ = 'sum.oc.seq.v2';

/**
 * Orden de compra asistida (A24 API-018/019; RULE-016, 017, 019, 020; TR-21). El PDF y el envío son de
 * WI-007. "OC abierta" = EMITIDA con saldo pendiente (PROPUESTO, Q-007).
 */
@Injectable({ providedIn: 'root' })
export class OrdenCompraService {
  private readonly reqs = inject(RequerimientoService);
  private readonly comparativo = inject(ComparativoService);
  private readonly cot = inject(CotizacionService);
  private readonly catalogacion = inject(CatalogacionService);
  private readonly expediente = inject(ExpedienteService);
  private readonly revision = inject(RevisionService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _ordenes = signal<OrdenCompra[]>(leerJson<OrdenCompra[]>(CLAVE, structuredClone([...OC_ABIERTAS_DEMO])));
  readonly ordenes = this._ordenes.asReadonly();
  readonly modalidades = MODALIDADES_PAGO;

  ordenDe(requerimientoId: string): OrdenCompra | undefined { return this._ordenes().find((o) => o.requerimientoId === requerimientoId); }
  porId(id: string): OrdenCompra | undefined { return this._ordenes().find((o) => o.id === id); }
  pendientes(): Requerimiento[] { return this.reqs.activas().filter((r) => r.etapa === 'EN_ORDEN_COMPRA'); }

  /** Código visible del producto: el del catálogo vigente o, si lo creó Tablas Básicas, su número entero. */
  codigoProducto(productoId: number): string { return PRODUCTOS.find((p) => p.id === productoId)?.codigo ?? String(productoId); }

  /** Sedes donde el código está activo (todas para el catálogo vigente). */
  sedesActivas(productoId: number): number {
    const creado = this.catalogacion.productos().some((p) => p.id === productoId);
    if (!creado) return PRODUCTOS.find((p) => p.id === productoId)?.activo ? Object.keys(SEDES_ENTREGA).length : 0;
    return this.catalogacion.sedesDe(productoId).filter((s) => s.activo).length;
  }

  /** Modalidad de pago de la oferta adjudicada, si es una de las modalidades; si no, «Crédito 30 días». */
  modalidadSugerida(requerimientoId: string): string {
    const sel = this.comparativo.seleccionDe(requerimientoId);
    const forma = sel ? this.cot.ofertasDe(requerimientoId).find((o) => o.id === sel.ofertaId)?.formaPago : undefined;
    return forma && MODALIDADES_PAGO.includes(forma) ? forma : 'Crédito 30 días';
  }

  /** Producto codificado del requerimiento: el existente o el creado por catalogación (WI-005). */
  productoDe(r: Requerimiento): { id: number; nombre: string } | null {
    const linea = r.items[0]; // hasta el WI-024 la OC cubre una sola línea
    if (linea?.productoId != null) {
      const p = PRODUCTOS.find((x) => x.id === linea.productoId);
      return { id: linea.productoId, nombre: p?.nombre ?? String(linea.productoId) };
    }
    const c = this.catalogacion.codigoDe(r.id);
    return c ? { id: c.id, nombre: c.nombre } : null;
  }

  /** ¿La solicitud llegó aquí por homólogo confirmado en En Revisión (sin adjudicación)? */
  esHomologo(requerimientoId: string): boolean {
    return !this.comparativo.seleccionDe(requerimientoId) && this.revision.estado(requerimientoId, 'HOMOLOGO').aprobada;
  }

  /**
   * API-018: arma el borrador heredando REQ-ID, insumo, cantidad, proveedor y valor (RULE-017) y bloquea si el
   * código no está activo en la sede de entrega o no está asociado al proveedor (RULE-016).
   */
  generarBorrador(requerimientoId: string, sedeEntregaId?: SedeId, homologo?: DatosHomologoOC): OrdenCompra {
    this.exigirCompras();
    let r = this.reqs.obtener(requerimientoId);
    // «Generar OC» sobre un Cotizado adjudicado con código activo: primero pasa a EN_ORDEN_COMPRA (TR-19).
    if (r.etapa === 'ADJUDICADO' && !r.cancelacion) r = this.catalogacion.continuar(requerimientoId);
    if (r.etapa !== 'EN_ORDEN_COMPRA' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `La OC se prepara en EN_ORDEN_COMPRA (actual: ${r.estado}).`);
    }
    const prod = this.productoDe(r);
    const origen = this.esHomologo(requerimientoId) ? 'HOMOLOGO' : 'ADJUDICACION';
    let proveedorId: number, valorUnitario: number, ivaPct: number, valorTotal: number;
    const sede = sedeEntregaId ?? r.sedeId;
    if (origen === 'HOMOLOGO') {
      const previaH = this.ordenDe(requerimientoId);
      const d = homologo ?? (previaH?.origen === 'HOMOLOGO' ? previaH : undefined);
      if (!prod || !d || !(d.proveedorId > 0) || !(d.valorUnitario > 0) || !(d.ivaPct >= 0)) {
        throw new ServicioError('VALIDACION', 'La OC por homólogo exige proveedor, valor unitario e IVA.', ['proveedorId', 'valorUnitario', 'ivaPct']);
      }
      this.exigirCodigoActivoYAsociado(prod.id, sede, d.proveedorId, true);
      ({ proveedorId, valorUnitario, ivaPct } = d);
      valorTotal = Math.round(valorUnitario * cantidadTotal(r) * (1 + ivaPct / 100));
    } else {
      const sel = this.comparativo.seleccionDe(requerimientoId);
      if (!sel || !prod) throw new ServicioError('PRECONDICION_NO_CUMPLIDA', 'Falta adjudicación o código del insumo (RULE-016).');
      this.exigirCodigoActivoYAsociado(prod.id, sede, sel.proveedorId);
      const oferta = this.cot.ofertasDe(requerimientoId).find((o) => o.id === sel.ofertaId);
      if (!oferta) throw new ServicioError('NO_ENCONTRADO', 'No se encontró la oferta adjudicada.');
      proveedorId = sel.proveedorId; valorUnitario = oferta.valorUnitario; ivaPct = oferta.ivaPct;
      valorTotal = this.comparativo.valorComparable(oferta, cantidadTotal(r), 'TOTAL_IVA_DESCUENTO');
    }
    const previa = this.ordenDe(requerimientoId);
    if (previa?.estado === 'EMITIDA') throw new ServicioError('ESTADO_INVALIDO', 'La OC ya fue emitida.');
    const oc: OrdenCompra = {
      id: previa?.id ?? crypto.randomUUID(), numero: null, requerimientoId, requerimientoNumero: r.numero,
      productoId: prod.id, insumo: prod.nombre, cantidad: cantidadTotal(r), cantidadRecibida: 0, proveedorId,
      valorUnitario, ivaPct, valorTotal, origen,
      estado: 'BORRADOR', sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: null,
      usuario: this.usuarios.actual().usuario, fecha: new Date().toISOString()
    };
    this.guardar([...this._ordenes().filter((o) => o.id !== oc.id), oc]);
    return oc;
  }

  /** OC abierta (emitida con saldo) del mismo producto (RULE-019); null si no hay. */
  buscarDuplicada(productoId: number, excluirRequerimientoId?: string): DetalleOcDuplicada | null {
    const oc = this._ordenes().find((o) =>
      ESTADOS_OC_ABIERTOS.includes(o.estado) && o.productoId === productoId &&
      o.requerimientoId !== excluirRequerimientoId && o.cantidad - o.cantidadRecibida > 0);
    if (!oc) return null;
    return {
      ocId: oc.id, ocNumero: oc.numero ?? oc.id, proveedor: this.cot.proveedor(oc.proveedorId)?.nombre ?? String(oc.proveedorId),
      fecha: oc.fecha.slice(0, 10), pedida: oc.cantidad, saldo: oc.cantidad - oc.cantidadRecibida
    };
  }

  /**
   * API-019: emite la OC (TR-21 → OC_EMITIDA). Exige sede/dirección y modalidad de pago (RULE-020), código
   * activo y asociado (RULE-016) y ausencia de OC abierta del mismo producto (RULE-019, `OC_DUPLICADA`): la
   * duplicidad es bloqueante, no se puede omitir. Sin borrador (o si cambió la sede) lo arma con la sede elegida.
   */
  async emitir(requerimientoId: string, params: ParametrosOC, homologo?: DatosHomologoOC): Promise<OrdenCompra> {
    this.exigirCompras();
    const previa = this.ordenDe(requerimientoId);
    if (!previa || (previa.estado === 'BORRADOR' && params.sedeEntregaId && previa.sedeEntregaId !== params.sedeEntregaId)) {
      this.generarBorrador(requerimientoId, params.sedeEntregaId || undefined, homologo);
    }
    const oc = this.ordenDe(requerimientoId);
    if (!oc || oc.estado !== 'BORRADOR') {
      throw new ServicioError('ESTADO_INVALIDO', 'Genera primero el borrador de la OC.');
    }
    const faltan: string[] = [];
    if (!params.sedeEntregaId) faltan.push('sedeEntregaId');
    if (!params.direccionEntrega?.trim()) faltan.push('direccionEntrega');
    if (!params.modalidadPago?.trim()) faltan.push('modalidadPago');
    if (faltan.length) {
      throw new ServicioError('VALIDACION', `Datos de entrega y pago obligatorios: ${faltan.join(', ')} (RULE-020).`, faltan);
    }
    this.exigirCodigoActivoYAsociado(oc.productoId, params.sedeEntregaId, oc.proveedorId, oc.origen === 'HOMOLOGO');
    const dup = this.buscarDuplicada(oc.productoId, requerimientoId);
    if (dup) {
      throw new ServicioError('OC_DUPLICADA', `Ya existe la OC ${dup.ocNumero} abierta para este producto (saldo ${dup.saldo}).`, undefined, dup);
    }
    const usuario = this.usuarios.actual().usuario;
    const numero = this.siguienteNumero();
    this.reqs.aplicar(requerimientoId, 'emitirOC', { ocValida: true }, usuario, { ocNumero: numero, sedeEntregaId: params.sedeEntregaId });
    const emitida: OrdenCompra = {
      ...oc, numero, estado: 'EMITIDA', sedeEntregaId: params.sedeEntregaId, direccionEntrega: params.direccionEntrega.trim(),
      modalidadPago: params.modalidadPago.trim(), usuario, fecha: new Date().toISOString()
    };
    this.guardar(this._ordenes().map((o) => (o.id === oc.id ? emitida : o)));
    return emitida;
  }

  /** WI-008: acumulado recibido de la OC; con saldo 0 deja de contar como abierta para la duplicidad (RULE-019). */
  registrarRecibido(requerimientoId: string, acumulado: number): void {
    this.guardar(this._ordenes().map((o) => (o.requerimientoId === requerimientoId ? { ...o, cantidadRecibida: acumulado } : o)));
  }

  restablecer(): void {
    this.guardar(structuredClone([...OC_ABIERTAS_DEMO]));
    borrarClave(CLAVE_SEQ);
  }

  /** RULE-016. Un producto sembrado (catálogo vigente) está activo en todas las sedes; uno creado, según ProductoSede. */
  private exigirCodigoActivoYAsociado(productoId: number, sede: SedeId, proveedorId: number, homologo = false): void {
    const creado = this.catalogacion.productos().some((p) => p.id === productoId);
    const activo = creado
      ? this.catalogacion.sedesDe(productoId).some((s) => s.sedeId === sede && s.activo)
      : !!PRODUCTOS.find((p) => p.id === productoId)?.activo;
    if (!activo) {
      throw new ServicioError('CODIGO_INACTIVO', `El código del insumo no está activo en la sede ${sede} (RULE-016).`);
    }
    // Homólogo de un código sembrado: el catálogo vigente no registra proveedores; Compras elige el del homólogo.
    if (homologo && !creado) return;
    if (!this.catalogacion.proveedoresDe(productoId).some((p) => p.proveedorId === proveedorId)) {
      throw new ServicioError('PROVEEDOR_NO_ASOCIADO', 'El insumo no está asociado al proveedor adjudicado (RULE-016).');
    }
  }

  private siguienteNumero(): string {
    // Sigue al mayor número existente (la OC 12 de demo incluida): entero autoincremental sin prefijos.
    const mayor = Math.max(0, ...this._ordenes().map((o) => Number(o.numero) || 0));
    const n = Math.max(leerJson<number>(CLAVE_SEQ, 0), mayor) + 1;
    escribirJson(CLAVE_SEQ, n);
    return String(n);
  }

  private exigirCompras(): void {
    if (!ACTORES_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Auxiliar de Compras puede preparar y emitir la OC.');
    }
  }

  private guardar(l: OrdenCompra[]): void {
    this._ordenes.set(l);
    escribirJson(CLAVE, l);
  }
}
