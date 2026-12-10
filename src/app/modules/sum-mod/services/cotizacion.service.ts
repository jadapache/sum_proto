import { LogoFcv, cargarLogo } from '../domain/logo-fcv';
import { generarPdfRfq } from '../domain/pdf-rfq';
import { PRODUCTOS } from '../data/seed.mock';
import { ACTORES_COMPRAS } from '../models/enums';
import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { PROVEEDORES } from '../data/proveedores.mock';
import { DatosOferta, Oferta, Proveedor, Rfq } from '../models/cotizacion.model';
import { Requerimiento } from '../models/requerimiento.model';
import { CorreoOutboxService } from './correo-outbox.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';
import { cantidadTotal, esMultiItem } from '../domain/items-requerimiento';

/** Plazo para responder la RFQ (supuesto: el tablero no lo define). */
export const PLAZO_RFQ_DIAS = 5;

export type EstadoProveedorRfq = 'POR_ENVIAR' | 'RESPONDIO' | 'SIN_RESPUESTA' | 'VENCIDA';

const CLAVE_RFQ = 'sum.rfq.v1';
const CLAVE_OFERTAS = 'sum.ofertas.v1';

/**
 * RFQ y ofertas (A24 API-009..011; TR-10, TR-11, TR-12). Mínimo de proveedores = 1 (RULE-006;
 * mínimo exacto pendiente Q-015). Correo simulado (D-002).
 */
/** Las RFQ guardadas o sembradas sin consecutivo lo reciben en orden de envío, a continuación del mayor existente. */
function conNumeros(l: Rfq[]): Rfq[] {
  let n = Math.max(0, ...l.flatMap((x) => Object.values(x.numeros ?? {})));
  const pendientes = [...l].sort((a, b) => a.fechaEnvio.localeCompare(b.fechaEnvio));
  const nuevos = new Map(pendientes.map((x) => [x.id, Object.fromEntries(x.proveedorIds.map((p) => [p, x.numeros?.[p] ?? ++n]))]));
  return l.map((x) => ({ ...x, numeros: nuevos.get(x.id)! }));
}

@Injectable({ providedIn: 'root' })
export class CotizacionService {
  private readonly reqs = inject(RequerimientoService);
  private readonly expediente = inject(ExpedienteService);
  private readonly outbox = inject(CorreoOutboxService);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _rfqs = signal<Rfq[]>(conNumeros(leerJson<Rfq[]>(CLAVE_RFQ, [])));
  private readonly _ofertas = signal<Oferta[]>(leerJson<Oferta[]>(CLAVE_OFERTAS, []));
  readonly rfqs = this._rfqs.asReadonly();
  readonly ofertas = this._ofertas.asReadonly();
  /** Proveedores elegidos para invitar y aún sin RFQ enviada (por requerimiento; no se persisten). */
  private readonly _borradores = signal<Record<string, number[]>>({});
  readonly borradores = this._borradores.asReadonly();

  borradorDe(requerimientoId: string): number[] { return this._borradores()[requerimientoId] ?? []; }
  agregarProveedores(requerimientoId: string, ids: number[]): void {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    if (!['VERIFICADO', 'EN_COTIZACION'].includes(r.etapa) || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', 'Ya no se pueden agregar proveedores a este requerimiento.');
    }
    this._borradores.update((m) => ({ ...m, [requerimientoId]: [...new Set([...(m[requerimientoId] ?? []), ...ids])] }));
  }
  quitarProveedor(requerimientoId: string, id: number): void {
    this.exigirCompras();
    this._borradores.update((m) => ({ ...m, [requerimientoId]: (m[requerimientoId] ?? []).filter((x) => x !== id) }));
  }
  /** Fecha de la última cotización recibida de un proveedor en cualquier requerimiento. */
  ultimaCotizacion(proveedorId: number): string | null {
    const previa = this.proveedor(proveedorId)?.cotizacionPrevia;
    const fechas = this._ofertas().filter((o) => o.proveedorId === proveedorId).map((o) => o.fecha.slice(0, 10));
    return [...fechas, ...(previa ? [previa] : [])].sort().at(-1) ?? null;
  }

