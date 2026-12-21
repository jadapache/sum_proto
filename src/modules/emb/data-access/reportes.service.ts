import { Injectable, computed, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '@sahi/common';
import { MedidaNoAplicada, medidasNoAplicadas, RelacionTercero, relacionesPorTercero } from '../domain/reporte-entidades';
import { LiquidacionService } from './liquidacion.service';
import { MedidaService } from './medida.service';

const CLAVE = 'emb.reportes.v1';
const USUARIO_DEMO = 'Profesional de nómina';

export interface Constancia {
  fecha: string;
  usuario: string;
  /** Número de transferencia, de título judicial o correo al que se envió. */
  referencia: string;
}

interface Estado {
  /** Relaciones enviadas, por `periodo|terceroId`. */
  envios: Record<string, Constancia>;
  /** Comprobantes de pago, por `periodo|terceroId` (retenciones) o `periodo|medidaId` (depósitos). */
  comprobantes: Record<string, Constancia>;
  /** Visto bueno de Jurídico Laboral al oficio, por `periodo|medidaId`. */
  vistosBuenos: Record<string, Constancia>;
  /** Oficios enviados a la entidad, por `periodo|medidaId`. */
  oficios: Record<string, Constancia>;
}

const VACIO: Estado = { envios: {}, comprobantes: {}, vistosBuenos: {}, oficios: {} };

/**
 * Reportes a entidades (WI-056, RM-EMB-006b): relación de retenciones por tercero con su envío, comprobantes de pago al
 * expediente de la medida y oficios de respuesta de las medidas no aplicadas. Todo se habilita al cerrar el periodo.
 */
@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly liq = inject(LiquidacionService);
  private readonly medidasSvc = inject(MedidaService);
  private readonly estado = signal<Estado>({ ...VACIO, ...leerJson<Partial<Estado>>(CLAVE, {}) });

  readonly periodo = this.liq.periodo;
  readonly cerrado = this.liq.cerrado;

  readonly relaciones = computed<readonly RelacionTercero[]>(() => relacionesPorTercero(this.liq.lineas(), this.medidasSvc.medidas(), this.medidasSvc.terceros()));
  readonly noAplicadas = computed<readonly MedidaNoAplicada[]>(() =>
    medidasNoAplicadas(this.liq.lineas(), this.medidasSvc.medidas(), this.medidasSvc.terceros(), this.medidasSvc.colaboradores(), this.periodo()),
  );

  private clave(id: string): string {
    return `${this.periodo()}|${id}`;
  }

  envio = (terceroId: string): Constancia | null => this.estado().envios[this.clave(terceroId)] ?? null;
  comprobante = (id: string): Constancia | null => this.estado().comprobantes[this.clave(id)] ?? null;
  vistoBueno = (medidaId: string): Constancia | null => this.estado().vistosBuenos[this.clave(medidaId)] ?? null;
  oficioEnviado = (medidaId: string): Constancia | null => this.estado().oficios[this.clave(medidaId)] ?? null;

  /** Envía la relación a la entidad (simulado: queda la constancia y el expediente de cada medida). Solo con el periodo cerrado. */
  enviarRelacion(terceroId: string, ahora = new Date()): boolean {
    const r = this.relaciones().find((x) => x.terceroId === terceroId);
    if (!r || !this.cerrado() || !r.correo || this.envio(terceroId)) return false;
    this.poner('envios', terceroId, r.correo, ahora);
    for (const d of r.detalle) this.medidasSvc.anotarExpediente(d.medidaId, `Relación de retenciones del periodo ${this.periodo()} enviada a ${r.nombre}.`, undefined, ahora);
    return true;
  }

  /** Adjunta el comprobante de pago (transferencia o título judicial) al expediente de las medidas. `id` es el tercero (retenciones) o la medida (depósitos). */
  registrarComprobante(id: string, medidaIds: readonly string[], referencia: string, ahora = new Date()): boolean {
    const ref = referencia.trim();
    if (!this.cerrado() || !ref || medidaIds.length === 0) return false;
    this.poner('comprobantes', id, ref, ahora);
    for (const m of medidaIds) this.medidasSvc.anotarExpediente(m, `Comprobante de pago del periodo ${this.periodo()} adjuntado: ${ref}.`, ref, ahora);
    return true;
  }

  darVistoBueno(medidaId: string, ahora = new Date()): boolean {
    if (!this.cerrado() || !this.noAplicadas().some((n) => n.medidaId === medidaId) || this.vistoBueno(medidaId)) return false;
    this.poner('vistosBuenos', medidaId, 'Jurídico Laboral', ahora);
    return true;
  }

  /** El oficio solo sale con el visto bueno de Jurídico Laboral (RULE-EMB-053). */
  enviarOficio(medidaId: string, ahora = new Date()): boolean {
    const n = this.noAplicadas().find((x) => x.medidaId === medidaId);
    if (!n || !n.correo || !this.vistoBueno(medidaId) || this.oficioEnviado(medidaId)) return false;
    this.poner('oficios', medidaId, n.correo, ahora);
    this.medidasSvc.anotarExpediente(medidaId, `Oficio de respuesta del periodo ${this.periodo()} enviado a ${n.entidad}: ${n.motivo}.`, undefined, ahora);
    return true;
  }

  restablecer(): void {
    borrarClave(CLAVE);
    this.estado.set({ ...VACIO });
  }

  private poner(grupo: keyof Estado, id: string, referencia: string, ahora: Date): void {
    this.estado.update((e) => ({ ...e, [grupo]: { ...e[grupo], [this.clave(id)]: { fecha: ahora.toISOString(), usuario: USUARIO_DEMO, referencia } } }));
    escribirJson(CLAVE, this.estado());
  }
}
