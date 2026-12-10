import { FormDefinition } from '../../core/shell/form-registry';

export const ADM_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_Adm_Proc_Cita: {
    id: 'mnu_Adm_Proc_Cita',
    title: 'Gestión de Citas',
    loadComponent: () => import('./pages/citas/citas.component').then((m) => m.CitasComponent),
    width: 1040,
    height: 620
  },
  mnu_Adm_Proc_Aler: {
    id: 'mnu_Adm_Proc_Aler',
    title: 'Alertas',
    loadComponent: () => import('./pages/alertas-admisiones/alertas-admisiones.component').then((m) => m.AlertasAdmisionesComponent),
    width: 960,
    height: 540
  },
  mnu_Adm_Proc_Aten: {
    id: 'mnu_Adm_Proc_Aten',
    title: 'Atención del Paciente',
    loadComponent: () => import('./pages/atencion-paciente/atencion-paciente.component').then((m) => m.AtencionPacienteComponent),
    width: 1100,
    height: 680
  },
  mnu_adm_info_ProV: {
    id: 'mnu_adm_info_ProV',
    title: 'Contratos Próximos a Vencer',
    loadComponent: () => import('../con-mod/pages/contratos-pages/contratos-pages.component').then((m) => m.ProximoVencerComponent),
    width: 780,
    height: 480
  }
};