  proveedores(): Proveedor[] { return PROVEEDORES; }
  proveedor(id: number): Proveedor | undefined { return PROVEEDORES.find((p) => p.id === id); }
  rfqDe(requerimientoId: string): Rfq | undefined { return this._rfqs().find((r) => r.requerimientoId === requerimientoId); }
  ofertasDe(requerimientoId: string): Oferta[] { return this._ofertas().filter((o) => o.requerimientoId === requerimientoId); }

  /** Vencimiento de la RFQ: fecha de envío más el plazo; null si aún no se envió. */
  vencimiento(requerimientoId: string): string | null {
    const rfq = this.rfqDe(requerimientoId);
    return rfq ? new Date(new Date(rfq.fechaEnvio).getTime() + PLAZO_RFQ_DIAS * 86_400_000).toISOString() : null;
  }

  /** Estado de un proveedor en el seguimiento: por enviar, respondió, sin respuesta (vence en N días) o vencida. */
  estadoProveedor(requerimientoId: string, proveedorId: number, ahora = Date.now()): { estado: EstadoProveedorRfq; diasRestantes: number | null } {
    if (this._ofertas().some((o) => o.requerimientoId === requerimientoId && o.proveedorId === proveedorId)) return { estado: 'RESPONDIO', diasRestantes: null };
    const venc = this.vencimiento(requerimientoId);
    if (!venc || !this.rfqDe(requerimientoId)?.proveedorIds.includes(proveedorId)) return { estado: 'POR_ENVIAR', diasRestantes: null };
    const dias = Math.ceil((new Date(venc).getTime() - ahora) / 86_400_000);
    return dias < 0 ? { estado: 'VENCIDA', diasRestantes: null } : { estado: 'SIN_RESPUESTA', diasRestantes: dias };
  }

  /** «Enviar recordatorio»: correo simulado al proveedor que no ha respondido. */
  recordar(requerimientoId: string, proveedorId: number): void {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    const p = this.proveedor(proveedorId);
    if (!p || !this.rfqDe(requerimientoId)?.proveedorIds.includes(proveedorId)) throw new ServicioError('PROVEEDOR_NO_INVITADO', 'El proveedor no fue invitado en la RFQ.');
    this.outbox.encolar({
      requerimientoId, destinatario: p.correo, asunto: `Recordatorio: solicitud de cotización ${r.numero}`,
      cuerpo: `Le recordamos responder la solicitud de cotización ${r.numero}.`
    });
  }

