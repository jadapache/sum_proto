import { FormDefinition } from '../../core/shell/form-registry';
import { ConsultaSolicitudesComponent } from './pages/consulta-solicitudes/consulta-solicitudes.component';
import { AprobacionesNivel1Component, AprobacionesNivel2Component } from './pages/aprobaciones/aprobaciones.variantes';
import { DespachoRecepcionComponent } from './pages/despacho-recepcion/despacho-recepcion.component';
import { ActualizaProductosComponent } from './pages/actualiza-productos/actualiza-productos.component';
import { OrdenCompraComponent } from './pages/orden-compra/orden-compra.component';
import { CotizacionesComponent } from './pages/cotizaciones/cotizaciones.component';
import { CrearSolicitudComponent } from './pages/crear-solicitud/crear-solicitud.component';

/**
 * Formularios de Suministros (D-001, A23). Se agregan aquí con el id de menú legado
 * (`mnu_sum_*`) a medida que se implementa cada pantalla; lo no registrado sigue abriendo
 * `GenericModuleViewComponent`.
 */
export const SUM_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_sum_proc_soli_soli: {
    id: 'mnu_sum_proc_soli_soli',
    title: 'Crear solicitud de insumos',
    component: CrearSolicitudComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_proc_soli_cons_soli: {
    id: 'mnu_sum_proc_soli_cons_soli',
    title: 'Consulta de solicitudes',
    component: ConsultaSolicitudesComponent,
    width: 1100,
    height: 640
  }
,
  mnu_sum_proc_soli_vsol: {
    id: 'mnu_sum_proc_soli_vsol',
    title: 'Visto bueno',
    component: AprobacionesNivel1Component,
    width: 1100,
    height: 640
  },
  mnu_sum_proc_soli_asol: {
    id: 'mnu_sum_proc_soli_asol',
    title: 'Aprobar solicitud',
    component: AprobacionesNivel2Component,
    width: 1100,
    height: 640
  }
,
  mnu_sum_proc_inve_tran: {
    id: 'mnu_sum_proc_inve_tran',
    title: 'Despacho y Recepción',
    component: DespachoRecepcionComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_conf_actp: {
    id: 'mnu_sum_conf_actp',
    title: 'Actualiza productos',
    component: ActualizaProductosComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_proc_comp_orde: {
    id: 'mnu_sum_proc_comp_orde',
    title: 'Orden de compra',
    component: OrdenCompraComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_proc_comp_coti: {
    id: 'mnu_sum_proc_comp_coti',
    title: 'Cotizaciones',
    component: CotizacionesComponent,
    width: 1100,
    height: 640
  }
};
