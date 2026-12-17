import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, generarUuid, leerJson } from '@sahi/common';
import { PRODUCTOS } from '../data/seed.mock';
import { PROVEEDORES } from '../data/proveedores.mock';
import { DatosCodigo, ProductoCatalogado, ProductoProveedor, ProductoSede, SEDES_ACTIVACION } from '../../domain/models/catalogacion.model';
import { DatosProductoSolicitud, SolicitudCodigo, SoportesSolicitud, soportesCompletos } from '../../domain/models/solicitud-codigo.model';
import { SedeId, ACTORES_COMPRAS, ActorId, TIPOS_PRODUCTO } from '../../domain/models/enums';
import { Requerimiento } from '../../domain/models/requerimiento.model';
import { ComparativoService } from './comparativo.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { SolicitudCodigoService } from './solicitud-codigo.service';
import { UsuarioService } from './usuario.service';

const CLAVE_PROD = 'sum.catalogacion.productos.v1';
const CLAVE_SEDES = 'sum.catalogacion.sedes.v1';
const CLAVE_PROV = 'sum.catalogacion.proveedores.v1';
const ID_INICIAL = 5001;

/**
 * Catalogación (A24 API-016/017; RULE-013..015; TR-18..20). Crea el código del insumo nuevo, lo activa
 * en todas las sedes y lo asocia al proveedor adjudicado en una sola operación atómica. Para un
 * insumo ya codificado, solo asocia el proveedor (FEATURE-017).
 */
