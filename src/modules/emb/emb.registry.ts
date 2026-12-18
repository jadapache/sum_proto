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
};
