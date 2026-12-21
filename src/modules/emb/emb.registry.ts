import { alRestablecerDemo } from '@sahi/common';
import { FormDefinition } from '../../app/core/shell/form-registry';

/**
 * Formularios de Embargos y Retenciones. Se registran con el id de menú (`mnu_adp_proc_atpe_embr_*`);
 * el módulo vive en Administración de personal (Nómina).
 */
export const EMB_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_adp_proc_atpe_embr_medi: {
    id: 'mnu_adp_proc_atpe_embr_medi',
    title: 'Embargos y retenciones',
    loadComponent: () => import('./feature/medidas/medidas.component').then((m) => m.MedidasComponent),
    width: 1100,
    height: 640,
  },
  mnu_adp_proc_atpe_embr_liqu: {
    id: 'mnu_adp_proc_atpe_embr_liqu',
    title: 'Liquidación de embargos',
    loadComponent: () => import('./feature/liquidacion/liquidacion.component').then((m) => m.LiquidacionComponent),
    width: 1100,
    height: 640,
  },
  mnu_adp_proc_atpe_embr_repo: {
    id: 'mnu_adp_proc_atpe_embr_repo',
    title: 'Reportes a entidades',
    loadComponent: () => import('./feature/reportes/reportes.component').then((m) => m.ReportesComponent),
    width: 1100,
    height: 640,
  },
};

/** «Restablecer datos de demo»: borra lo guardado de Embargos y vuelve a la semilla (los servicios se cargan al vuelo). */
alRestablecerDemo(async (injector) => {
  const { LiquidacionService } = await import('./data-access/liquidacion.service');
  injector.get(LiquidacionService).restablecer();
  const { ReportesService } = await import('./data-access/reportes.service');
  injector.get(ReportesService).restablecer();
});
