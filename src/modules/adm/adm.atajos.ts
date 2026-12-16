import { AtajoPantalla } from '../../app/core/atajos/atajos.model';

/** Atajos de acceso a pantallas de Admisiones (mockup anterior): solo vigentes con el módulo Admisiones activo. */
export const ADM_MOD_ATAJOS: AtajoPantalla[] = [
  {
    id: 'adm.atencion-paciente', modulo: 'adm', formId: 'mnu_Adm_Proc_Aten', titulo: 'Abrir Atención del Paciente',
    descripcion: 'Abrir o enfocar la ventana de Atención del Paciente', teclas: [{ tecla: 'Control+E' }]
  },
  {
    id: 'adm.citas', modulo: 'adm', formId: 'mnu_Adm_Proc_Cita', titulo: 'Abrir Citas',
    descripcion: 'Abrir o enfocar la ventana de Citas del módulo Admisiones', teclas: [{ tecla: 'Control+I' }]
  }
];
