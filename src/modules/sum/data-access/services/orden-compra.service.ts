import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, generarUuid, leerJson } from '@sahi/common';
import { PRODUCTOS } from '../data/seed.mock';
import { ACTORES_COMPRAS, Etapa, SedeId } from '../../domain/models/enums';
import {
  DatosHomologoOC, DatosOcIndependiente, DetalleOcDuplicada, ESTADOS_OC_ABIERTOS, LineaEdicionOc, LineaOC, MODALIDADES_PAGO, OC_ABIERTAS_DEMO, OrdenCompra, ParametrosOC, SEDES_ENTREGA, lineasDeOc
} from '../../domain/models/orden-compra.model';
import { Requerimiento } from '../../domain/models/requerimiento.model';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { CotizacionService } from './cotizacion.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { RevisionService } from './revision.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { cantidadTotal, preciosPorLinea } from '../../domain/items-requerimiento';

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
  private readonly traza = inject(TrazabilidadService);

  private readonly _ordenes = signal<OrdenCompra[]>(leerJson<OrdenCompra[]>(CLAVE, structuredClone([...OC_ABIERTAS_DEMO])));
  readonly ordenes = this._ordenes.asReadonly();
  readonly modalidades = MODALIDADES_PAGO;

  ordenDe(requerimientoId: string): OrdenCompra | undefined { return this._ordenes().find((o) => o.requerimientoId === requerimientoId); }
  porId(id: string): OrdenCompra | undefined { return this._ordenes().find((o) => o.id === id); }
  pendientes(): Requerimiento[] { return this.reqs.activas().filter((r) => r.etapa === 'EN_ORDEN_COMPRA'); }
  /**
   * Requerimientos que se pueden elegir al abrir Orden de compra desde el menú (WI-043): los que ya están en orden de compra y
   * los adjudicados con código activo (los que muestran «Generar OC»).
   */
  pendientesDeOc(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'EN_ORDEN_COMPRA'
      || (r.etapa === 'ADJUDICADO' && !!this.comparativo.seleccionDe(r.id) && !!this.productosDe(r) && this.productosDe(r)!.every((p) => this.sedesActivas(p.id) > 0)));
  }
  /** Productos con código activo para la OC sin requerimiento: los del catálogo vigente y los creados activos en alguna sede. */
  productosActivos(): { id: number; codigo: string; nombre: string }[] {
    const vigentes = PRODUCTOS.filter((p) => p.activo).map((p) => ({ id: p.id, codigo: p.codigo, nombre: p.nombre }));
    const creados = this.catalogacion.productos().filter((p) => this.sedesActivas(p.id) > 0).map((p) => ({ id: p.id, codigo: this.codigoProducto(p.id), nombre: p.nombre }));
    return [...vigentes, ...creados];
  }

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

  /** Producto codificado de cada línea del requerimiento (el existente o el creado por catalogación); null si alguna aún no tiene código. */
  productosDe(r: Requerimiento): { id: number; nombre: string; cantidad: number }[] | null {
    const lista: { id: number; nombre: string; cantidad: number }[] = [];
    for (const [i, it] of r.items.entries()) {
      const id = this.catalogacion.productoIdDeLinea(r, i);
      if (id == null) return null;
      const nombre = PRODUCTOS.find((p) => p.id === id)?.nombre ?? this.catalogacion.codigoDe(r.id, i)?.nombre ?? String(id);
      lista.push({ id, nombre, cantidad: it.cantidad });
    }
    return lista;
  }

  /** Producto de la primera línea (resumen de la OC y flujos de una sola línea). */
  productoDe(r: Requerimiento): { id: number; nombre: string } | null {
    const l = this.productosDe(r);
    return l ? { id: l[0].id, nombre: l[0].nombre } : null;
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
    const prods = this.productosDe(r) ?? [];
    const origen = this.esHomologo(requerimientoId) ? 'HOMOLOGO' : 'ADJUDICACION';
    let proveedorId: number, valorUnitario: number, ivaPct: number, valorTotal: number;
    let lineas: LineaOC[] | undefined;
    const sede = sedeEntregaId ?? r.sedeId;
    if (origen === 'HOMOLOGO') {
      if (prods.length > 1) {
        throw new ServicioError('ESTADO_INVALIDO', 'La OC por homólogo de una solicitud con varios insumos aún no está disponible.');
      }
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
      for (const p of prods) this.exigirCodigoActivoYAsociado(p.id, sede, sel.proveedorId);
      const oferta = this.cot.ofertasDe(requerimientoId).find((o) => o.id === sel.ofertaId);
      if (!oferta) throw new ServicioError('NO_ENCONTRADO', 'No se encontró la oferta adjudicada.');
      proveedorId = sel.proveedorId; valorUnitario = oferta.valorUnitario; ivaPct = oferta.ivaPct;
      valorTotal = this.comparativo.valorComparable(oferta, r.items, 'TOTAL_IVA_DESCUENTO');
      if (prods.length > 1) {
        const precios = preciosPorLinea(oferta, prods.length);
        lineas = prods.map((p, i) => ({ productoId: p.id, insumo: p.nombre, cantidad: p.cantidad, cantidadRecibida: 0, valorUnitario: precios[i] }));
      }
    }
    const previa = this.ordenDe(requerimientoId);
    if (previa?.estado === 'EMITIDA') throw new ServicioError('ESTADO_INVALIDO', 'La OC ya fue emitida.');
    const oc: OrdenCompra = {
      id: previa?.id ?? generarUuid(), numero: null, requerimientoId, requerimientoNumero: r.numero,
      productoId: prod.id, insumo: lineas ? `${prod.nombre} (+${lineas.length - 1} más)` : prod.nombre, cantidad: cantidadTotal(r), cantidadRecibida: 0, proveedorId,
      valorUnitario, ivaPct, valorTotal, origen, ...(lineas ? { lineas } : {}),
      estado: 'BORRADOR', sedeEntregaId: sede, direccionEntrega: SEDES_ENTREGA[sede].direccion, modalidadPago: null,
      usuario: this.usuarios.actual().usuario, fecha: new Date().toISOString()
    };
    this.guardar([...this._ordenes().filter((o) => o.id !== oc.id), oc]);
    return oc;
  }

  /**
   * Ajuste de la OC en borrador generada desde un requerimiento: cambia cantidades y agrega o quita insumos. Los insumos
   * agregados exigen valor unitario; el descuento de la adjudicación se conserva como factor sobre el nuevo bruto.
   */
  ajustarLineas(requerimientoId: string, edicion: LineaEdicionOc[]): OrdenCompra {
    this.exigirCompras();
    const oc = this.ordenDe(requerimientoId);
    if (!oc || oc.estado !== 'BORRADOR') throw new ServicioError('ESTADO_INVALIDO', 'Solo se edita una OC en borrador.');
    if (!edicion.length) throw new ServicioError('VALIDACION', 'La OC debe tener al menos un insumo.', ['lineas']);
    const actuales = lineasDeOc(oc);
    const catalogo = this.productosActivos();
    const campos: string[] = [];
    const lineas: LineaOC[] = edicion.map((e, i) => {
      const previa = actuales.find((l) => l.productoId === e.productoId);
      const nombre = previa?.insumo ?? catalogo.find((p) => p.id === e.productoId)?.nombre;
      const unitario = previa?.valorUnitario ?? e.valorUnitario;
      if (!nombre || edicion.findIndex((x) => x.productoId === e.productoId) !== i) campos.push(`lineas.${i}.productoId`);
      if (!(Number.isInteger(e.cantidad) && e.cantidad > 0)) campos.push(`lineas.${i}.cantidad`);
      if (!(unitario != null && unitario > 0)) campos.push(`lineas.${i}.valorUnitario`);
      return { productoId: e.productoId, insumo: nombre ?? '', cantidad: e.cantidad, cantidadRecibida: 0, valorUnitario: unitario ?? 0 };
    });
    if (campos.length) throw new ServicioError('VALIDACION', 'Revisa los insumos de la orden: cantidad entera mayor a cero, sin repetidos y con valor unitario.', campos);
    const iva = 1 + oc.ivaPct / 100;
    const brutoPrevio = actuales.reduce((a, l) => a + l.valorUnitario * l.cantidad * iva, 0);
    const factor = brutoPrevio > 0 ? oc.valorTotal / brutoPrevio : 1;
    const primera = lineas[0];
    const nueva: OrdenCompra = {
      ...oc, productoId: primera.productoId, insumo: lineas.length > 1 ? `${primera.insumo} (+${lineas.length - 1} más)` : primera.insumo,
      cantidad: lineas.reduce((a, l) => a + l.cantidad, 0), valorUnitario: primera.valorUnitario, lineas,
      valorTotal: Math.round(lineas.reduce((a, l) => a + l.valorUnitario * l.cantidad * iva * factor, 0))
    };
    this.guardar(this._ordenes().map((o) => (o.id === oc.id ? nueva : o)));
    return nueva;
  }

  /** OC abierta (emitida con saldo) con una línea del mismo producto (RULE-019); null si no hay. */
  buscarDuplicada(productoId: number, excluirRequerimientoId?: string): DetalleOcDuplicada | null {
    for (const oc of this._ordenes()) {
      if (!ESTADOS_OC_ABIERTOS.includes(oc.estado) || oc.requerimientoId === excluirRequerimientoId) continue;
      const l = lineasDeOc(oc).find((x) => x.productoId === productoId && x.cantidad - x.cantidadRecibida > 0);
      if (!l) continue;
      return {
        ocId: oc.id, ocNumero: oc.numero ?? oc.id, proveedor: this.cot.proveedor(oc.proveedorId)?.nombre ?? String(oc.proveedorId),
        fecha: oc.fecha.slice(0, 10), pedida: l.cantidad, saldo: l.cantidad - l.cantidadRecibida
      };
    }
    return null;
  }

  /**
   * API-019: emite la OC (TR-21 → OC_EMITIDA). Exige sede/dirección y modalidad de pago (RULE-020), código
   * activo y asociado (RULE-016) y ausencia de OC abierta del mismo producto (RULE-019, `OC_DUPLICADA`): la
   * duplicidad es bloqueante, no se puede omitir. Sin borrador (o si cambió la sede) lo arma con la sede elegida.
   */
  async emitir(requerimientoId: string, params: ParametrosOC, homologo?: DatosHomologoOC): Promise<OrdenCompra> {
    this.exigirCompras();
    const previa = this.ordenDe(requerimientoId);
    // Un borrador existente se conserva aunque cambie la sede: así no se pierden las líneas que Compras editó.
    if (!previa) {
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
    for (const l of lineasDeOc(oc)) this.exigirCodigoActivoYAsociado(l.productoId, params.sedeEntregaId, oc.proveedorId, oc.origen === 'HOMOLOGO');
    const dup = lineasDeOc(oc).map((l) => this.buscarDuplicada(l.productoId, requerimientoId)).find((d) => d !== null) ?? null;
    if (dup && !params.reconocerDuplicidad) {
      throw new ServicioError('OC_DUPLICADA', `Ya existe la OC ${dup.ocNumero} abierta para este producto (saldo ${dup.saldo}).`, undefined, dup);
    }
    const usuario = this.usuarios.actual().usuario;
    const numero = this.siguienteNumero();
    this.reqs.aplicar(requerimientoId, 'emitirOC', { ocValida: true }, usuario, { ocNumero: numero, sedeEntregaId: params.sedeEntregaId });
    const emitida: OrdenCompra = {
      ...oc, numero, estado: 'EMITIDA', sedeEntregaId: params.sedeEntregaId, direccionEntrega: params.direccionEntrega.trim(),
      modalidadPago: params.modalidadPago.trim(), ubicacionEntrega: params.ubicacionEntrega?.trim() || null, usuario, fecha: new Date().toISOString()
    };
    this.guardar(this._ordenes().map((o) => (o.id === oc.id ? emitida : o)));
    if (dup) this.registrarReconocimiento(requerimientoId, this.reqs.obtener(requerimientoId).etapa, dup, numero);
    return emitida;
  }

  /**
   * WI-043: emite una OC sin requerimiento (abierta desde el menú, «Sin solicitud»). Mismas reglas que la del flujo: código
   * activo en la sede (RULE-016), entrega y pago obligatorios (RULE-020) y duplicidad bloqueante por producto (RULE-019).
   * No cambia el estado de ningún requerimiento. El catálogo vigente no registra proveedores por código, así que el proveedor
   * se acepta como en la OC por homólogo; un código creado por Tablas Básicas exige que el proveedor esté asociado.
   */
  emitirIndependiente(datos: DatosOcIndependiente, params: ParametrosOC): OrdenCompra {
    this.exigirCompras();
    const faltan: string[] = [];
    // Las filas completamente vacías (p. ej. la de reserva al final del formulario) no cuentan.
    const llenas = datos.lineas.map((l, i) => ({ l, i })).filter(({ l }) => l.productoId != null || l.cantidad != null || l.valorUnitario != null);
    if (!llenas.length) faltan.push('lineas.0.productoId', 'lineas.0.cantidad', 'lineas.0.valorUnitario');
    const activos = this.productosActivos();
    const prods = llenas.map(({ l, i }, k) => {
      const prod = activos.find((p) => p.id === l.productoId);
      if (!prod || llenas.findIndex((x) => x.l.productoId === l.productoId) !== k) faltan.push(`lineas.${i}.productoId`);
      if (!(l.cantidad != null && l.cantidad > 0 && Number.isInteger(l.cantidad))) faltan.push(`lineas.${i}.cantidad`);
      if (!(l.valorUnitario != null && l.valorUnitario > 0)) faltan.push(`lineas.${i}.valorUnitario`);
      return prod;
    });
    if (!datos.proveedorId || !this.cot.proveedor(datos.proveedorId)) faltan.push('proveedorId');
    if (!params.sedeEntregaId) faltan.push('sedeEntregaId');
    if (!params.direccionEntrega?.trim()) faltan.push('direccionEntrega');
    if (!params.modalidadPago?.trim()) faltan.push('modalidadPago');
    if (faltan.length) throw new ServicioError('VALIDACION', 'Completa los datos de la orden de compra.', faltan);
    for (const p of prods) this.exigirCodigoActivoYAsociado(p!.id, params.sedeEntregaId, datos.proveedorId!, true);
    const duplicadas = prods.map((p) => this.buscarDuplicada(p!.id)).filter((d): d is DetalleOcDuplicada => d !== null);
    for (const p of prods) {
      const dup = this.buscarDuplicada(p!.id);
      if (dup && !params.reconocerDuplicidad) throw new ServicioError('OC_DUPLICADA', `Ya existe la OC ${dup.ocNumero} abierta para este producto (saldo ${dup.saldo}).`, undefined, dup);
    }
    const lineas: LineaOC[] = llenas.map(({ l }, k) => ({
      productoId: prods[k]!.id, insumo: prods[k]!.nombre, cantidad: l.cantidad!, cantidadRecibida: 0, valorUnitario: l.valorUnitario!
    }));
    const iva = 1 + datos.ivaPct / 100;
    const primera = lineas[0];
    const oc: OrdenCompra = {
      id: generarUuid(), numero: this.siguienteNumero(), requerimientoId: null, requerimientoNumero: null,
      productoId: primera.productoId, insumo: lineas.length > 1 ? `${primera.insumo} (+${lineas.length - 1} más)` : primera.insumo,
      cantidad: lineas.reduce((a, l) => a + l.cantidad, 0), cantidadRecibida: 0, proveedorId: datos.proveedorId!,
      valorUnitario: primera.valorUnitario, ...(lineas.length > 1 ? { lineas } : {}), ivaPct: datos.ivaPct,
      valorTotal: Math.round(lineas.reduce((a, l) => a + l.valorUnitario * l.cantidad * iva, 0)), origen: 'INDEPENDIENTE',
      estado: 'EMITIDA', sedeEntregaId: params.sedeEntregaId, direccionEntrega: params.direccionEntrega.trim(), modalidadPago: params.modalidadPago.trim(),
      usuario: this.usuarios.actual().usuario, fecha: new Date().toISOString()
    };
    this.guardar([...this._ordenes(), oc]);
    // Sin requerimiento, el evento queda con el id de la OC como referencia.
    for (const d of duplicadas) this.registrarReconocimiento(oc.id, 'EN_ORDEN_COMPRA', d, oc.numero!);
    return oc;
  }

  /** Bitácora: el usuario entendió la alerta de OC existente y emitió de todos modos. */
  private registrarReconocimiento(referenciaId: string, etapa: Etapa, dup: DetalleOcDuplicada, ocNueva: string): void {
    this.traza.registrar({
      requerimientoId: referenciaId, estadoAnterior: etapa, estadoNuevo: etapa, evento: 'reconocerOcExistente',
      usuario: this.usuarios.actual().usuario, detalle: { ocNueva, ocPrevia: dup.ocNumero, proveedorPrevio: dup.proveedor, saldo: dup.saldo }
    });
  }

  /** WI-008: acumulado recibido de la OC; con saldo 0 deja de contar como abierta para la duplicidad (RULE-019). */
  registrarRecibido(requerimientoId: string, acumulado: number, linea = 0): void {
    this.guardar(this._ordenes().map((o) => {
      if (o.requerimientoId !== requerimientoId) return o;
      if (!o.lineas?.length) return { ...o, cantidadRecibida: acumulado };
      // Con varias líneas, el recibido de la línea es el aumento del acumulado de la OC.
      const aumento = acumulado - o.cantidadRecibida;
      return { ...o, cantidadRecibida: acumulado, lineas: o.lineas.map((l, i) => (i === linea ? { ...l, cantidadRecibida: l.cantidadRecibida + aumento } : l)) };
    }));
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
