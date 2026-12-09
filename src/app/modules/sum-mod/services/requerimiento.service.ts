import { FirmaSolicitud, lineasRdcs10101 } from '../domain/pdf-solicitud';
import { Injectable, computed, inject, signal } from '@angular/core';
import { escribirJson, leerJson } from '../../../core/storage/safe-storage';
import {
  ContextoTransicion, EventoRequerimiento, EtapasRequerimiento, ResultadoTransicion, TransicionError
} from '../domain/etapas-requerimiento';
import { cantidadTotal } from '../domain/items-requerimiento';
import { estadoDeEtapa, EstadoAnterior, migrarEstado } from '../domain/migracion-estados';
import { ImpactoClinico, ModalidadConsumo, OrigenRequerimiento, SedeId, ACTORES_COMPRAS, Etapa, TipoProductoSolicitud, codigoTipoProducto, SolicitudPor, FormaFacturacion } from '../models/enums';
import { mencionaCirugia } from '../domain/cirugia';
import { USUARIOS } from '../data/seed.mock';
import { ContactoServicio, Requerimiento, RequerimientoItem } from '../models/requerimiento.model';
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
  /** Por defecto Insumo. */
  tipoProducto?: TipoProductoSolicitud;
  /** «Solicitud por:» Nuevo o Baja (por defecto Nuevo). */
  solicitudPor?: SolicitudPor;
  /** Obligatorio cuando la justificación menciona una cirugía: debe existir la atención. */
  numeroAtencion?: string | null;
  justificacion: string;
  impactoClinico: ImpactoClinico;
  /** Contacto del Jefe del Servicio y del solicitante (R-DCS 101-01). */
  contactos?: ContactoServicio;
  /** Insumos solicitados (grid R-DCS 101-01): al menos uno. */
  items: DatosItem[];
}

export interface DatosItem {
  productoId?: number | null;
  descripcionNuevo?: string | null;
  presentacionId: number;
  cantidad: number;
  modalidadConsumo: ModalidadConsumo;
  especificaciones?: string | null;
  nombrePaciente?: string | null;
  precioEstimado?: number | null;
  formaFacturacion?: FormaFacturacion;
  cantidadMensual?: number | null;
}

export interface ResultadoEnvio {
  requerimiento: Requerimiento;
  /** Existencia en sede de la primera línea (informativa). */
  existencia: number;
  /** Existencia en sede de cada línea, en el orden de la solicitud. */
  existencias: number[];
  ruta: 'DESPACHO' | 'APROBACION';
}

/**
 * Lee datos guardados antes de D-011 (estado de 20 valores, marcas de devolución) y los lleva al modelo vigente:
 * estado oficial + etapa + marca de cancelación. Los datos ya vigentes pasan sin cambios.
 */