@Injectable({ providedIn: 'root' })
export class CatalogacionService {
  private readonly reqs = inject(RequerimientoService);
  private readonly solicitudes = inject(SolicitudCodigoService);
  private readonly comparativo = inject(ComparativoService);
  private readonly expediente = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);

  private readonly _productos = signal<ProductoCatalogado[]>(leerJson<ProductoCatalogado[]>(CLAVE_PROD, []));
  private readonly _sedes = signal<ProductoSede[]>(leerJson<ProductoSede[]>(CLAVE_SEDES, []));
  private readonly _proveedores = signal<ProductoProveedor[]>(leerJson<ProductoProveedor[]>(CLAVE_PROV, []));
  readonly productos = this._productos.asReadonly();
  readonly sedes = this._sedes.asReadonly();
  readonly proveedores = this._proveedores.asReadonly();

  sedesDe(productoId: number): ProductoSede[] { return this._sedes().filter((s) => s.productoId === productoId); }
  proveedoresDe(productoId: number): ProductoProveedor[] { return this._proveedores().filter((p) => p.productoId === productoId); }
  /** Código creado para una línea (insumo) del requerimiento; por omisión la primera. */
  codigoDe(requerimientoId: string, linea = 0): ProductoCatalogado | undefined {
    return this._productos().find((p) => p.requerimientoId === requerimientoId && (p.lineaIndex ?? 0) === linea);
  }

  /** Líneas del requerimiento que aún no tienen código (ni el del catálogo ni uno creado por Tablas Básicas). */
  lineasSinCodigo(r: Requerimiento): number[] {
    return r.items.flatMap((it, i) => (it.productoId == null && !this.codigoDe(r.id, i) ? [i] : []));
  }

  /** Primera línea sin código cuya solicitud falta o fue devuelta al auxiliar; null si no hay nada por solicitar. */
  lineaPorSolicitar(r: Requerimiento): number | null {
    return this.lineasSinCodigo(r).find((i) => {
      const s = this.solicitudes.deRequerimiento(r.id, i);
      return !s || s.estado === 'DEVUELTA';
    }) ?? null;
  }

  /** Código activo de cada línea: el del catálogo o el creado por catalogación; null si falta. */
  productoIdDeLinea(r: Requerimiento, linea: number): number | null {
    return r.items[linea]?.productoId ?? this.codigoDe(r.id, linea)?.id ?? null;
  }

  /** Adjudicados esperando continuar (TR-18/19). */
  adjudicados(): Requerimiento[] { return this.reqs.activas().filter((r) => r.etapa === 'ADJUDICADO'); }
  enCatalogacion(): Requerimiento[] { return this.reqs.activas().filter((r) => r.etapa === 'EN_CATALOGACION'); }

  /**
   * TR-18/19 + FEATURE-017: desde ADJUDICADO. Insumo sin código → EN_CATALOGACION. Insumo con código
   * activo → asocia el proveedor adjudicado y pasa a EN_ORDEN_COMPRA.
   */
  continuar(requerimientoId: string): Requerimiento {
    this.exigirActor(ACTORES_COMPRAS);
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'ADJUDICADO' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `Solo se continúa desde ADJUDICADO (actual: ${r.estado}).`);
    }
    const usuario = this.usuarios.actual().usuario;
    if (this.lineasSinCodigo(r).length) {
      return this.reqs.aplicar(requerimientoId, 'continuar', { tieneCodigoActivo: false }, usuario, { ruta: 'CATALOGACION' });
    }
    const productoIds = r.items.map((_, i) => this.productoIdDeLinea(r, i)!);
    const productoId = productoIds[0];
    const proveedorId = this.proveedorAdjudicado(requerimientoId);
    const previo = this._proveedores();
    this._proveedores.set(this.conAsociaciones(previo, productoIds, proveedorId, requerimientoId));
    try {
      const nuevo = this.reqs.aplicar(requerimientoId, 'continuar', { tieneCodigoActivo: true }, usuario, { ruta: 'ASOCIACION', productoId, productoIds, proveedorId });
      escribirJson(CLAVE_PROV, this._proveedores());
      return nuevo;
    } catch (e) {
      this._proveedores.set(previo);
      throw e;
    }
  }

  /**
   * «Solicitar código» del Auxiliar (WI-039, Anexo C paso 15): desde ADJUDICADO (insumo sin código) pasa a EN_CATALOGACION
   * y crea la solicitud con sus soportes; si la solicitud fue devuelta, la reenvía con los soportes completados (Pendiente).
   */
  solicitarCodigo(requerimientoId: string, soportes: SoportesSolicitud, lineaIndex?: number, datos?: DatosProductoSolicitud): SolicitudCodigo {
    this.exigirActor(ACTORES_COMPRAS);
    const r = this.reqs.obtener(requerimientoId);
    if (r.cancelacion || (r.etapa !== 'ADJUDICADO' && r.etapa !== 'EN_CATALOGACION')) {
      throw new ServicioError('ESTADO_INVALIDO', `El código se solicita con el requerimiento Cotizado (actual: ${r.estado}).`);
    }
    // Cada insumo sin código tiene su propia solicitud (WI-024); sin línea indicada se toma la primera por solicitar.
    const linea = lineaIndex ?? this.lineaPorSolicitar(r);
    if (linea == null || !this.lineasSinCodigo(r).includes(linea)) {
      throw new ServicioError('ESTADO_INVALIDO', this.lineasSinCodigo(r).length
        ? 'Todos los insumos sin código ya tienen solicitud.' : 'El producto ya tiene código activo: genera la OC.');
    }
    const previa = this.solicitudes.deRequerimiento(requerimientoId, linea);
    if (previa && previa.estado !== 'DEVUELTA') {
      throw new ServicioError('ESTADO_INVALIDO', 'La solicitud de código de este insumo ya está en revisión de Tablas Básicas.');
    }
    const proveedorId = this.proveedorAdjudicado(requerimientoId);
    const limpios = Object.fromEntries(
      Object.entries(soportes).map(([k, v]) => [k, v?.trim() || null])
    ) as SoportesSolicitud;
    if (previa) {
      return this.solicitudes.guardar({ ...previa, ...this.datosSolicitud(datos), soportes: limpios, estado: 'PENDIENTE', devolucion: null });
    }
    if (r.etapa === 'ADJUDICADO') {
      this.reqs.aplicar(requerimientoId, 'continuar', { tieneCodigoActivo: false }, this.usuarios.actual().usuario, { ruta: 'CATALOGACION' });
    }
    const tipo = r.tipoProducto ?? 'INSUMO';
    const item = r.items[linea];
    return this.solicitudes.guardar({
      id: generarUuid(), numero: r.numero, requerimientoId, lineaIndex: linea,
      producto: item.descripcionNuevo || 'Producto nuevo',
      tipo: tipo === 'INSUMO' ? 'Insumo médico' : TIPOS_PRODUCTO.find((t) => t.id === tipo)!.nombre,
      proveedorId, proveedor: PROVEEDORES.find((p) => p.id === proveedorId)?.nombre ?? String(proveedorId),
      solicitadoPor: this.usuarios.actual().nombre, fecha: new Date().toISOString().slice(0, 10),
      soportes: limpios, nivelRiesgo: null, presentacionId: item.presentacionId ?? null, unidadMedida: 'Unidad',
      ...this.datosSolicitud(datos),
      estado: 'PENDIENTE', devolucion: null, productoId: null, sedes: []
    });
  }
  /** Lo que el auxiliar diligenció del producto (nombre, tipo, riesgo, presentación y unidad); vacío si no lo envió. */
  private datosSolicitud(d?: DatosProductoSolicitud): Partial<SolicitudCodigo> {
    if (!d) return {};
    const nombre = d.nombre.trim();
    if (!nombre) throw new ServicioError('VALIDACION', 'El nombre del producto es obligatorio.', ['nombre']);
    return { producto: nombre, tipo: d.tipo.trim() || 'Insumo médico', nivelRiesgo: d.nivelRiesgo, presentacionId: d.presentacionId, unidadMedida: d.unidadMedida.trim() || 'Unidad' };
  }

  /**
   * «Crear y activar código» (Tablas Básicas, WI-039). Exige solicitud Pendiente, proveedor adjudicado y los 4 soportes
   * (punto de control 4). Producto + ProductoSede (solo sedes marcadas) + producto-proveedor atómicos; luego TR-20 →
   * EN_ORDEN_COMPRA (el estado visible sigue Cotizado) y la solicitud queda Creada.
   */
  async crearCodigo(solicitudId: string, datos: DatosCodigo): Promise<ProductoCatalogado> {
    this.exigirActor(['ACT-16']);
    const s = this.solicitudes.obtener(solicitudId);
    if (s.estado !== 'PENDIENTE') {
      throw new ServicioError('ESTADO_INVALIDO', 'Solo se crea el código de una solicitud pendiente.');
    }
    const r = s.requerimientoId ? this.reqs.obtener(s.requerimientoId) : null;
    if (r && (r.etapa !== 'EN_CATALOGACION' || r.cancelacion)) {
      throw new ServicioError('ESTADO_INVALIDO', `El código se crea en EN_CATALOGACION (actual: ${r.estado}).`);
    }
    const falta: string[] = [];
    const proveedorId = r ? this.comparativo.seleccionDe(r.id)?.proveedorId ?? null : s.proveedorId;
    if (r ? proveedorId === null : !s.proveedor.trim()) falta.push('proveedor adjudicado');
    if (!soportesCompletos(s)) falta.push('soportes');
    if (falta.length) {
      throw new ServicioError('PRECONDICION_NO_CUMPLIDA', `No se puede crear ni activar el código: falta ${falta.join(', ')}.`);
    }
    const sedes = SEDES_ACTIVACION.filter((x) => datos.sedes.includes(x));
    const mal: string[] = [];
    if (!sedes.length) mal.push('sedes');
    if (datos.nombre !== undefined && !datos.nombre.trim()) mal.push('nombre');
    if (!datos.presentacionId) mal.push('presentacionId');
    if (!datos.unidadMedida?.trim()) mal.push('unidadMedida');
    if (mal.length) throw new ServicioError('VALIDACION', `Datos obligatorios incompletos: ${mal.join(', ')}.`, mal);
    const codigo = datos.codigo?.trim() || String(this.siguienteCodigo());
    const barras = datos.codigoBarras?.trim() || null;
    const nombre = datos.nombre?.trim() || s.producto;
    this.exigirUnico(codigo, barras);

    const usuario = this.usuarios.actual().usuario;
    const ahora = new Date().toISOString();
    const producto: ProductoCatalogado = {
      id: this.siguienteId(), codigo, codigoBarras: barras, codLegal: codigo, codIac: codigo, nombre,
      tipoProducto: 3, presentacionId: datos.presentacionId, unidadMedida: datos.unidadMedida.trim(),
      nivelRiesgo: datos.nivelRiesgo, activo: true, requerimientoId: r?.id ?? '', lineaIndex: s.lineaIndex ?? 0, usuario, fecha: ahora
    };

    // Operación atómica: producto + ProductoSede marcadas + producto-proveedor; si algo falla, se restaura todo.
    const snap = { p: this._productos(), s: this._sedes(), v: this._proveedores() };
    try {
      this._productos.set([...snap.p, producto]);
      for (const sede of sedes) this.activarEnSede(producto.id, sede);
      if (proveedorId !== null) {
        this._proveedores.set([...snap.v, { productoId: producto.id, proveedorId, requerimientoId: r?.id ?? '', fecha: ahora }]);
      }
      // El requerimiento avanza a la OC cuando todos sus insumos sin código ya tienen el suyo (WI-024).
      if (r && this.lineasSinCodigo(r).length === 0) {
        if (proveedorId !== null) {
          const ids = r.items.map((_, i) => this.productoIdDeLinea(r, i)!);
          this._proveedores.set(this.conAsociaciones(this._proveedores(), ids, proveedorId, r.id));
        }
        this.reqs.aplicar(r.id, 'completarCatalogacion', { catalogacionCompleta: true }, usuario, {
          productoId: producto.id, codigo, sedes: [...sedes], proveedorId
        });
      }
    } catch (e) {
      this._productos.set(snap.p); this._sedes.set(snap.s); this._proveedores.set(snap.v);
      throw e;
    }
    escribirJson(CLAVE_PROD, this._productos());
    escribirJson(CLAVE_SEDES, this._sedes());
    escribirJson(CLAVE_PROV, this._proveedores());
    this.solicitudes.guardar({
      ...s, producto: nombre, tipo: datos.tipo?.trim() || s.tipo, estado: 'CREADA', devolucion: null, productoId: producto.id, sedes: [...sedes],
      nivelRiesgo: datos.nivelRiesgo, presentacionId: datos.presentacionId, unidadMedida: datos.unidadMedida.trim()
    });
    if (r) {
      await this.expediente.registrarDocumentoSistema(
        r.id,
        { tipo: 'CODIGO_PRODUCTO', titulo: `Código ${codigo} - ${r.numero}`, entidadOrigen: String(producto.id) },
        [`REQ-ID: ${r.numero}`, `Codigo: ${codigo}`, `Codigo de barras: ${barras ?? 'No aplica'}`, `Nombre: ${nombre}`,
          `Sedes activadas: ${sedes.join(', ')}`, `Proveedor adjudicado: ${s.proveedor}`, `Creado por: ${usuario}`]
      );
    }
    return producto;
  }

  restablecer(): void {
    this._productos.set([]); this._sedes.set([]); this._proveedores.set([]);
    borrarClave(CLAVE_PROD); borrarClave(CLAVE_SEDES); borrarClave(CLAVE_PROV);
  }

  /** Activa el producto en una sede. Punto de extensión que las pruebas pueden forzar a fallar. */
  protected activarEnSede(productoId: number, sedeId: SedeId): void {
    this._sedes.update((l) => [...l, { productoId, sedeId, activo: true }]);
  }

  /** RULE-014: código y código de barras únicos; el error nombra el producto existente. */
  private exigirUnico(codigo: string, barras: string | null): void {
    const norm = (s: string) => s.trim().toLowerCase();
    const sembrado = PRODUCTOS.find((p) => norm(p.codigo) === norm(codigo));
    if (sembrado) {
      throw new ServicioError('CODIGO_DUPLICADO', `El código ya existe: ${sembrado.codigo} — ${sembrado.nombre}.`, ['codigo']);
    }
    const creado = this._productos().find((p) => norm(p.codigo) === norm(codigo) || (barras && p.codigoBarras && norm(p.codigoBarras) === norm(barras)));
    if (creado) {
      const campo = norm(creado.codigo) === norm(codigo) ? 'codigo' : 'codigoBarras';
      throw new ServicioError('CODIGO_DUPLICADO', `${campo === 'codigo' ? 'El código' : 'El código de barras'} ya existe: ${creado.codigo} — ${creado.nombre}.`, [campo]);
    }
  }

  /** Relación producto-proveedor de cada producto indicado, sin duplicar las existentes. */
  private conAsociaciones(actuales: ProductoProveedor[], productoIds: number[], proveedorId: number, requerimientoId: string): ProductoProveedor[] {
    const fecha = new Date().toISOString();
    const nuevas = productoIds.filter((id) => !actuales.some((p) => p.productoId === id && p.proveedorId === proveedorId))
      .map((productoId) => ({ productoId, proveedorId, requerimientoId, fecha }));
    return [...actuales, ...nuevas];
  }

  private proveedorAdjudicado(requerimientoId: string): number {
    const sel = this.comparativo.seleccionDe(requerimientoId);
    if (!sel) throw new ServicioError('PRECONDICION_NO_CUMPLIDA', 'No hay proveedor adjudicado (RULE-013).');
    return sel.proveedorId;
  }

  /** Código autoincremental, igual que el Id del requerimiento y de la OC. */
  /** Código que se asignaría al crear un producto sin escribir uno (entero autoincremental). */
  codigoSugerido(): string { return String(this.siguienteCodigo()); }
  private siguienteCodigo(): number {
    const numeros = this._productos().map((p) => Number(p.codigo)).filter((n) => Number.isInteger(n) && n > 0);
    return Math.max(0, ...numeros) + 1;
  }

  private siguienteId(): number {
    return Math.max(ID_INICIAL - 1, ...this._productos().map((p) => p.id)) + 1;
  }

  private exigirActor(permitidos: readonly ActorId[]): void {
    if (!permitidos.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Tu rol no puede realizar esta acción de catalogación.');
    }
  }
}
