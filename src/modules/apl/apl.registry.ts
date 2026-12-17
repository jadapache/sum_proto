import { FormDefinition } from '../../app/core/shell/form-registry';

export const APL_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_apl_ento_dipo: {
    id: 'mnu_apl_ento_dipo',
    title: 'División Política Internacional',
    loadComponent: () => import('./pages/division-politica/division-politica.component').then((m) => m.DivisionPoliticaComponent),
    width: 920,
    height: 560
  },
  mnu_apl_ento_dpag: {
    id: 'mnu_apl_ento_dpag',
    title: 'Documentos Valores de Pago',
    loadComponent: () => import('./pages/documentos-valores-pago/documentos-valores-pago.component').then((m) => m.DocumentosValoresPagoComponent),
    width: 940,
    height: 580
  },
  mnu_apl_ento_nume: {
    id: 'mnu_apl_ento_nume',
    title: 'Numeración',
    loadComponent: () => import('./pages/numeracion/numeracion.component').then((m) => m.NumeracionComponent),
    width: 900,
    height: 520
  }
};
