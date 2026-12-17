import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, generarUuid, leerJson } from '@sahi/common';
import { PRESENTACIONES, PRODUCTOS } from '../data/seed.mock';
import { LogoFcv, cargarLogo } from '../../domain/logo-fcv';
import { generarPdfOc } from '../../domain/pdf-oc';
import { OrdenCompra, SEDES_ENTREGA, lineasDeOc } from '../../domain/models/orden-compra.model';
import { Requerimiento } from '../../domain/models/requerimiento.model';
import { CorreoOutboxService } from './correo-outbox.service';
import { CotizacionService } from './cotizacion.service';
import { ExpedienteService } from './expediente.service';
import { OrdenCompraService } from './orden-compra.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.envios.v1';

/** Máximo de intentos de envío: PROPUESTO (RULE-021, Q-019 abierta). */
export const MAX_INTENTOS_ENVIO = 3;

/** A19 EnvioOC: resultado del envío de una OC. */
export interface EnvioOC {
  id: string;
  /** Requerimiento de la OC; en una OC sin requerimiento (WI-043), el id de la OC. */
  requerimientoId: string;
  ocNumero: string;
  intentos: number;
  estado: 'ENVIADO' | 'ERROR';
  ultimoError: string | null;
  correoId: string | null;
  fecha: string;
}

/**
 * Envío asíncrono simulado de la OC (A24 API-020/021; RULE-021; TR-22/23/24). Genera el PDF (documento del
 * sistema, RULE-027/031), encola el correo en el outbox mock y reintenta hasta 3 veces; si se agotan,
 * ERROR_ENVIO con reenvío manual. El fallo se inyecta para demostración y pruebas.
 */
@Injectable({ providedIn: 'root' })
export class EnvioOcService {
  private readonly reqs = inject(RequerimientoService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly cot = inject(CotizacionService);
  private readonly expediente = inject(ExpedienteService);
  private readonly outbox = inject(CorreoOutboxService);
  private readonly traza = inject(TrazabilidadService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _envios = signal<EnvioOC[]>(leerJson<EnvioOC[]>(CLAVE, []));
  private readonly _fallos = signal(0);
  readonly envios = this._envios.asReadonly();
  /** Intentos que fallarán antes de poder tener éxito (Infinity = falla siempre). */
  readonly fallosInyectados = this._fallos.asReadonly();
  /** Espera simulada entre intentos (ms). */
  retardoMs = 250;
  readonly maxIntentos = MAX_INTENTOS_ENVIO;

  envioDe(requerimientoId: string): EnvioOC | undefined { return this._envios().filter((e) => e.requerimientoId === requerimientoId).at(-1); }
  /** OC emitidas, enviadas o con error de envío. */
  seguimiento(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'OC_EMITIDA' || r.etapa === 'OC_ENVIADA' || r.etapa === 'ERROR_ENVIO');
  }

  /** Inyección de fallo del proveedor/correo: n intentos fallidos (Infinity = siempre; 0 = ninguno). */
  inyectarFallos(n: number): void { this._fallos.set(n); }

  /** API-020: PDF + envío con reintentos desde OC_EMITIDA → OC_ENVIADA | ERROR_ENVIO. */
  async enviar(requerimientoId: string): Promise<EnvioOC> {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'OC_EMITIDA' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `El envío se hace desde OC_EMITIDA (actual: ${r.estado}).`);
    }
    const oc = this.ordenes.ordenDe(requerimientoId);
    if (!oc || oc.estado !== 'EMITIDA' || !oc.numero) throw new ServicioError('NO_ENCONTRADO', 'No hay una OC emitida para este requerimiento.');
    const prov = this.cot.proveedor(oc.proveedorId);
    if (!prov) throw new ServicioError('NO_ENCONTRADO', 'Proveedor de la OC no encontrado.');
    await this.asegurarPdf(requerimientoId, oc.numero);

