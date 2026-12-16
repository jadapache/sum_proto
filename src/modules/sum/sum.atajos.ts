import { inject } from '@angular/core';
import { AtajoPantalla } from '../../app/core/atajos/atajos.model';
import { FILTROS_REQ_VACIOS } from './domain/filtros-requerimientos';
import { RequerimientoContextService } from './data-access/services/requerimiento-context.service';

/**
 * Atajos de acceso a pantallas de Suministros, tomados del legado (menú Procesos). Solo están vigentes con el
 * módulo Suministros activo. `Ctrl+T` solo existe en la aplicación instalada (PWA): en una pestaña el navegador
 * lo reserva, así que ahí se usa `Alt+T`. Inventario físico (`Ctrl+F`) e Impresión de etiquetas (`Ctrl+E`) del
 * legado no tienen pantalla en el prototipo.
 */
export const SUM_MOD_ATAJOS: AtajoPantalla[] = [
  {
    id: 'sum.crear-solicitud', modulo: 'sum', formId: 'mnu_sum_proc_soli_cons_soli', titulo: 'Nuevo requerimiento',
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
    id: 'sum.transacciones-inventario', modulo: 'sum', formId: 'mnu_sum_proc_inve_tran', titulo: 'Recepción de Compra',
    descripcion: 'Abrir Recepción de Compra',
    teclas: [{ tecla: 'Control+T', soloPwa: true }, { tecla: 'Alt+T' }]
  }
];
