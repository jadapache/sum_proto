import { MENU_MODULES } from '../menu-data';
import { MenuItem } from '../models/menu.model';
import { APP_FORMS, FormDefinition, getForm } from '../form-registry';

export interface RouteMatchResult {
  moduleCode: string;
  formDef: FormDefinition;
}

export function toSlug(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface FormSlugMeta {
  moduleCode: string;
  moduleSlug: string;
  groupSlug?: string;
  formSlug: string;
  formId: string;
  title: string;
}

const slugRegistry: FormSlugMeta[] = [];
let isInitialized = false;

function buildSlugRegistry(): void {
  if (isInitialized) return;
  isInitialized = true;

  for (const mod of MENU_MODULES) {
    const modSlug = toSlug(mod.name);
    for (const group of mod.items) {
      const groupSlug = toSlug(group.name);
      traverseMenuItems(group, mod.code, modSlug, groupSlug);
    }
  }

  // Complementar con entradas fijas de APP_FORMS si no están en el menú
  for (const [formId, formDef] of Object.entries(APP_FORMS)) {
    const existing = slugRegistry.find(r => r.formId === formId);
    if (!existing) {
      slugRegistry.push({
        moduleCode: 'apl',
        moduleSlug: 'entorno',
        formSlug: toSlug(formDef.title),
        formId,
        title: formDef.title
      });
    }
  }
}

function traverseMenuItems(
  item: MenuItem,
  moduleCode: string,
  moduleSlug: string,
  groupSlug: string
): void {
  if (item.children && item.children.length > 0) {
    for (const child of item.children) {
      traverseMenuItems(child, moduleCode, moduleSlug, groupSlug);
    }
    return;
  }

  const formSlug = toSlug(item.name);
  slugRegistry.push({
    moduleCode,
    moduleSlug,
    groupSlug,
    formSlug,
    formId: item.id,
    title: item.name
  });
}

export interface SlugsForm {
  /** Código del módulo (`sum`, `adm`…): primer segmento de la URL, como en appqas. */
  moduleCode: string;
  /** Grupo del menú (`procesos`, `configuracion`…): segundo segmento. */
  groupSlug: string;
  formSlug: string;
}

/** Ruta ordenada por módulo: `/{módulo}/{grupo}/{pantalla}` (ej. `/adm/procesos/impresion-de-manillas`). */
export function getSlugForForm(formId: string, title?: string, fallbackModuleCode = 'general'): SlugsForm | null {
  buildSlugRegistry();

  // La misma pantalla puede colgar de varios módulos (espejo del menú): se prefiere el módulo activo.
  const coincide = (r: FormSlugMeta) => r.formId === formId || (title && r.title === title);
  const match = slugRegistry.find(r => coincide(r) && r.moduleCode === fallbackModuleCode) ?? slugRegistry.find(coincide);
  if (match) {
    return {
      moduleCode: match.moduleCode,
      groupSlug: match.groupSlug || match.moduleSlug,
      formSlug: match.formSlug
    };
  }

  if (title) {
    return { moduleCode: fallbackModuleCode, groupSlug: 'general', formSlug: toSlug(title) };
  }

  return null;
}

export function getModuleCodeForForm(formId: string, title?: string): string | null {
  buildSlugRegistry();
  const match = slugRegistry.find(r => r.formId === formId || (title && r.title === title));
  return match ? match.moduleCode : null;
}

/**
 * Resuelve la pantalla de una URL. Con 3 segmentos se filtra por el código del módulo; los enlaces antiguos
 * de 2 segmentos (`/{grupo}/{pantalla}`) se siguen resolviendo.
 */
export function resolveFormBySlugs(moduleSlugParam: string, formSlugParam: string, moduleCodeParam?: string): RouteMatchResult | null {
  buildSlugRegistry();

  const modParam = toSlug(moduleSlugParam);
  const formParam = toSlug(formSlugParam);
  const codeParam = moduleCodeParam ? toSlug(moduleCodeParam) : null;
  const enModulo = (r: FormSlugMeta) => !codeParam || toSlug(r.moduleCode) === codeParam;

  // 1. Buscar coincidencia exacta por formSlug y (groupSlug o moduleSlug o moduleCode)
  const match = slugRegistry.find(r =>
    enModulo(r) &&
    getForm(r.formId) &&
    r.formSlug === formParam &&
    (r.groupSlug === modParam || r.moduleSlug === modParam || toSlug(r.moduleCode) === modParam)
  );

  const formDef = match ? getForm(match.formId) : null;
  if (match && formDef) {
    return {
      moduleCode: match.moduleCode,
      formDef
    };
  }

  // 2. Buscar solo por formSlug
  const looseMatch = slugRegistry.find(r => enModulo(r) && r.formSlug === formParam && getForm(r.formId));
  const looseForm = looseMatch ? getForm(looseMatch.formId) : null;
  if (looseMatch && looseForm) {
    return {
      moduleCode: looseMatch.moduleCode,
      formDef: looseForm
    };
  }

  // 3. Fallback en APP_FORMS
  for (const [key, formDef] of Object.entries(APP_FORMS)) {
    if (toSlug(formDef.title) === formParam || toSlug(key) === formParam) {
      return {
        moduleCode: 'apl',
        formDef
      };
    }
  }

  return null;
}