    let intentos = 0;
    let ultimoError: string | null = null;
    while (intentos < MAX_INTENTOS_ENVIO) {
      intentos++;
      if (this.retardoMs > 0) await new Promise((res) => setTimeout(res, this.retardoMs));
      if (this.consumirFallo()) {
        ultimoError = `Fallo simulado del servidor de correo (intento ${intentos})`;
        this.traza.registrar({
          requerimientoId, estadoAnterior: 'OC_EMITIDA', estadoNuevo: 'OC_EMITIDA', evento: 'envioIntentoFallido',
          usuario: 'sistema', detalle: { intento: intentos, error: ultimoError }
        });
        continue;
      }
      const correo = this.outbox.encolar({
        requerimientoId, destinatario: prov.correo, asunto: `Orden de compra ${oc.numero}`,
        cuerpo: `Adjunto la orden de compra ${oc.numero} (${r.numero}). PDF en el expediente.`
      });
      this.reqs.aplicar(requerimientoId, 'envioExitoso', {}, 'sistema', { ocNumero: oc.numero, intentos });
      return this.registrar({ requerimientoId, ocNumero: oc.numero, intentos, estado: 'ENVIADO', ultimoError: null, correoId: correo.id });
    }
    this.reqs.aplicar(requerimientoId, 'envioFallido', { intentos, maxIntentos: MAX_INTENTOS_ENVIO }, 'sistema', { ocNumero: oc.numero, intentos, error: ultimoError });
    return this.registrar({ requerimientoId, ocNumero: oc.numero, intentos, estado: 'ERROR', ultimoError, correoId: null });
  }

  /**
   * WI-043: envío de una OC sin requerimiento. Igual que API-020 (correo simulado con reintentos) pero sin expediente ni
   * cambios de estado, porque no hay requerimiento; el envío queda registrado con el id de la OC.
   */
  async enviarIndependiente(ocId: string): Promise<EnvioOC> {
    this.exigirCompras();
    const oc = this.ordenes.porId(ocId);
    if (!oc || oc.requerimientoId || oc.estado !== 'EMITIDA' || !oc.numero) throw new ServicioError('NO_ENCONTRADO', 'No hay una OC emitida sin requerimiento con ese id.');
    const prov = this.cot.proveedor(oc.proveedorId);
    if (!prov) throw new ServicioError('NO_ENCONTRADO', 'Proveedor de la OC no encontrado.');
    let intentos = 0;
    let ultimoError: string | null = null;
    while (intentos < MAX_INTENTOS_ENVIO) {
      intentos++;
      if (this.retardoMs > 0) await new Promise((res) => setTimeout(res, this.retardoMs));
      if (this.consumirFallo()) { ultimoError = `Fallo simulado del servidor de correo (intento ${intentos})`; continue; }
      const correo = this.outbox.encolar({
        requerimientoId: null, destinatario: prov.correo, asunto: `Orden de compra ${oc.numero}`, cuerpo: `Adjunto la orden de compra ${oc.numero}.`
      });
      return this.registrar({ requerimientoId: oc.id, ocNumero: oc.numero, intentos, estado: 'ENVIADO', ultimoError: null, correoId: correo.id });
    }
    return this.registrar({ requerimientoId: oc.id, ocNumero: oc.numero, intentos, estado: 'ERROR', ultimoError, correoId: null });
  }

  /** API-021: reenvío manual desde ERROR_ENVIO (TR-24 → OC_EMITIDA) y nuevo ciclo de intentos. */
  async reenviar(requerimientoId: string): Promise<EnvioOC> {
    this.exigirCompras();
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'ERROR_ENVIO' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `Solo se reenvía desde ERROR_ENVIO (actual: ${r.estado}).`);
    }
    this.reqs.aplicar(requerimientoId, 'reenviar', {}, undefined, { manual: true });
    return this.enviar(requerimientoId);
  }

  restablecer(): void {
    this._envios.set([]);
    this._fallos.set(0);
    borrarClave(CLAVE);
  }

  /** RULE-027/031: el PDF de la OC queda en el expediente (una sola vez; el reenvío reutiliza el documento). */
  private async asegurarPdf(requerimientoId: string, ocNumero: string): Promise<void> {
    if (this.expediente.documentosDe(requerimientoId).some((d) => d.tipo === 'ORDEN_COMPRA')) return;
    const oc = this.ordenes.ordenDe(requerimientoId)!;
    await this.expediente.agregarDocumento(
      requerimientoId,
      { tipo: 'ORDEN_COMPRA', titulo: `Orden de compra ${ocNumero}`, origen: 'SISTEMA', entidadOrigen: oc.id },
      { nombre: `${ocNumero}.pdf`, mime: 'application/pdf', bytes: this.construirPdf(oc, await cargarLogo('proveedor')) },
      `Generado por ${this.usuarios.actual().usuario}`
    );
  }

  /** PDF de una OC emitida: el guardado en el expediente (si lo hay) o, si no, se genera con los datos de la orden. */
  async pdfDe(ocId: string): Promise<Uint8Array | ArrayBuffer> {
    const oc = this.ordenes.porId(ocId);
    if (!oc || oc.estado !== 'EMITIDA' || !oc.numero) throw new ServicioError('NO_ENCONTRADO', 'La orden de compra no está emitida.');
    const doc = oc.requerimientoId ? this.expediente.documentosDe(oc.requerimientoId).find((d) => d.tipo === 'ORDEN_COMPRA') : undefined;
    const vigente = doc ? this.expediente.vigente(doc.id) : undefined;
    return (vigente ? await this.expediente.leerBinario(vigente) : null) ?? this.construirPdf(oc, await cargarLogo('proveedor'));
  }

  private construirPdf(oc: OrdenCompra, logo: LogoFcv | null): Uint8Array {
    const prov = this.cot.proveedor(oc.proveedorId)!;
    const sede = SEDES_ENTREGA[oc.sedeEntregaId!];
    const comprador = this.usuarios.usuarios.find((u) => u.usuario === oc.usuario)?.nombre ?? oc.usuario;
    return generarPdfOc({
      ocNumero: oc.numero ?? '', fecha: oc.fecha,
      proveedor: { nombre: prov.nombre, nit: prov.nit, direccion: prov.direccion ?? prov.ciudad, telefono: prov.telefono ?? '', correo: prov.correo },
      comprador: { nombre: comprador, telefono: '097 - 6796470 Ext. 3*053-3*054-3*055', fax: '(7) 6498606' },
      despacharA: `FCV- ${sede?.nombre ?? oc.sedeEntregaId ?? ''}`, terminosPago: oc.modalidadPago ?? '', ivaPct: oc.ivaPct, ubicacion: oc.ubicacionEntrega ?? undefined,
      lineas: lineasDeOc(oc).map((l) => {
        const prod = PRODUCTOS.find((p) => p.id === l.productoId);
        return {
          codigo: prod?.codigo ?? '—', descripcion: l.insumo, cantidad: l.cantidad, valorUnitario: l.valorUnitario,
          presentacion: PRESENTACIONES.find((p) => p.id === prod?.presentacionId)?.nombre ?? ''
        };
      })
    }, logo);
  }

  private consumirFallo(): boolean {
    const n = this._fallos();
    if (n <= 0) return false;
    if (Number.isFinite(n)) this._fallos.set(n - 1);
    return true;
  }

  private registrar(e: Omit<EnvioOC, 'id' | 'fecha'>): EnvioOC {
    const envio: EnvioOC = { ...e, id: generarUuid(), fecha: new Date().toISOString() };
    this._envios.update((l) => [...l, envio]);
    escribirJson(CLAVE, this._envios());
    return envio;
  }

  private exigirCompras(): void {
    if (this.usuarios.actor() !== 'ACT-05') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Compras puede enviar o reenviar la OC.');
    }
  }
}
