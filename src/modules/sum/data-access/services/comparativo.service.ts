import { ACTORES_COMPRAS } from '../../domain/models/enums';
import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '@sahi/common';
import { BaseMenorValor, FilaComparativo, SeleccionComparativo } from '../../domain/models/comparativo.model';
import { Oferta } from '../../domain/models/cotizacion.model';
import { Requerimiento, RequerimientoItem } from '../../domain/models/requerimiento.model';
import { CotizacionService } from './cotizacion.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { preciosPorLinea } from '../../domain/items-requerimiento';

const CLAVE_SEL = 'sum.comparativo.selecciones.v1';
const CLAVE_BASE = 'sum.comparativo.base.v1';

/**
 * Comparativo, adjudicación y sobrecosto (A24 API-014/015; RULE-010/011; TR-14, TR-15).
 * La aprobación de Gerencia (TR-16/17) la resuelve `AprobacionFlujoService`.
 */
@Injectable({ providedIn: 'root' })
export class ComparativoService {
  private readonly reqs = inject(RequerimientoService);
  private readonly cot = inject(CotizacionService);
  private readonly expediente = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _base = signal<BaseMenorValor>(leerJson<BaseMenorValor>(CLAVE_BASE, 'TOTAL_IVA'));
  private readonly _selecciones = signal<SeleccionComparativo[]>(leerJson<SeleccionComparativo[]>(CLAVE_SEL, []));
  readonly base = this._base.asReadonly();
  readonly selecciones = this._selecciones.asReadonly();

  /** Base de "menor valor" configurable (Q-016). */
  fijarBase(b: BaseMenorValor): void {
    this._base.set(b);
    escribirJson(CLAVE_BASE, b);
  }

  /** Requerimientos con ofertas cerradas, listos para comparar. */
  pendientes(): Requerimiento[] {
    return this.reqs.activas().filter((r) => r.etapa === 'EN_COMPARATIVO');
  }

  seleccionDe(requerimientoId: string): SeleccionComparativo | undefined {
    return this._selecciones().filter((s) => s.requerimientoId === requerimientoId).at(-1);
  }

  /** Valor comparable de una oferta según la base (RULE-010). */
  valorComparable(o: Oferta, cantidad: number | RequerimientoItem[], base: BaseMenorValor = this._base()): number {
    const lineas = typeof cantidad === 'number' ? [{ cantidad }] : cantidad;
    const precios = preciosPorLinea(o, lineas.length);
    const suma = (f: (precio: number, cant: number) => number) => lineas.reduce((a, l, i) => a + f(precios[i], l.cantidad), 0);
    // Con varias líneas (WI-024) se suma cada línea con su precio; UNITARIO suma los valores unitarios.
    if (base === 'UNITARIO') return redondear(precios.reduce((a, p) => a + p, 0));
    if (base === 'TOTAL_IVA') return redondear(suma((p, c) => p * c * (1 + o.ivaPct / 100)));
    return redondear(suma((p, c) => p * c * (1 - o.descuentoPct / 100) * (1 + o.ivaPct / 100)));
  }

  /** Comparativo ordenado de menor a mayor; la primera fila es la sugerida (RULE-010). */
  filas(requerimientoId: string): FilaComparativo[] {
    const r = this.reqs.obtener(requerimientoId);
    const base = this._base();
    const filas = this.cot.ofertasDe(requerimientoId).map((o) => ({
      ofertaId: o.id, proveedorId: o.proveedorId, proveedor: this.cot.proveedor(o.proveedorId)?.nombre ?? String(o.proveedorId),
      valorUnitario: o.valorUnitario, ivaPct: o.ivaPct, descuentoPct: o.descuentoPct, formaPago: o.formaPago,
      tiempoEntregaDias: o.tiempoEntregaDias, garantia: o.garantia, validezDias: o.validezDias,
      valorComparable: this.valorComparable(o, r.items, base), esMenor: false
    }));
    filas.sort((a, b) => a.valorComparable - b.valorComparable);
    const menor = filas[0]?.valorComparable;
    return filas.map((f) => ({ ...f, esMenor: f.valorComparable === menor }));
  }

