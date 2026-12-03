import { Injectable, inject } from '@angular/core';
import { CeldaCsv, aCsv } from '../domain/csv-export';
import { aplicarFiltros, FiltrosBandeja, FILTROS_VACIOS } from '../domain/bandeja';
import { Etapa, SedeId } from '../models/enums';
import { Requerimiento } from '../models/requerimiento.model';
import { CatalogacionService } from './catalogacion.service';
import { CatalogoService } from './catalogo.service';
import { ExpedienteService } from './expediente.service';
import { OrdenCompraService } from './orden-compra.service';
import { RequerimientoService } from './requerimiento.service';
import { UsuarioService } from './usuario.service';
import { cantidadTotal, resumenItems } from '../domain/items-requerimiento';

/** Variantes de informe de Requisiciones (mnu_req_info_*; PROPUESTO, FEATURE-030). */
export type TipoInforme = 'consolidado-producto' | 'consolidado-ubicacion' | 'listado' | 'ampliado';

export const TITULOS_INFORME: Record<TipoInforme, string> = {
  'consolidado-producto': 'Consolidado por producto',
  'consolidado-ubicacion': 'Consolidado por ubicación',
  listado: 'Requisiciones',
  ampliado: 'Requisiciones ampliado'
};

export interface FiltrosInforme extends Omit<FiltrosBandeja, 'pendientes' | 'tipos'> {
  sedeId: SedeId | '';
  ubicacionId: number | null;
}

export const FILTROS_INFORME_VACIOS: FiltrosInforme = {
  q: FILTROS_VACIOS.q, estado: FILTROS_VACIOS.estado, desde: FILTROS_VACIOS.desde, hasta: FILTROS_VACIOS.hasta, sedeId: '', ubicacionId: null
};

export interface ColumnaInforme { clave: string; titulo: string; numerica?: boolean }
export type FilaInforme = Record<string, CeldaCsv>;

export interface Informe {
  tipo: TipoInforme;
  titulo: string;
  columnas: ColumnaInforme[];
  filas: FilaInforme[];
  /** Fila de totales (consolidados). */
  totales: FilaInforme | null;
}

const CERRADOS: readonly Etapa[] = ['CERRADO', 'ATENDIDO'];

/**
 * Informes de Requisiciones (solo lectura sobre `RequerimientoService`): consolidado por producto y por
 * ubicación, listado y listado ampliado. Mismos datos y regla de visibilidad que las bandejas (RULE-025):
 * el servicio solicitante solo ve su ubicación. Todos los requerimientos son insumos tipo 3 (RULE-024).
 */
