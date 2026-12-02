import { Injectable, inject } from '@angular/core';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { AprobacionService } from './aprobacion.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { CotizacionService } from './cotizacion.service';
import { RecepcionService } from './recepcion.service';
import { RevisionOfertaService } from './revision-oferta.service';
import { RevisionService } from './revision.service';
import { EnvioOcService } from './envio-oc.service';
import { OrdenCompraService } from './orden-compra.service';
import { CatalogacionService } from './catalogacion.service';
import { ComparativoService } from './comparativo.service';
import { ValidacionTecnicaService } from './validacion-tecnica.service';
import { DespachoService } from './despacho.service';
import { InventarioService } from './inventario.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

/** "Restablecer datos de demo": limpia los datos del prototipo en este navegador (D-002). */
@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly req = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly expediente = inject(ExpedienteService);
  private readonly aprobacion = inject(AprobacionService);
  private readonly usuarios = inject(UsuarioService);
  private readonly flujo = inject(AprobacionFlujoService);
  private readonly despacho = inject(DespachoService);
  private readonly inventario = inject(InventarioService);
  private readonly cotizacion = inject(CotizacionService);
  private readonly outbox = inject(CorreoOutboxService);
  private readonly validacion = inject(ValidacionTecnicaService);
  private readonly comparativo = inject(ComparativoService);
  private readonly catalogacion = inject(CatalogacionService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly envios = inject(EnvioOcService);
  private readonly recepciones = inject(RecepcionService);
  private readonly revision = inject(RevisionService);
  private readonly revisionOferta = inject(RevisionOfertaService);

  async restablecer(): Promise<void> {
    this.req.restablecer();
    this.traza.restablecer();
    this.aprobacion.restablecer();
    this.usuarios.restablecer();
    this.flujo.restablecer();
    this.despacho.restablecer();
    this.inventario.restablecer();
    this.cotizacion.restablecer();
    this.outbox.restablecer();
    this.validacion.restablecer();
    this.comparativo.restablecer();
    this.catalogacion.restablecer();
    this.ordenes.restablecer();
    this.envios.restablecer();
    this.recepciones.restablecer();
    this.revision.restablecer();
    this.revisionOferta.restablecer();
    await this.expediente.restablecer();
  }
}
