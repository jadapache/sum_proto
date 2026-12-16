import { FormDefinition } from '../../app/core/shell/form-registry';

/**
 * Formularios de Suministros (D-001, A23). Se agregan aquí con el id de menú legado
 * (`mnu_sum_*`) a medida que se implementa cada pantalla; lo no registrado sigue abriendo
 * `GenericModuleViewComponent`.
 */
export const SUM_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_sum_proc_soli_cons_soli: {
    id: 'mnu_sum_proc_soli_cons_soli',
    title: 'Requerimientos',
    loadComponent: () => import('./feature/requerimientos/requerimientos.component').then((m) => m.RequerimientosComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_proc_inve_tran: {
    id: 'mnu_sum_proc_inve_tran',
    title: 'Recepción de Compra',
    loadComponent: () => import('./feature/despacho-recepcion/despacho-recepcion.component').then((m) => m.DespachoRecepcionComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_conf_actp: {
    id: 'mnu_sum_conf_actp',
    title: 'Solicitudes de código',
    loadComponent: () => import('./feature/solicitudes-codigo/solicitudes-codigo.component').then((m) => m.SolicitudesCodigoComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_proc_comp_orde: {
    id: 'mnu_sum_proc_comp_orde',
    title: 'Orden de compra',
    loadComponent: () => import('./feature/orden-compra/ordenes-compra.component').then((m) => m.OrdenesCompraComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_proc_comp_coti: {
    id: 'mnu_sum_proc_comp_coti',
    title: 'Cotizaciones',
    loadComponent: () => import('./feature/cotizaciones/cotizaciones.component').then((m) => m.CotizacionesComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_info_cop: {
    id: 'mnu_sum_info_cop',
    title: 'Consolidado por producto',
    loadComponent: () => import('./feature/informes-requisiciones/informes.variantes').then((m) => m.InformeConsolidadoProductoComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_info_cou: {
    id: 'mnu_sum_info_cou',
    title: 'Consolidado por ubicación',
    loadComponent: () => import('./feature/informes-requisiciones/informes.variantes').then((m) => m.InformeConsolidadoUbicacionComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_info_req: {
    id: 'mnu_sum_info_req',
    title: 'Informe de requerimientos',
    loadComponent: () => import('./feature/informes-requisiciones/informes.variantes').then((m) => m.InformeRequisicionesListadoComponent),
    width: 1100,
    height: 640
  },
  mnu_sum_info_ret: {
    id: 'mnu_sum_info_ret',
    title: 'Informe de requerimientos ampliado',
    loadComponent: () => import('./feature/informes-requisiciones/informes.variantes').then((m) => m.InformeRequisicionesAmpliadoComponent),
    width: 1100,
    height: 640
  }
};