@Injectable({ providedIn: 'root' })
export class InformesRequisicionesService {
  private readonly reqs = inject(RequerimientoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly catalogacion = inject(CatalogacionService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly exp = inject(ExpedienteService);
  private readonly usuarios = inject(UsuarioService);

  /** Requerimientos visibles para el actor y que cumplen los filtros. */
  filtrar(f: FiltrosInforme = FILTROS_INFORME_VACIOS): Requerimiento[] {
    const actor = this.usuarios.actor();
    const visibles = this.reqs.lista().filter((r) => this.exp.puedeVer(r, actor));
    return aplicarFiltros(visibles, { ...f, pendientes: false, tipos: [] }, () => false, (r) => this.insumo(r))
      .filter((r) => (!f.sedeId || r.sedeId === f.sedeId) && (f.ubicacionId == null || r.ubicacionId === f.ubicacionId));
  }

  generar(tipo: TipoInforme, f: FiltrosInforme = FILTROS_INFORME_VACIOS): Informe {
    const lista = this.filtrar(f);
    switch (tipo) {
      case 'consolidado-producto': return this.consolidado(tipo, lista, (r) => this.insumo(r) || 'Sin descripción', 'Producto');
      case 'consolidado-ubicacion': return this.consolidado(tipo, lista, (r) => this.ubicacion(r), 'Ubicación');
      case 'listado': return this.listado(tipo, lista);
      case 'ampliado': return this.ampliado(tipo, lista);
    }
  }

  csv(informe: Informe): string {
    return aCsv(informe.columnas, informe.totales ? [...informe.filas, informe.totales] : informe.filas);
  }

  insumo(r: Requerimiento): string {
    if (r.items.length > 1) return resumenItems(r, (id) => this.catalogo.producto(id)?.nombre);
    const i = r.items[0];
    if (i.productoId != null) return this.catalogo.producto(i.productoId)?.nombre ?? String(i.productoId);
    return this.catalogacion.codigoDe(r.id)?.nombre ?? i.descripcionNuevo ?? '';
  }

  private ubicacion(r: Requerimiento): string {
    return this.catalogo.ubicaciones().find((u) => u.id === r.ubicacionId)?.nombre ?? String(r.ubicacionId);
  }

  private consolidado(tipo: TipoInforme, lista: Requerimiento[], clave: (r: Requerimiento) => string, primera: string): Informe {
    const grupos = new Map<string, Requerimiento[]>();
    for (const r of lista) grupos.set(clave(r), [...(grupos.get(clave(r)) ?? []), r]);
    const fila = (nombre: string, l: Requerimiento[]): FilaInforme => ({
      grupo: nombre,
      requerimientos: l.length,
      cantidad: l.reduce((a, r) => a + cantidadTotal(r), 0),
      enCurso: l.filter((r) => !CERRADOS.includes(r.etapa) && !r.cancelacion).length,
      cerrados: l.filter((r) => CERRADOS.includes(r.etapa) && !r.cancelacion).length,
      anulados: l.filter((r) => !!r.cancelacion).length
    });
    const filas = [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([n, l]) => fila(n, l));
    return {
      tipo, titulo: TITULOS_INFORME[tipo],
      columnas: [
        { clave: 'grupo', titulo: primera }, { clave: 'requerimientos', titulo: 'Requerimientos', numerica: true },
        { clave: 'cantidad', titulo: 'Cantidad total', numerica: true }, { clave: 'enCurso', titulo: 'En curso', numerica: true },
        { clave: 'cerrados', titulo: 'Cerrados', numerica: true }, { clave: 'anulados', titulo: 'Rechazados/Cancelados', numerica: true }
      ],
      filas,
      totales: filas.length ? fila('TOTAL', lista) : null
    };
  }

  private listado(tipo: TipoInforme, lista: Requerimiento[]): Informe {
    return {
      tipo, titulo: TITULOS_INFORME[tipo], totales: null,
      columnas: [
        { clave: 'numero', titulo: 'REQ-ID' }, { clave: 'fecha', titulo: 'Fecha' }, { clave: 'ubicacion', titulo: 'Ubicación' },
        { clave: 'insumo', titulo: 'Insumo' }, { clave: 'cantidad', titulo: 'Cantidad', numerica: true }, { clave: 'estado', titulo: 'Estado' }
      ],
      filas: this.ordenar(lista).map((r) => ({
        numero: r.numero, fecha: r.fechaRegistro.slice(0, 10), ubicacion: this.ubicacion(r), insumo: this.insumo(r),
        cantidad: cantidadTotal(r), estado: r.estado
      }))
    };
  }

  private ampliado(tipo: TipoInforme, lista: Requerimiento[]): Informe {
    const base = this.listado(tipo, lista);
    const extra: ColumnaInforme[] = [
      { clave: 'sede', titulo: 'Sede' }, { clave: 'origen', titulo: 'Origen' }, { clave: 'impacto', titulo: 'Impacto clínico' },
      { clave: 'modalidad', titulo: 'Modalidad de consumo' }, { clave: 'solicitante', titulo: 'Solicitante' },
      { clave: 'tipoCompra', titulo: 'Tipo de compra' }, { clave: 'oc', titulo: 'OC' }, { clave: 'cancelada', titulo: 'Cancelto' },
      { clave: 'justificacion', titulo: 'Justificación' }
    ];
    const porNumero = new Map(lista.map((r) => [r.numero, r]));
    return {
      ...base,
      titulo: TITULOS_INFORME[tipo],
      columnas: [...base.columnas, ...extra],
      filas: base.filas.map((f) => {
        const r = porNumero.get(String(f['numero']))!;
        return {
          ...f, sede: r.sedeId, origen: r.origen, impacto: r.impactoClinico, modalidad: r.items[0].modalidadConsumo, solicitante: r.solicitanteUsuario,
          tipoCompra: this.catalogo.tiposCompra().find((t) => t.id === r.tipoCompraId)?.nombre ?? '',
          oc: this.ordenes.ordenDe(r.id)?.numero ?? '', cancelada: r.cancelacion ? 'Sí' : 'No', justificacion: r.justificacion
        };
      })
    };
  }

  private ordenar(lista: Requerimiento[]): Requerimiento[] {
    return [...lista].sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro) || b.numero.localeCompare(a.numero));
  }
}
