import { Injectable, computed, inject, signal } from '@angular/core';
import { escribirJson, leerJson } from '../../../core/storage/safe-storage';
import {
  ContextoTransicion, EventoRequerimiento, EtapasRequerimiento, ResultadoTransicion, TransicionError
} from '../domain/etapas-requerimiento';
import { estadoDeEtapa, EstadoAnterior, migrarEstado } from '../domain/migracion-estados';
import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento, SedeId, ACTORES_COMPRAS, Etapa } from '../models/enums';
import { Requerimiento, RequerimientoItem } from '../models/requerimiento.model';
import { AprobacionService } from './aprobacion.service';
import { CatalogoService } from './catalogo.service';
import { ExpedienteService } from './expediente.service';
import { InventarioService } from './inventario.service';
import { ServicioError } from './servicio-error';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

const CLAVE = 'sum.requerimientos.v1';
const CLAVE_SEQ = 'sum.requerimientos.seq.v1';

/** A24 API-001..004. Persistencia local (D-002). */
export interface DatosRequerimiento {
  sedeId: SedeId;
  ubicacionId: number;
  prioridadId: number;
  origen: OrigenRequerimiento;
  justificacion: string;
  impactoClinico: ImpactoClinico;
  item: {
    productoId?: number | null;
    descripcionNuevo?: string | null;
    presentacionId: number;
    cantidad: number;
    modalidadConsumo: ModalidadConsumo;
  };
}

export interface ResultadoEnvio {
  requerimiento: Requerimiento;
  existencia: number;
  ruta: 'DESPACHO' | 'APROBACION';
}

/**
 * Lee datos guardados antes de D-011 (estado de 20 valores, marcas de devolución) y los lleva al modelo vigente:
 * estado oficial + etapa + marca de cancelación. Los datos ya vigentes pasan sin cambios.
 */
export function migrarRequerimientos(datos: unknown[]): Requerimiento[] {
  return datos.map((d) => {
    const { devuelto: _d, motivoDevolucion: _m, nivelDevolucion: _n, ...r } = d as Record<string, unknown>;
    // Datos del modelo de etapas: el estado oficial se recalcula de la etapa (D-014 cambió el vocabulario).
    if (typeof r['etapa'] === 'string') return { ...r, estado: estadoDeEtapa(r['etapa'] as Etapa) } as unknown as Requerimiento;
    const m = migrarEstado(r['estado'] as EstadoAnterior);
    return {
      ...r,
      estado: m.estado,
      etapa: m.etapa,
      cancelacion: m.cancelada
        ? { fecha: String(r['fechaModifica'] ?? ''), motivo: 'Migrada del modelo anterior', actor: 'ACT-01', usuario: String(r['solicitanteUsuario'] ?? '') }
        : null
    } as unknown as Requerimiento;
  });
}

@Injectable({ providedIn: 'root' })
export class RequerimientoService {
  private readonly traza = inject(TrazabilidadService);
  private readonly catalogo = inject(CatalogoService);
  private readonly inventario = inject(InventarioService);
  private readonly aprobacion = inject(AprobacionService);
  private readonly usuarios = inject(UsuarioService);
  private readonly expediente = inject(ExpedienteService);

  private readonly _lista = signal<Requerimiento[]>(migrarRequerimientos(leerJson<unknown[]>(CLAVE, [])));
  readonly lista = this._lista.asReadonly();
  /** Solicitudes no canceladas: las que aún admiten trabajo en las pantallas de proceso. */
  readonly activas = computed(() => this._lista().filter((r) => !r.cancelacion));

  obtener(id: string): Requerimiento {
    const r = this._lista().find((x) => x.id === id);
    if (!r) throw new ServicioError('NO_ENCONTRADO', `Requerimiento ${id} no existe.`);
    return r;
  }

  /** API-001. Crea en BORRADOR. Valida campos (RULE-001) y alcance de producto (RULE-024). */
  crear(datos: DatosRequerimiento): Requerimiento {
    this.exigirServicioSolicitante();
    this.validar(datos);
    const ahora = new Date().toISOString();
    const usuario = this.usuarios.actual().usuario;
    const r: Requerimiento = {
      id: crypto.randomUUID(),
      numero: this.siguienteNumero(),
      ubicacionId: datos.ubicacionId,
      sedeId: datos.sedeId,
      prioridadId: datos.prioridadId,
      origen: datos.origen,
      justificacion: datos.justificacion.trim(),
      impactoClinico: datos.impactoClinico,
      estado: 'SOLICITADO',
      etapa: 'BORRADOR',
      cancelacion: null,
      item: this.armarItem(datos),
      solicitanteUsuario: usuario,
      fechaRegistro: ahora,
      fechaModifica: ahora,
      tipoCompraId: null,
      nivelAprobacionActual: null
    };
    this.guardar([...this._lista(), r]);
    this.traza.registrar({
      requerimientoId: r.id, estadoAnterior: null, estadoNuevo: 'BORRADOR', evento: 'crear', usuario,
      detalle: { numero: r.numero }
    });
    return r;
  }

