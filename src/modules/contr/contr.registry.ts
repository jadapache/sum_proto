import { FormDefinition } from '../../app/core/shell/form-registry';

export const CON_MOD_FORMS: Record<string, FormDefinition> = {
  mnu_Con_Conf_Apac: {
    id: 'mnu_Con_Conf_Apac',
    title: 'Asociar Productos a Contratos',
    loadComponent: () => import('./pages/asociar-productos/asociar-productos.component').then((m) => m.AsociarProductosComponent),
    width: 860,
    height: 520
  },
  mnu_Con_Conf_Cond: {
    id: 'mnu_Con_Conf_Cond',
    title: 'Condiciones sobre tarifa',
    loadComponent: () => import('./pages/condiciones-tarifa/condiciones-tarifa.component').then((m) => m.CondicionesTarifaComponent),
    width: 820,
    height: 500
  },
  mnu_Con_Conf_cont: {
    id: 'mnu_Con_Conf_cont',
    title: 'Contratante',
    loadComponent: () => import('./pages/contratos-pages/contratos-pages.component').then((m) => m.ContratanteComponent),
    width: 760,
    height: 460
  },
  mnu_Con_Conf_Enti: {
    id: 'mnu_Con_Conf_Enti',
    title: 'Entidades',
    loadComponent: () => import('./pages/contratos-pages/contratos-pages.component').then((m) => m.EntidadesComponent),
    width: 760,
    height: 460
  },
  mnu_Con_Conf_Tabl: {
    id: 'mnu_Con_Conf_Tabl',
    title: 'Tablas Básicas',
    loadComponent: () => import('./pages/contratos-pages/contratos-pages.component').then((m) => m.TablasBasicasComponent),
    width: 760,
    height: 460
  },
  mnu_Con_Conf_Tari: {
    id: 'mnu_Con_Conf_Tari',
    title: 'Tarifas',
    loadComponent: () => import('./pages/contratos-pages/contratos-pages.component').then((m) => m.TarifasComponent),
    width: 760,
    height: 460
  },
  mnu_Con_Conf_CDPA: {
    id: 'mnu_Con_Conf_CDPA',
    title: 'Configuración Destinos y Paquetes',
    loadComponent: () => import('./pages/contratos-pages/contratos-pages.component').then((m) => m.DestinosPaquetesComponent),
    width: 760,
    height: 460
  }
};
