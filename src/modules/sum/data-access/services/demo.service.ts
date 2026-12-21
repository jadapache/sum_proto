import { Injectable, Injector, inject } from '@angular/core';
import { ejecutarRestablecimientosDemo, escribirJson, leerJson } from '@sahi/common';
import { casosDemo, SECUENCIA_DEMO } from '../data/casos-demo.mock';
import { AprobacionFlujoService } from './aprobacion-flujo.service';
import { AprobacionService } from './aprobacion.service';
import { CorreoOutboxService } from './correo-outbox.service';
import { CotizacionService } from './cotizacion.service';
import { RecepcionService } from './recepcion.service';
import { RevisionService } from './revision.service';
import { EnvioOcService } from './envio-oc.service';
import { OrdenCompraService } from './orden-compra.service';
import { CatalogacionService } from './catalogacion.service';
import { SolicitudCodigoService } from './solicitud-codigo.service';
import { ComparativoService } from './comparativo.service';
import { InventarioService } from './inventario.service';
import { DocumentacionSanitariaService } from './documentacion-sanitaria.service';
import { ExpedienteService } from './expediente.service';
import { RequerimientoService } from './requerimiento.service';
import { TrazabilidadService } from './trazabilidad.service';
import { UsuarioService } from './usuario.service';

/** Marca de los casos de demo del rediseño ya cargados en este navegador (WI-042; v2 en WI-043: usuarios de Compras, 15 y relleno 23–34). */
export const CLAVE_CASOS_DEMO = 'sum.demo.casos.v2';

/** "Restablecer datos de demo": limpia los datos del prototipo en este navegador (D-002) y carga los casos de los tableros (WI-042). */
@Injectable({ providedIn: 'root' })
export class DemoService {
  private readonly req = inject(RequerimientoService);
  private readonly traza = inject(TrazabilidadService);
  private readonly expediente = inject(ExpedienteService);
  private readonly sanitaria = inject(DocumentacionSanitariaService);
  private readonly aprobacion = inject(AprobacionService);
  private readonly usuarios = inject(UsuarioService);
  private readonly flujo = inject(AprobacionFlujoService);
  private readonly inventario = inject(InventarioService);
  private readonly cotizacion = inject(CotizacionService);
  private readonly outbox = inject(CorreoOutboxService);
  private readonly comparativo = inject(ComparativoService);
  private readonly catalogacion = inject(CatalogacionService);
  private readonly solicitudesCodigo = inject(SolicitudCodigoService);
  private readonly ordenes = inject(OrdenCompraService);
  private readonly envios = inject(EnvioOcService);
  private readonly recepciones = inject(RecepcionService);
  private readonly revision = inject(RevisionService);
  private readonly injector = inject(Injector);

  /** Deja el prototipo vacío (sin requerimientos); las pruebas parten de aquí. */
  async restablecer(): Promise<void> {
    this.req.restablecer();
    this.traza.restablecer();
    this.aprobacion.restablecer();
    this.usuarios.restablecer();
    this.flujo.restablecer();
    this.inventario.restablecer();
    this.cotizacion.restablecer();
    this.outbox.restablecer();
    this.comparativo.restablecer();
    this.catalogacion.restablecer();
    this.solicitudesCodigo.restablecer();
    this.sanitaria.restablecer();
    this.ordenes.restablecer();
    this.envios.restablecer();
    this.recepciones.restablecer();
    this.revision.restablecer();
    await this.expediente.restablecer();
    await ejecutarRestablecimientosDemo(this.injector); // otros módulos (p. ej. Embargos)
  }

  /** «Restablecer datos de demo» del selector de rol: limpia y carga los casos de los tableros. */
  async restablecerConCasos(): Promise<void> {
    await this.restablecer();
    this.cargarCasos();
  }

  /** Al abrir la app: si este navegador aún no tiene los casos del rediseño, los carga (reemplaza los datos previos). */
  async cargarSiFalta(): Promise<void> {
    if (leerJson<boolean>(CLAVE_CASOS_DEMO, false)) return;
    await this.restablecerConCasos();
  }

  private cargarCasos(): void {
    const c = casosDemo();
    this.req.cargarDemo(c.requerimientos, SECUENCIA_DEMO);
    this.traza.cargarDemo(c.eventos);
    this.flujo.cargarDemo(c.aprobaciones);
    this.cotizacion.cargarDemo(c.rfqs, c.ofertas);
    this.comparativo.cargarDemo(c.selecciones);
    this.revision.cargarDemo(c.revisiones);
    escribirJson(CLAVE_CASOS_DEMO, true);
  }
}
