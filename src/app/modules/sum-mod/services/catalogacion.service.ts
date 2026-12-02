import { Injectable, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '../../../core/storage/safe-storage';
import { PRODUCTOS } from '../data/seed.mock';
import { DatosCodigo, ProductoCatalogado, ProductoProveedor, ProductoSede, SEDES_ACTIVACION } from '../models/catalogacion.model';
import { SedeId, ACTORES_COMPRAS } from '../models/enums';
import { Requerimiento } from '../models/requerimiento.model';
import { ComparativoService } from './comparativo.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { ServicioError } from './servicio-error';
import { UsuarioService } from './usuario.service';
import { ValidacionTecnicaService } from './validacion-tecnica.service';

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
  private readonly comparativo = inject(ComparativoService);
  private readonly validacion = inject(ValidacionTecnicaService);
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
  codigoDe(requerimientoId: string): ProductoCatalogado | undefined { return this._productos().find((p) => p.requerimientoId === requerimientoId); }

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
    const productoId = r.items[0]?.productoId;
    if (productoId == null) {
      return this.reqs.aplicar(requerimientoId, 'continuar', { tieneCodigoActivo: false }, usuario, { ruta: 'CATALOGACION' });
    }
    const proveedorId = this.proveedorAdjudicado(requerimientoId);
    const previo = this._proveedores();
    this._proveedores.set([...previo.filter((p) => !(p.productoId === productoId && p.proveedorId === proveedorId)),
      { productoId, proveedorId, requerimientoId, fecha: new Date().toISOString() }]);
    try {
      const nuevo = this.reqs.aplicar(requerimientoId, 'continuar', { tieneCodigoActivo: true }, usuario, { ruta: 'ASOCIACION', productoId, proveedorId });
      escribirJson(CLAVE_PROV, this._proveedores());
      return nuevo;
    } catch (e) {
      this._proveedores.set(previo);
      throw e;
    }
  }

  /**
   * API-016: crea el código (ACT-05, EN_CATALOGACION). Precondiciones RULE-013, unicidad RULE-014, y
   * producto + ProductoSede + producto-proveedor atómicos (RULE-015). Luego TR-20 → EN_ORDEN_COMPRA.
   */
  async crearCodigo(requerimientoId: string, datos: DatosCodigo): Promise<ProductoCatalogado> {
    this.exigirActor(ACTORES_COMPRAS);
    const r = this.reqs.obtener(requerimientoId);
    if (r.etapa !== 'EN_CATALOGACION' || r.cancelacion) {
      throw new ServicioError('ESTADO_INVALIDO', `El código se crea en EN_CATALOGACION (actual: ${r.estado}).`);
    }
    this.exigirPrecondiciones(requerimientoId);
    const codigo = datos.codigo?.trim();
    const nombre = datos.nombre?.trim();
    const barras = datos.codigoBarras?.trim() || null;
    const mal: string[] = [];
    if (!codigo) mal.push('codigo');
    if (!nombre) mal.push('nombre');
    if (!datos.presentacionId) mal.push('presentacionId');
    if (mal.length) throw new ServicioError('VALIDACION', `Datos obligatorios incompletos: ${mal.join(', ')}.`, mal);
    this.exigirUnico(codigo, barras);

    const proveedorId = this.proveedorAdjudicado(requerimientoId);
    const usuario = this.usuarios.actual().usuario;
    const ahora = new Date().toISOString();
    const producto: ProductoCatalogado = {
      id: this.siguienteId(), codigo, codigoBarras: barras, codLegal: codigo, codIac: codigo, nombre,
      tipoProducto: 3, presentacionId: datos.presentacionId,
      nivelRiesgo: this.validacion.documentacionDe(requerimientoId)?.nivelRiesgo ?? null,
      activo: true, requerimientoId, usuario, fecha: ahora
    };

    // Operación atómica: producto + 4 ProductoSede + producto-proveedor; si algo falla, se restaura todo.
    const snap = { p: this._productos(), s: this._sedes(), v: this._proveedores() };
    try {
      this._productos.set([...snap.p, producto]);
      for (const sede of SEDES_ACTIVACION) this.activarEnSede(producto.id, sede);
      this._proveedores.set([...snap.v, { productoId: producto.id, proveedorId, requerimientoId, fecha: ahora }]);
      this.reqs.aplicar(requerimientoId, 'completarCatalogacion', { catalogacionCompleta: true }, usuario, {
        productoId: producto.id, codigo, sedes: [...SEDES_ACTIVACION], proveedorId
      });
    } catch (e) {
      this._productos.set(snap.p); this._sedes.set(snap.s); this._proveedores.set(snap.v);
      throw e;
    }
    escribirJson(CLAVE_PROD, this._productos());
    escribirJson(CLAVE_SEDES, this._sedes());
    escribirJson(CLAVE_PROV, this._proveedores());
    await this.expediente.registrarDocumentoSistema(
      requerimientoId,
      { tipo: 'CODIGO_PRODUCTO', titulo: `Código ${codigo} - ${r.numero}`, entidadOrigen: String(producto.id) },
      [`REQ-ID: ${r.numero}`, `Codigo: ${codigo}`, `Codigo de barras: ${barras ?? 'No aplica'}`, `Nombre: ${nombre}`,
        `Sedes activadas: ${SEDES_ACTIVACION.join(', ')}`, `Proveedor adjudicado: ${proveedorId}`, `Creado por: ${usuario}`]
    );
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

  /** RULE-013: adjudicación (con sobrecosto aprobado si aplica), soportes sanitarios y aval. */
  private exigirPrecondiciones(requerimientoId: string): void {
    const falta: string[] = [];
    if (!this.comparativo.seleccionDe(requerimientoId)) falta.push('adjudicación');
    if (!this.validacion.documentacionDe(requerimientoId)) falta.push('soportes sanitarios');
    if (this.validacion.avalesDe(requerimientoId).at(-1)?.decision !== 'OTORGADO') falta.push('aval técnico');
    if (falta.length) {
      throw new ServicioError('PRECONDICION_NO_CUMPLIDA', `No se puede crear el código: falta ${falta.join(', ')} (RULE-013).`);
    }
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

  private proveedorAdjudicado(requerimientoId: string): number {
    const sel = this.comparativo.seleccionDe(requerimientoId);
    if (!sel) throw new ServicioError('PRECONDICION_NO_CUMPLIDA', 'No hay proveedor adjudicado (RULE-013).');
    return sel.proveedorId;
  }

  private siguienteId(): number {
    return Math.max(ID_INICIAL - 1, ...this._productos().map((p) => p.id)) + 1;
  }

  private exigirActor(permitidos: readonly string[]): void {
    if (!permitidos.includes(this.usuarios.actor())) {
      throw new ServicioError('ROL_NO_AUTORIZADO', 'Tu rol no puede realizar esta acción de catalogación.');
    }
  }
}