  /** ¿Se puede editar? En BORRADOR, o en Pendiente mientras no haya firmado el primer nivel (D-011). */
  editable(r: Requerimiento): boolean {
    if (r.cancelacion) return false;
    if (r.etapa === 'BORRADOR') return true;
    if (r.etapa !== 'PENDIENTE_APROBACION') return false;
    const primero = [...this.aprobacion.nivelesActivos()].sort((a, b) => a - b)[0];
    return r.nivelAprobacionActual === primero;
  }

  /** API-002 (PUT). En BORRADOR o en Pendiente antes de la primera firma (STATE-001, D-011). */
  editar(id: string, datos: DatosRequerimiento): Requerimiento {
    this.exigirServicioSolicitante();
    const actual = this.obtener(id);
    if (!this.editable(actual)) {
      throw new ServicioError('ESTADO_INVALIDO', `No se puede editar un requerimiento en ${actual.etapa} una vez iniciadas las firmas.`);
    }
    this.validar(datos);
    const nuevo: Requerimiento = {
      ...actual,
      ubicacionId: datos.ubicacionId, sedeId: datos.sedeId, prioridadId: datos.prioridadId, origen: datos.origen,
      justificacion: datos.justificacion.trim(), impactoClinico: datos.impactoClinico, item: this.armarItem(datos),
      fechaModifica: new Date().toISOString()
    };
    this.reemplazar(nuevo);
    this.traza.registrar({
      requerimientoId: id, estadoAnterior: actual.etapa, estadoNuevo: actual.etapa, evento: 'editar',
      usuario: this.usuarios.actual().usuario
    });
    return nuevo;
  }

  /** API-002 (cancelar) → TR-02/TR-02b. Solo el Servicio; en Pendiente exige motivo (D-011). */
  cancelar(id: string, motivo = ''): Requerimiento {
    this.exigirServicioSolicitante();
    const m = motivo.trim();
    return this.aplicar(id, 'cancelar', { motivo: m }, undefined, m ? { motivo: m } : null);
  }

  /**
   * API-003 enviar: TR-01 y luego la evaluación de stock del sistema (TR-03/TR-04, RULE-002/003).
   * Existencia parcial se trata como insuficiente (PROPUESTO, Q-021).
   */
  enviar(id: string): ResultadoEnvio {
    this.exigirServicioSolicitante();
    const r = this.obtener(id);
    this.validar(this.aDatos(r));
    this.aplicar(id, 'enviar', { datosCompletos: true });

    const prod = r.item.productoId;
    const existencia = prod ? this.inventario.existenciaTotal(prod, r.sedeId) : 0;
    const ctx: ContextoTransicion = {
      // D-011: el stock ya no desvía a Despacho; Compras valida existencias en En Revisión.
      existencia: 0,
      cantidadSolicitada: r.item.cantidad,
      nivelesActivos: this.aprobacion.nivelesActivos()
    };
    const final = this.aplicar(id, 'stockEvaluado', ctx, 'sistema', { existencia });
    return {
      requerimiento: final,
      existencia,
      ruta: 'APROBACION'
    };
  }

  /** Aplica un evento de la máquina de estados, persiste y registra trazabilidad (RULE-023). */
  aplicar(
    id: string,
    evento: EventoRequerimiento,
    ctx: ContextoTransicion,
    usuario = this.usuarios.actual().usuario,
    detalle: Record<string, unknown> | null = null
  ): Requerimiento {
    const actual = this.obtener(id);
    if (evento === 'enviarRFQ' && ctx.tipoCompraId == null) {
      throw new ServicioError('TIPO_COMPRA_REQUERIDO', 'Asigna el tipo de compra antes de enviar la RFQ (RULE-030).');
    }
    let res: ResultadoTransicion;
    try {
      if (actual.cancelacion) throw new ServicioError('ESTADO_INVALIDO', 'La solicitud está cancelada.');
      res = EtapasRequerimiento.transicionar(actual.etapa, evento, ctx);
    } catch (e) {
      if (e instanceof TransicionError) {
        throw new ServicioError(
          e.code === 'MOTIVO_OBLIGATORIO' ? 'OBSERVACION_REQUERIDA' : e.code === 'TRANSICION_NO_PERMITIDA' ? 'ESTADO_INVALIDO' : 'VALIDACION',
          e.message
        );
      }
      throw e;
    }
    const ahora = new Date().toISOString();
    const nuevo: Requerimiento = {
      ...actual,
      estado: estadoDeEtapa(res.destino),
      etapa: res.destino,
      cancelacion: res.cancelacion
        ? { fecha: ahora, motivo: (ctx.motivo ?? '').trim(), actor: this.usuarios.actor(), usuario }
        : actual.cancelacion,
      fechaModifica: ahora,
      nivelAprobacionActual: res.nivelAprobacion !== undefined ? res.nivelAprobacion : actual.nivelAprobacionActual
    };
    this.reemplazar(nuevo);
    this.traza.registrar({
      requerimientoId: id, estadoAnterior: actual.etapa, estadoNuevo: res.destino, evento,
      transicionId: res.transicionId, usuario, detalle
    });
    return nuevo;
  }

