import { describe, it, expect } from 'vitest';
import { toSlug, getSlugForForm, resolveFormBySlugs } from './slug-router';
import { MENU_MODULES } from '../menu-data';
import { menuVisible } from '../models/menu.model';

describe('slug-router', () => {
  it('should normalize strings into url-friendly slugs', () => {
    expect(toSlug('División Política Internacional')).toBe('division-politica-internacional');
    expect(toSlug('Configuración Destinos y Paquetes')).toBe('configuracion-destinos-y-paquetes');
  });

  it('should resolve form for entorno and division-politica', () => {
    const result = resolveFormBySlugs('entorno', 'division-politica-internacional');
    expect(result).toBeTruthy();
    expect(result?.formDef.id).toBe('mnu_apl_ento_dipo');
    expect(result?.moduleCode).toBe('apl');
  });

  it('should generate module-ordered path parts for a given formId', () => {
    const slugs = getSlugForForm('mnu_apl_ento_dipo', 'División Política Internacional');
    expect(slugs).toEqual({ moduleCode: 'apl', groupSlug: 'entorno', formSlug: 'division-politica-internacional' });
  });

  it('should order the path by module like appqas (/adm/procesos/...)', () => {
    const slugs = getSlugForForm('mnu_Adm_Proc_Cita');
    expect(slugs?.moduleCode).toBe('adm');
    expect(slugs?.groupSlug).toBe('procesos');
  });

  it('should resolve a 3-segment path filtering by module code and keep legacy 2-segment links', () => {
    const nuevo = resolveFormBySlugs('entorno', 'division-politica-internacional', 'apl');
    expect(nuevo?.formDef.id).toBe('mnu_apl_ento_dipo');
    expect(resolveFormBySlugs('entorno', 'division-politica-internacional', 'sum')?.moduleCode).toBe('apl'); // cae al fallback sin romper
    expect(resolveFormBySlugs('entorno', 'division-politica-internacional')?.formDef.id).toBe('mnu_apl_ento_dipo');
  });
  it('Requisiciones ya no es un módulo: sus pantallas cuelgan de Suministros › Insumos e Informes', () => {
    expect(getSlugForForm('mnu_sum_proc_soli_cons_soli', 'Requerimientos', 'sum')?.moduleCode).toBe('sum');
    expect(getSlugForForm('mnu_sum_info_req', 'Requisiciones', 'sum')?.moduleCode).toBe('sum');
    expect(getSlugForForm('mnu_req_proc_csl', 'Crear solicitud', 'req')?.moduleCode).not.toBe('req');
  });
  it('WI-043: el árbol de Suministros muestra solo Insumos, Informes, Configuración y Ayuda; las pantallas ocultas siguen con ruta', () => {
    const sum = MENU_MODULES.find((m) => m.code === 'sum')!;
    expect(menuVisible(sum.items).map((i) => i.name)).toEqual(['Insumos', 'Informes', 'Configuración', 'Ayuda']);
    for (const id of ['mnu_sum_proc_soli_soli', 'mnu_sum_proc_soli_spen', 'mnu_sum_proc_soli_asol']) {
      expect(getSlugForForm(id, undefined, 'sum')?.moduleCode, id).toBe('sum');
    }
  });
});
