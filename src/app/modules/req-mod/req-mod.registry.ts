import { FormDefinition } from '../../core/shell/form-registry';
import { ComparativoPantallaComponent } from '../sum-mod/pages/cotizaciones/comparativo/comparativo-pantalla.component';
import {
  InformeConsolidadoProductoComponent, InformeConsolidadoUbicacionComponent, InformeRequisicionesAmpliadoComponent,
  InformeRequisicionesListadoComponent
} from '../sum-mod/pages/informes-requisiciones/informes.variantes';
import { CrearSolicitudComponent } from '../sum-mod/pages/crear-solicitud/crear-solicitud.component';
import {
  AprobacionesAprobacionReqComponent, AprobacionesPreAprobacionComponent, AprobacionesPresidenciaComponent,
  AprobacionesVbCostosComponent, AprobacionesVbDireccionComponent, AprobacionesVistoBuenoReqComponent
} from '../sum-mod/pages/aprobaciones/aprobaciones.variantes';
import { SolicitudesDevueltasComponent } from '../sum-mod/pages/solicitudes-devueltas/solicitudes-devueltas.component';
import { TipoCompraComponent } from '../sum-mod/pages/tipo-compra/tipo-compra.component';
import { MisSolicitudesComponent } from '../sum-mod/pages/mis-solicitudes/mis-solicitudes.component';

/**
 * Formularios de Requisiciones replicados sobre el mismo requerimiento (D-004, D-007, A23).
 * Ids de menú legado `mnu_req_*`.
 */
export const REQ_MOD_FORMS: Record<string, FormDefinition> = {
  // D-003: mismo formulario que Suministros > Crear solicitud.
  mnu_req_proc_csl: {
    id: 'mnu_req_proc_csl',
    title: 'Crear Solicitudes',
    component: CrearSolicitudComponent,
    width: 1100,
    height: 640
  },
  mnu_req_inic_msl: {
    id: 'mnu_req_inic_msl',
    title: 'Mis Solicitudes',
    component: MisSolicitudesComponent,
    width: 1100,
    height: 640
  }
,
  mnu_req_proc_vob: {
    id: 'mnu_req_proc_vob',
    title: 'Visto Bueno',
    component: AprobacionesVistoBuenoReqComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_apr: {
    id: 'mnu_req_proc_apr',
    title: 'Aprobación',
    component: AprobacionesAprobacionReqComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_pap: {
    id: 'mnu_req_proc_pap',
    title: 'PreAprobación',
    component: AprobacionesPreAprobacionComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_vod: {
    id: 'mnu_req_proc_vod',
    title: 'V.B Dirección/Gerencia',
    component: AprobacionesVbDireccionComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_apd: {
    id: 'mnu_req_proc_apd',
    title: 'Aprobación Presidencia',
    component: AprobacionesPresidenciaComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_vibo: {
    id: 'mnu_req_proc_vibo',
    title: 'Visto Bueno Costos y Presupuesto',
    component: AprobacionesVbCostosComponent,
    width: 1100,
    height: 640
  }
,
  mnu_req_proc_dev: {
    id: 'mnu_req_proc_dev',
    title: 'Actualizar Solicitudes Devueltas',
    component: SolicitudesDevueltasComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_tab: {
    id: 'mnu_req_proc_tab',
    title: 'Tabulaciones',
    component: ComparativoPantallaComponent,
    width: 1100,
    height: 640
  },
  mnu_req_info_cop: {
    id: 'mnu_req_info_cop',
    title: 'Consolidado por Producto',
    component: InformeConsolidadoProductoComponent,
    width: 1100,
    height: 640
  },
  mnu_req_info_cou: {
    id: 'mnu_req_info_cou',
    title: 'Consolidado por Ubicacion',
    component: InformeConsolidadoUbicacionComponent,
    width: 1100,
    height: 640
  },
  mnu_req_info_req: {
    id: 'mnu_req_info_req',
    title: 'Requisiciones',
    component: InformeRequisicionesListadoComponent,
    width: 1100,
    height: 640
  },
  mnu_req_info_ret: {
    id: 'mnu_req_info_ret',
    title: 'Requisiciones Ampliado',
    component: InformeRequisicionesAmpliadoComponent,
    width: 1100,
    height: 640
  },
  mnu_req_proc_tic: {
    id: 'mnu_req_proc_tic',
    title: 'Tipo de Compra',
    component: TipoCompraComponent,
    width: 1100,
    height: 640
  }
};