  /** TR-10a: Compras asigna el tipo de compra del catálogo provisional (RULE-030, Q-031). */
  asignarTipoCompra(id: string, tipoCompraId: number): Requerimiento {
    if (!ACTORES_COMPRAS.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo Compras puede asignar el tipo de compra.');
    }
    if (!this.catalogo.tiposCompra().some((t) => t.id === tipoCompraId)) {
      throw new ServicioError('VALIDACION', 'Tipo de compra inválido.', ['tipoCompraId']);
    }
    this.aplicar(id, 'asignarTipoCompra', { tipoCompraId }, undefined, { tipoCompraId });
    const nuevo = { ...this.obtener(id), tipoCompraId };
    this.reemplazar(nuevo);
    return nuevo;
  }

  /** RULE-027: el formulario enviado (o reenviado) queda como documento del sistema en el expediente. */
  async registrarFormulario(r: Requerimiento, existencia: number): Promise<void> {
    await this.expediente.registrarDocumentoSistema(
      r.id,
      { tipo: 'FORMULARIO_REQUERIMIENTO', titulo: `Formulario de requerimiento ${r.numero}`, entidadOrigen: r.id },
      [
        `REQ-ID: ${r.numero}`, `Sede: ${r.sedeId}`, `Prioridad: ${r.prioridadId}`, `Origen: ${r.origen}`,
        `Insumo: ${r.item.productoId ?? r.item.descripcionNuevo}`, `Cantidad: ${r.item.cantidad}`,
        `Modalidad: ${r.item.modalidadConsumo}`, `Impacto clinico: ${r.impactoClinico}`,
        `Justificacion: ${r.justificacion}`, `Existencia evaluada: ${existencia}`, `Estado: ${r.etapa}`
      ]
    );
  }


  /** "Actualizar": relee el almacenamiento local (p. ej. cambios hechos en otra pestaña). */
  recargar(): void {
    this._lista.set(migrarRequerimientos(leerJson<unknown[]>(CLAVE, [])));
  }

  restablecer(): void {
    this._lista.set([]);
    escribirJson(CLAVE, []);
    escribirJson(CLAVE_SEQ, 0);
  }

  // ---- internos ----

  /** Crear/editar/enviar/cancelar son acciones del Servicio solicitante (ACT-01, A14). */
  private exigirServicioSolicitante(): void {
    if (this.usuarios.actor() !== 'ACT-01') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Servicio solicitante puede realizar esta acción.');
    }
  }

  private validar(d: DatosRequerimiento): void {
    const faltan: string[] = [];
    if (!d.ubicacionId) faltan.push('ubicacionId');
    if (!d.sedeId) faltan.push('sedeId');
    if (!d.prioridadId) faltan.push('prioridadId');
    if (!d.justificacion?.trim()) faltan.push('justificacion');
    if (d.justificacion && d.justificacion.length > 2000) faltan.push('justificacion');
    if (!d.impactoClinico) faltan.push('impactoClinico');
    if (!d.item) faltan.push('item');
    else {
      if (!(d.item.cantidad > 0)) faltan.push('cantidad');
      if (!d.item.modalidadConsumo) faltan.push('modalidadConsumo');
      if (!d.item.presentacionId) faltan.push('presentacionId');
      if (!d.item.productoId && !d.item.descripcionNuevo?.trim()) faltan.push('insumo');
    }
    if (faltan.length) {
      throw new ServicioError('VALIDACION', `Datos obligatorios incompletos: ${[...new Set(faltan)].join(', ')}.`, [...new Set(faltan)]);
    }
    if (d.item.productoId) {
      const p = this.catalogo.producto(d.item.productoId);
      if (!p || p.tipoProducto !== 3) {
        throw new ServicioError('PRODUCTO_FUERA_ALCANCE', 'Solo se permiten insumos médicos (tipo 3).', ['insumo']);
      }
    }
  }

  private armarItem(d: DatosRequerimiento): RequerimientoItem {
    const productoId = d.item.productoId ?? null;
    return {
      productoId,
      descripcionNuevo: productoId ? null : (d.item.descripcionNuevo?.trim() ?? null),
      cantidad: d.item.cantidad,
      presentacionId: d.item.presentacionId,
      modalidadConsumo: d.item.modalidadConsumo,
      esNuevo: !productoId
    };
  }

  private aDatos(r: Requerimiento): DatosRequerimiento {
    return {
      sedeId: r.sedeId, ubicacionId: r.ubicacionId, prioridadId: r.prioridadId, origen: r.origen,
      justificacion: r.justificacion, impactoClinico: r.impactoClinico, item: { ...r.item }
    };
  }

  private siguienteNumero(): string {
    const n = leerJson<number>(CLAVE_SEQ, 0) + 1;
    escribirJson(CLAVE_SEQ, n);
    return `REQ-${new Date().getFullYear()}-${String(n).padStart(5, '0')}`;
  }

  private reemplazar(r: Requerimiento): void {
    this.guardar(this._lista().map((x) => (x.id === r.id ? r : x)));
  }

  private guardar(l: Requerimiento[]): void {
    this._lista.set(l);
    escribirJson(CLAVE, l);
  }
}