  /** API-009: VERIFICADO + ≥ 1 proveedor (RULE-005/006) → TR-10. */
  async enviarRfq(requerimientoId: string, proveedorIds: number[]): Promise<Rfq> {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    // Con la RFQ ya enviada (EN_COTIZACION) se pueden invitar más proveedores: se envía solo a los nuevos.
    const previa = this.rfqDe(requerimientoId);
    const amplia = r.etapa === 'EN_COTIZACION' && !!previa;
    if (!(r.etapa === 'VERIFICADO' || amplia) || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `La RFQ solo se envía con el requerimiento VERIFICADO o EN_COTIZACION (actual: ${r.etapa}).`);
    }
    let ids = [...new Set(proveedorIds)];
    if (ids.length < 1) {
      throw new ServicioError('VALIDACION', 'Selecciona al menos un proveedor (RULE-006).', ['proveedorIds']);
    }
    if (ids.some((id) => !this.proveedor(id))) {
      throw new ServicioError('VALIDACION', 'Proveedor inválido.', ['proveedorIds']);
    }
    if (amplia) {
      ids = ids.filter((id) => !previa!.proveedorIds.includes(id));
      if (ids.length < 1) throw new ServicioError('VALIDACION', 'Esos proveedores ya recibieron la RFQ.', ['proveedorIds']);
    }
    const usuario = this.usuarios.actual().usuario;
    if (!amplia) this.reqs.aplicar(requerimientoId, 'enviarRFQ', { rfqValida: true }, usuario, { proveedorIds: ids });
    const rfq: Rfq = amplia
      ? { ...previa!, proveedorIds: [...previa!.proveedorIds, ...ids], numeros: { ...previa!.numeros, ...this.numerar(ids) } }
      : { id: crypto.randomUUID(), numeros: this.numerar(ids), requerimientoId, proveedorIds: ids, fechaEnvio: new Date().toISOString(), usuario, fechaCierre: null };
    this._rfqs.update((l) => amplia ? l.map((x) => (x.id === rfq.id ? rfq : x)) : [...l, rfq]);
    escribirJson(CLAVE_RFQ, this._rfqs());
    this._borradores.update((m) => ({ ...m, [requerimientoId]: (m[requerimientoId] ?? []).filter((x) => !ids.includes(x)) }));
    for (const id of ids) {
      const p = this.proveedor(id)!;
      this.outbox.encolar({
        requerimientoId, destinatario: p.correo, asunto: `Solicitud de cotización ${r.numero}`,
        cuerpo: `Cotice los insumos de la solicitud ${r.numero}: ${this.descripcion(r)}.`
      });
    }
    // Una «Cotización de insumos» en PDF por proveedor: es lo que recibe cada uno y queda en el expediente.
    for (const id of ids) {
      const p = this.proveedor(id)!;
      await this.expediente.agregarDocumento(
        requerimientoId,
        { tipo: 'RFQ', titulo: `Cotización de insumos N° ${rfq.numeros[id]} - ${p.nombre}`, origen: 'SISTEMA', entidadOrigen: `${rfq.id}:${id}` },
        { nombre: `cotizacion-${rfq.numeros[id]}-${id}.pdf`, mime: 'application/pdf', bytes: this.generarPdfRfq(r, p, rfq, usuario, await cargarLogo('proveedor')) },
        `Enviado a ${p.correo}`
      );
    }
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'RFQ', titulo: `RFQ ${r.numero}`, entidadOrigen: rfq.id },
      [`REQ-ID: ${r.numero}`, `Insumos: ${this.descripcion(r)}`, `Cantidad total: ${cantidadTotal(r)}`,
        `Proveedores invitados: ${ids.map((i) => this.proveedor(i)!.nombre).join('; ')}`,
        `Enviada por: ${usuario}`, `Fecha: ${rfq.fechaEnvio}`]
    );
    return rfq;
  }

  /** API-010: cotización de un proveedor invitado, mientras el requerimiento está EN_COTIZACION. */
  async registrarOferta(requerimientoId: string, datos: DatosOferta): Promise<Oferta> {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'EN_COTIZACION' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `Solo se registran ofertas en EN_COTIZACION (actual: ${r.estado}).`);
    }
    const rfq = this.rfqDe(requerimientoId);
    if (!rfq || !rfq.proveedorIds.includes(datos.proveedorId)) {
      throw new ServicioError('PROVEEDOR_NO_INVITADO', 'El proveedor no fue invitado en la RFQ.', ['proveedorId']);
    }
    if (this._ofertas().some((o) => o.requerimientoId === requerimientoId && o.proveedorId === datos.proveedorId)) {
      throw new ServicioError('VALIDACION', 'El proveedor ya registró una oferta.', ['proveedorId']);
    }
    const precios = this.validarPrecios(r, datos);
    this.validarOferta(datos);
    const usuario = this.usuarios.actual().usuario;
    const oferta: Oferta = {
      ...datos, valorUnitario: precios[0], preciosLinea: esMultiItem(r) ? precios : undefined, formaPago: datos.formaPago.trim(), garantia: datos.garantia.trim(), soporte: datos.soporte?.trim() || null,
      id: crypto.randomUUID(), requerimientoId, fecha: new Date().toISOString(), usuario
    };
    this._ofertas.update((l) => [...l, oferta]);
    escribirJson(CLAVE_OFERTAS, this._ofertas());
    const prov = this.proveedor(datos.proveedorId)!;
    this.traza.registrar({
      requerimientoId, estadoAnterior: r.etapa, estadoNuevo: r.etapa, evento: 'registrarOferta', usuario,
      detalle: { proveedorId: prov.id, valorUnitario: precios[0], ...(esMultiItem(r) ? { preciosLinea: precios } : {}) }
    });
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'COTIZACION', titulo: `Cotización ${prov.nombre} - ${r.numero}`, entidadOrigen: oferta.id },
      [`REQ-ID: ${r.numero}`, `Proveedor: ${prov.nombre}`,
        ...(esMultiItem(r)
          ? r.items.map((i, k) => `Línea ${k + 1} (${i.descripcionNuevo ?? 'producto ' + i.productoId} x ${i.cantidad}): valor unitario ${precios[k]}`)
          : [`Valor unitario: ${precios[0]}`]),
        `IVA: ${datos.ivaPct}%`, `Descuento: ${datos.descuentoPct}%`, `Forma de pago: ${oferta.formaPago}`,
        `Tiempo de entrega (dias): ${datos.tiempoEntregaDias}`, `Garantia: ${oferta.garantia}`,
        `Validez (dias): ${datos.validezDias}`, `Soporte: ${oferta.soporte ?? 'sin soporte'}`, `Registrada por: ${usuario}`]
    );
    return oferta;
  }

  /** API-011: cierra la recepción; TR-11 (insumo nuevo) o TR-12. Sin ofertas → SIN_OFERTAS. */
  cerrarOfertas(requerimientoId: string): Requerimiento {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'EN_COTIZACION' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `Solo se cierran ofertas en EN_COTIZACION (actual: ${r.estado}).`);
    }
    const n = this.ofertasDe(requerimientoId).length;
    if (n < 1) throw new ServicioError('SIN_OFERTAS', 'No hay ofertas registradas para cerrar.');
    const nuevo = this.reqs.aplicar(requerimientoId, 'cerrarRecepcionOfertas', {
      cantidadOfertas: n, esInsumoNuevo: r.items.some((i) => i.esNuevo)
    }, undefined, { cantidadOfertas: n });
    this._rfqs.update((l) => l.map((x) => (x.requerimientoId === requerimientoId ? { ...x, fechaCierre: new Date().toISOString() } : x)));
    escribirJson(CLAVE_RFQ, this._rfqs());
    return nuevo;
  }

  restablecer(): void {
    this._rfqs.set([]);
    this._ofertas.set([]);
    borrarClave(CLAVE_RFQ);
    borrarClave(CLAVE_OFERTAS);
  }

  /** Carga las RFQ y ofertas de los casos de demo (WI-042). */
  cargarDemo(rfqs: Rfq[], ofertas: Oferta[]): void {
    this._rfqs.set(conNumeros(rfqs));
    this._ofertas.set(ofertas);
    escribirJson(CLAVE_RFQ, rfqs);
    escribirJson(CLAVE_OFERTAS, ofertas);
  }

  /** PDF enviado a un proveedor invitado (el guardado en el expediente; si no existe, se regenera con los mismos datos). */
  async pdfRfq(requerimientoId: string, proveedorId: number): Promise<Uint8Array | ArrayBuffer> {
    const rfq = this.rfqDe(requerimientoId);
    const p = this.proveedor(proveedorId);
    if (!rfq || !p || !rfq.proveedorIds.includes(proveedorId)) throw new ServicioError('PROVEEDOR_NO_INVITADO', 'El proveedor no fue invitado en la RFQ.');
    const doc = this.expediente.documentosDe(requerimientoId).find((d) => d.tipo === 'RFQ' && d.entidadOrigen === `${rfq.id}:${proveedorId}`);
    const vigente = doc ? this.expediente.vigente(doc.id) : undefined;
    const guardado = vigente ? await this.expediente.leerBinario(vigente) : null;
    return guardado ?? this.generarPdfRfq(this.reqs.obtener(requerimientoId), p, rfq, rfq.usuario, await cargarLogo('proveedor'));
  }
  /** Siguiente consecutivo libre para cada proveedor invitado: dos PDF nunca comparten número. */
  private numerar(proveedorIds: number[]): Record<number, number> {
    let n = Math.max(0, ...this._rfqs().flatMap((x) => Object.values(x.numeros)));
    return Object.fromEntries(proveedorIds.map((p) => [p, ++n]));
  }
  private generarPdfRfq(r: Requerimiento, p: Proveedor, rfq: Rfq, usuario: string, logo: LogoFcv | null): Uint8Array {
    const comprador = this.usuarios.usuarios.find((u) => u.usuario === usuario)?.nombre ?? usuario;
    return generarPdfRfq({
      numero: String(rfq.numeros[p.id]), fecha: rfq.fechaEnvio,
      proveedor: { nombre: p.nombre, nit: p.nit, direccion: p.direccion ?? p.ciudad, telefono: p.telefono ?? '', correo: p.correo },
      comprador: { nombre: comprador, telefono: '097 - 6796470 Ext. 3*053-3*054-3*055', fax: '(7) 6498606' },
      items: r.items.map((i) => {
        const prod = i.productoId ? PRODUCTOS.find((x) => x.id === i.productoId) : undefined;
        const base = prod?.nombre ?? i.descripcionNuevo ?? '';
        return { codigo: prod?.codigo ?? '—', descripcion: i.especificaciones ? `${base} - ${i.especificaciones}` : base, cantidad: i.cantidad };
      })
    }, logo);
  }
  private descripcion(r: Requerimiento): string {
    return r.items.map((i) => `${i.descripcionNuevo ?? 'producto ' + i.productoId}${i.especificaciones ? ' (' + i.especificaciones + ')' : ''} x ${i.cantidad}`).join('; ');
  }

  private exigirCompras(): void {
    if (!ACTORES_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Compras puede realizar esta acción.');
    }
  }

  /** Precios por línea de la oferta: uno por insumo, todos mayores que cero (WI-024). */
  private validarPrecios(r: Requerimiento, d: DatosOferta): number[] {
    const precios = esMultiItem(r) ? d.preciosLinea ?? [] : [d.preciosLinea?.[0] ?? d.valorUnitario ?? 0];
    if (precios.length !== r.items.length || precios.some((p) => !(p > 0))) {
      const campos = precios.length === r.items.length ? precios.flatMap((p, i) => (p > 0 ? [] : [`preciosLinea.${i}`])) : ['preciosLinea'];
      throw new ServicioError('VALIDACION', 'Ingresa el valor unitario de cada insumo (mayor que cero).', ['valorUnitario', ...campos]);
    }
    return precios;
  }

  private validarOferta(d: DatosOferta): void {
    const mal: string[] = [];
    if (!(d.ivaPct >= 0 && d.ivaPct <= 100)) mal.push('ivaPct');
    if (!(d.descuentoPct >= 0 && d.descuentoPct <= 100)) mal.push('descuentoPct');
    if (!d.formaPago?.trim()) mal.push('formaPago');
    if (!(d.tiempoEntregaDias > 0)) mal.push('tiempoEntregaDias');
    if (!d.garantia?.trim()) mal.push('garantia');
    if (!(d.validezDias > 0)) mal.push('validezDias');
    if (mal.length) throw new ServicioError('VALIDACION', `Datos de la oferta inválidos: ${mal.join(', ')}.`, mal);
  }
}