export function migrarRequerimientos(datos: unknown[]): Requerimiento[] {
  return datos.map((d) => {
    const { devuelto: _d, motivoDevolucion: _m, nivelDevolucion: _n, ...r } = d as Record<string, unknown>;
    // D-014: una solicitud guardada con un solo insumo (`item`) pasa a la lista de insumos (`items`).
    if (!Array.isArray(r['items']) && r['item']) {
      r['items'] = [r['item']];
      delete r['item'];
    }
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
      solicitudPor: datos.solicitudPor ?? 'NUEVO',
      tipoProducto: datos.tipoProducto ?? 'INSUMO',
      atencion: this.atencionDe(datos),
      justificacion: datos.justificacion.trim(),
      impactoClinico: datos.impactoClinico,
      estado: 'PENDIENTE',
      etapa: 'BORRADOR',
      cancelacion: null,
      items: datos.items.map((i) => this.armarItem(i)),
      solicitanteUsuario: usuario,
      contactos: datos.contactos,
      fechaRegistro: ahora,
      fechaModifica: ahora,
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
    if (r.etapa === 'BORRADOR' || r.etapa === 'DEVUELTO') return true;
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
      solicitudPor: datos.solicitudPor ?? 'NUEVO', tipoProducto: datos.tipoProducto ?? 'INSUMO', atencion: this.atencionDe(datos),
      justificacion: datos.justificacion.trim(), impactoClinico: datos.impactoClinico, items: datos.items.map((i) => this.armarItem(i)),
      contactos: datos.contactos ?? actual.contactos,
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

    // Existencia informativa por línea (la primera se conserva en `existencia`).
    const existencias = r.items.map((i) => (i.productoId ? this.inventario.existenciaTotal(i.productoId, r.sedeId) : 0));
    const existencia = existencias[0] ?? 0;
    const ctx: ContextoTransicion = {
      // D-011: el stock ya no desvía a Despacho; Compras valida existencias en Aprobado.
      existencia: 0,
      cantidadSolicitada: cantidadTotal(r),
      nivelesActivos: this.aprobacion.nivelesActivos()
    };
    const final = this.aplicar(id, 'stockEvaluado', ctx, 'sistema', { existencia, existencias });
    return {
      requerimiento: final,
      existencia,
      existencias,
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

  /** TR-09: el Servicio corrige el requerimiento devuelto y lo reenvía; vuelve a Pendiente en el nivel 1. */
  corregirReenviar(id: string): Requerimiento {
    this.exigirServicioSolicitante();
    const r = this.obtener(id);
    this.validar(this.aDatos(r));
    return this.aplicar(id, 'corregirReenviar', { datosCompletos: true, nivelesActivos: this.aprobacion.nivelesActivos() });
  }

  /** TR-10e: el Jefe de Compras asigna un auxiliar (responsable y fecha de asignación). */
  asignar(id: string, auxiliarId: string, fecha?: string): Requerimiento {
    if (this.usuarios.actor() !== 'ACT-15') {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Solo el Jefe de Compras asigna requerimientos.');
    }
    if (!USUARIOS.some((u) => u.usuario === auxiliarId && u.actor === 'ACT-05')) {
      throw new ServicioError('VALIDACION', 'Elige un Auxiliar de Compras.', ['auxiliarId']);
    }
    this.aplicar(id, 'asignar', { auxiliarId }, undefined, { auxiliarId });
    const nuevo = { ...this.obtener(id), auxiliarId, fechaAsignacion: fecha ? new Date(fecha + 'T12:00:00').toISOString() : new Date().toISOString() };
    this.reemplazar(nuevo);
    return nuevo;
  }

  /** RULE-027: el formulario enviado queda en el expediente como R-DCS 101-01 (v1 al enviar; una versión más por cada firma). */
  async registrarFormulario(r: Requerimiento, _existencia?: number): Promise<void> {
    await this.documentarFormato(r, [], 'Solicitud enviada');
  }

  /** Genera/versiona el formato R-DCS 101-01 con las firmas registradas hasta ahora. */
  async documentarFormato(r: Requerimiento, firmas: FirmaSolicitud[], comentario: string): Promise<void> {
    const lineas = lineasRdcs10101({
      req: r,
      servicio: this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? '',
      prioridad: this.catalogo.prioridades().find((p) => p.id === r.prioridadId)?.nombre ?? String(r.prioridadId),
      producto: (id) => this.catalogo.producto(id)?.nombre ?? String(id),
      presentacion: (id) => this.catalogo.presentaciones().find((p) => p.id === id)?.nombre ?? '',
      firmas,
      cargosFirma: this.aprobacion.niveles().filter((c) => c.activo).map((c) => ({ nivel: c.nivel, cargo: c.nombre.replace(/^Aprobación (del |de )?/, '') }))
    });
    await this.expediente.registrarVersionSistema(
      r.id,
      { tipo: 'FORMULARIO_REQUERIMIENTO', titulo: `Formato R-DCS 101-01 ${r.numero}`, entidadOrigen: r.id },
      lineas,
      comentario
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

  /** Carga los casos de demo (WI-042); la numeración sigue desde `secuencia`. */
  cargarDemo(lista: Requerimiento[], secuencia: number): void {
    this.guardar(lista);
    escribirJson(CLAVE_SEQ, secuencia);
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
    if (d.contactos) {
      const c = d.contactos;
      const correo = (v: string) => !v?.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
      if (!correo(c.jefeCorreo)) faltan.push('jefeCorreo');
      if (!correo(c.solicitanteCorreo)) faltan.push('solicitanteCorreo');
    }
    if (!d.items?.length) faltan.push('insumo');
    for (const i of d.items ?? []) {
      if (!(i.cantidad > 0)) faltan.push('cantidad');
      if (!i.modalidadConsumo) faltan.push('modalidadConsumo');
      if (!i.formaFacturacion) faltan.push('formaFacturacion');
      if (i.modalidadConsumo === 'CONSTANTE' && !(i.cantidadMensual && i.cantidadMensual > 0)) faltan.push('cantidadMensual');
      if (!i.presentacionId) faltan.push('presentacionId');
      if (!i.productoId && !i.descripcionNuevo?.trim()) faltan.push('insumo');
    }
    if (faltan.length) {
      throw new ServicioError('VALIDACION', `Datos obligatorios incompletos: ${[...new Set(faltan)].join(', ')}.`, [...new Set(faltan)]);
    }
    const codificados = d.items.map((i) => i.productoId).filter((p): p is number => !!p);
    if (new Set(codificados).size !== codificados.length) {
      throw new ServicioError('VALIDACION', 'Un insumo no puede repetirse en la solicitud: ajusta su cantidad.', ['insumo']);
    }
    for (const productoId of codificados) {
      const p = this.catalogo.producto(productoId);
      if (!p || p.tipoProducto !== codigoTipoProducto(d.tipoProducto)) {
        throw new ServicioError('PRODUCTO_FUERA_ALCANCE', 'El producto no corresponde al tipo de producto de la solicitud.', ['insumo']);
      }
    }
    if (mencionaCirugia(d.justificacion) && !this.catalogo.atencion(d.numeroAtencion ?? '')) {
      throw new ServicioError('VALIDACION', 'La justificación menciona una cirugía: ingresa un número de atención existente.', ['numeroAtencion']);
    }
  }

  /** Datos del paciente de la atención, solo cuando la justificación menciona una cirugía. */
  private atencionDe(d: DatosRequerimiento) {
    return mencionaCirugia(d.justificacion) ? this.catalogo.atencion(d.numeroAtencion ?? '') : null;
  }

  private armarItem(d: DatosItem): RequerimientoItem {
    const productoId = d.productoId ?? null;
    return {
      productoId,
      descripcionNuevo: productoId ? null : (d.descripcionNuevo?.trim() ?? null),
      cantidad: d.cantidad,
      presentacionId: d.presentacionId,
      modalidadConsumo: d.modalidadConsumo,
      especificaciones: d.especificaciones?.trim() || null,
      nombrePaciente: d.nombrePaciente?.trim() || null,
      precioEstimado: d.precioEstimado && d.precioEstimado > 0 ? d.precioEstimado : null,
      formaFacturacion: d.formaFacturacion,
      cantidadMensual: d.modalidadConsumo === 'CONSTANTE' ? d.cantidadMensual ?? null : null,
      esNuevo: !productoId
    };
  }

  private aDatos(r: Requerimiento): DatosRequerimiento {
    return {
      sedeId: r.sedeId, ubicacionId: r.ubicacionId, prioridadId: r.prioridadId, origen: r.origen,
      solicitudPor: r.solicitudPor ?? 'NUEVO', tipoProducto: r.tipoProducto ?? 'INSUMO', numeroAtencion: r.atencion?.numero ?? null,
      justificacion: r.justificacion, impactoClinico: r.impactoClinico, contactos: r.contactos, items: r.items.map((i) => ({ ...i, formaFacturacion: i.formaFacturacion ?? 'CONSUMO' }))
    };
  }

  private siguienteNumero(): string {
    const n = leerJson<number>(CLAVE_SEQ, 0) + 1;
    escribirJson(CLAVE_SEQ, n);
    return String(n);
  }

  private reemplazar(r: Requerimiento): void {
    this.guardar(this._lista().map((x) => (x.id === r.id ? r : x)));
  }

  private guardar(l: Requerimiento[]): void {
    this._lista.set(l);
    escribirJson(CLAVE, l);
  }
}
