import { inject } from '@angular/core';
import { AtajoPantalla } from '../../core/atajos/atajos.model';
import { FormDefinition } from '../../core/shell/form-registry';
import { FILTROS_REQ_VACIOS } from './domain/filtros-requerimientos';
import { RequerimientoContextService } from './services/requerimiento-context.service';
import {
  InformeConsolidadoProductoComponent, InformeConsolidadoUbicacionComponent, InformeRequisicionesAmpliadoComponent,
  InformeRequisicionesListadoComponent
} from './pages/informes-requisiciones/informes.variantes';
import { RequerimientosComponent } from './pages/requerimientos/requerimientos.component';
import { AprobacionesSolicitudComponent } from './pages/aprobaciones/aprobaciones.variantes';
import { DespachoRecepcionComponent } from './pages/despacho-recepcion/despacho-recepcion.component';
import { ActualizaProductosComponent } from './pages/actualiza-productos/actualiza-productos.component';
import { OrdenCompraComponent } from './pages/orden-compra/orden-compra.component';
import { CotizacionesComponent } from './pages/cotizaciones/cotizaciones.component';

/**
 * Formularios de Suministros (D-001, A23). Se agregan aquí con el id de menú legado
 * (`mnu_sum_*`) a medida que se implementa cada pantalla; lo no registrado sigue abriendo
 * `GenericModuleViewComponent`.
 */
export const SUM_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_sum_proc_soli_cons_soli: {
    id: 'mnu_sum_proc_soli_cons_soli',
    title: 'Requerimientos',
    component: RequerimientosComponent,
    width: 1100,
    height: 640
  }
,
  mnu_sum_proc_soli_soli: {
    id: 'mnu_sum_proc_soli_soli',
    title: 'Crear solicitud',
    component: RequerimientosComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_proc_soli_spen: {
    id: 'mnu_sum_proc_soli_spen',
    title: 'Requerimientos',
    component: RequerimientosComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_proc_soli_asol: {
    id: 'mnu_sum_proc_soli_asol',
    title: 'Aprobar solicitud',
    component: AprobacionesSolicitudComponent,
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
  },
  mnu_sum_info_cop: {
    id: 'mnu_sum_info_cop',
    title: 'Consolidado por producto',
    component: InformeConsolidadoProductoComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_info_cou: {
    id: 'mnu_sum_info_cou',
    title: 'Consolidado por ubicación',
    component: InformeConsolidadoUbicacionComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_info_req: {
    id: 'mnu_sum_info_req',
    title: 'Requisiciones',
    component: InformeRequisicionesListadoComponent,
    width: 1100,
    height: 640
  },
  mnu_sum_info_ret: {
    id: 'mnu_sum_info_ret',
    title: 'Requisiciones ampliado',
    component: InformeRequisicionesAmpliadoComponent,
    width: 1100,
    height: 640
  }
};

/**
 * Atajos de acceso a pantallas de Suministros, tomados del legado (menú Procesos). Solo están vigentes con el
 * módulo Suministros activo. `Ctrl+T` solo existe en la aplicación instalada (PWA): en una pestaña el navegador
 * lo reserva, así que ahí se usa `Alt+T`. Inventario físico (`Ctrl+F`) e Impresión de etiquetas (`Ctrl+E`) del
 * legado no tienen pantalla en el prototipo.
 */
export const SUM_MOD_ATAJOS: AtajoPantalla[] = [
  {
    id: 'sum.crear-solicitud', modulo: 'sum', formId: 'mnu_sum_proc_soli_soli', titulo: 'Crear solicitud',
    descripcion: 'Abrir Requerimientos en la pestaña «Requerimiento» para crear uno nuevo', teclas: [{ tecla: 'Control+S' }],
    preparar: () => {
      const ctx = inject(RequerimientoContextService);
      ctx.edicionId.set(null);
      ctx.pestanaRequerimientos.set('REQUERIMIENTO');
    }
  },
  {
    id: 'sum.solicitudes-pendientes', modulo: 'sum', formId: 'mnu_sum_proc_soli_cons_soli', titulo: 'Solicitudes pendientes',
    descripcion: 'Abrir Requerimientos › Consultar con «Requieren mi acción»', teclas: [{ tecla: 'Control+D' }],
    preparar: () => {
      const ctx = inject(RequerimientoContextService);
      ctx.filtrosRequerimientos.set({ ...FILTROS_REQ_VACIOS, requierenAccion: true });
      ctx.pestanaRequerimientos.set('CONSULTAR');
    }
  },
  {
    id: 'sum.orden-compra', modulo: 'sum', formId: 'mnu_sum_proc_comp_orde', titulo: 'Orden de compra',
    descripcion: 'Abrir Orden de compra', teclas: [{ tecla: 'Control+O' }]
  },
  {
    id: 'sum.transacciones-inventario', modulo: 'sum', formId: 'mnu_sum_proc_inve_tran', titulo: 'Transacciones de inventario',
    descripcion: 'Abrir Transacciones de inventario (despacho y recepción)',
    teclas: [{ tecla: 'Control+T', soloPwa: true }, { tecla: 'Alt+T' }]
  }
];