  /**
   * API-014/015: Compras selecciona una oferta. Menor valor → TR-14 (ADJUDICADO). Otra → exige
   * justificación (RULE-011) y TR-15 (PENDIENTE_APROB_SOBRECOSTO).
   */
  async seleccionar(requerimientoId: string, ofertaId: string, justificacion = ''): Promise<Requerimiento> {
    if (!ACTORES_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Compras puede seleccionar la oferta.');
    }
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'EN_COMPARATIVO' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `La selección se hace en EN_COMPARATIVO (actual: ${r.estado}).`);
    }
    const filas = this.filas(requerimientoId);
    const elegida = filas.find((f) => f.ofertaId === ofertaId);
    if (!elegida) throw new ServicioError('VALIDACION', 'La oferta no pertenece al requerimiento.', ['ofertaId']);
    const menor = filas[0];
    const esMenor = elegida.esMenor;
    const just = justificacion.trim();
    if (!esMenor && !just) {
      throw new ServicioError('JUSTIFICACION_REQUERIDA', 'Seleccionar una oferta distinta de la de menor valor exige justificación (RULE-011).', ['justificacion']);
    }
    const usuario = this.usuarios.actual().usuario;
    const sel: SeleccionComparativo = {
      requerimientoId, ofertaId, proveedorId: elegida.proveedorId, base: this._base(),
      valorSeleccionado: elegida.valorComparable, valorMenor: menor.valorComparable, esMenorValor: esMenor,
      justificacion: esMenor ? null : just, usuario, fecha: new Date().toISOString()
    };
    const detalle = { ofertaId, proveedorId: elegida.proveedorId, base: sel.base, valorSeleccionado: sel.valorSeleccionado, valorMenor: sel.valorMenor };
    // WI-030: adjudica directo; si no es el menor valor basta la justificación (sin aprobación adicional).
    const nuevo = this.reqs.aplicar(requerimientoId, 'adjudicar', { seleccionEsMenorValor: esMenor, justificacion: just }, usuario, esMenor ? detalle : { ...detalle, justificacion: just });
    this._selecciones.update((l) => [...l, sel]);
    escribirJson(CLAVE_SEL, this._selecciones());
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'COMPARATIVO', titulo: `Comparativo ${r.numero}`, entidadOrigen: requerimientoId },
      [`REQ-ID: ${r.numero}`, `Base de comparacion: ${sel.base}`,
        ...filas.map((f) => `${f.proveedor}: ${f.valorComparable}${f.esMenor ? ' (menor)' : ''}${f.ofertaId === ofertaId ? ' [seleccionada]' : ''}`),
        `Resultado: ${esMenor ? 'Adjudicado (menor valor)' : 'Adjudicado con justificacion (no es el menor valor)'}`, `Usuario: ${usuario}`]
    );
    if (!esMenor) {
      await this.expediente.registrarDocumentoSistema(
        requerimientoId,
        { tipo: 'JUSTIFICACION_SOBRECOSTO', titulo: `Justificación de sobrecosto ${r.numero}`, entidadOrigen: requerimientoId },
        [`REQ-ID: ${r.numero}`, `Seleccionada: ${elegida.proveedor} (${sel.valorSeleccionado})`, `Menor: ${menor.proveedor} (${sel.valorMenor})`, `Justificacion: ${just}`]
      );
    }
    return nuevo;
  }

  restablecer(): void {
    this._selecciones.set([]);
    this._base.set('TOTAL_IVA');
    borrarClave(CLAVE_SEL);
    borrarClave(CLAVE_BASE);
  }

  /** Carga las adjudicaciones de los casos de demo (WI-042). */
  cargarDemo(selecciones: SeleccionComparativo[]): void {
    this._selecciones.set(selecciones);
    escribirJson(CLAVE_SEL, selecciones);
  }
}

function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}
