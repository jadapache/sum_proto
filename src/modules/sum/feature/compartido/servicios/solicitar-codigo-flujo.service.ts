import { Injectable, inject } from '@angular/core';
import { PRESENTACIONES } from '../../../data-access/data/seed.mock';
import { TIPOS_PRODUCTO } from '../../../domain/models/enums';
import { DatosProductoSolicitud, SOPORTES_VACIOS, SoportesSolicitud, UNIDADES_MEDIDA } from '../../../domain/models/solicitud-codigo.model';
import { CatalogacionService } from '../../../data-access/services/catalogacion.service';
import { RequerimientoService } from '../../../data-access/services/requerimiento.service';
import { SolicitudCodigoService } from '../../../data-access/services/solicitud-codigo.service';
import { EnvioSolicitudCodigo } from '../solicitud-codigo/solicitar-codigo-modal.component';

/** Datos con los que arranca el modal «Solicitar código» de un requerimiento y el envío de la solicitud. */
@Injectable({ providedIn: 'root' })
export class SolicitarCodigoFlujoService {
  private readonly reqs = inject(RequerimientoService);
  private readonly catalogacion = inject(CatalogacionService);
  private readonly solicitudes = inject(SolicitudCodigoService);

  /** Insumo por solicitar: la primera línea sin código con solicitud faltante o devuelta (WI-024). */
  private linea(id: string): number {
    return this.catalogacion.lineaPorSolicitar(this.reqs.obtener(id)) ?? 0;
  }

  soportesDe(id: string): SoportesSolicitud {
    return this.solicitudes.deRequerimiento(id, this.linea(id))?.soportes ?? SOPORTES_VACIOS;
  }

  observacionDe(id: string): string {
    return this.solicitudes.deRequerimiento(id, this.linea(id))?.devolucion?.observacion ?? '';
  }

  /** Nombre del insumo en el título del modal; solo cuando la solicitud trae varios insumos. */
  insumoDe(id: string): string {
    const r = this.reqs.obtener(id);
    return r.items.length > 1 ? r.items[this.linea(id)]?.descripcionNuevo ?? '' : '';
  }

  /** Datos del producto con que arranca el formulario: los ya enviados (solicitud devuelta) o los del insumo. */
  productoDe(id: string): DatosProductoSolicitud {
    const r = this.reqs.obtener(id);
    const linea = this.linea(id);
    const s = this.solicitudes.deRequerimiento(id, linea);
    const item = r.items[linea];
    const tipo = r.tipoProducto ?? 'INSUMO';
    return {
      nombre: s?.producto ?? item?.descripcionNuevo ?? '',
      tipo: s?.tipo ?? (tipo === 'INSUMO' ? 'Insumo médico' : TIPOS_PRODUCTO.find((t) => t.id === tipo)?.nombre ?? 'Insumo médico'),
      nivelRiesgo: s?.nivelRiesgo ?? 'I',
      presentacionId: s?.presentacionId ?? item?.presentacionId ?? PRESENTACIONES[0].id,
      unidadMedida: s?.unidadMedida || UNIDADES_MEDIDA[0]
    };
  }

  /** Crea (o reenvía, si fue devuelta) la solicitud de código. Devuelve `true` si aún quedan insumos sin código (WI-024). */
  solicitar(id: string, envio: EnvioSolicitudCodigo): boolean {
    this.catalogacion.solicitarCodigo(id, envio.soportes, this.linea(id), envio.datos);
    return this.catalogacion.lineaPorSolicitar(this.reqs.obtener(id)) !== null;
  }
}
