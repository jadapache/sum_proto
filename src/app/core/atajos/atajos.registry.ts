import { ADM_MOD_ATAJOS } from '../../modules/adm-mod/adm-mod.registry';
import { SUM_MOD_ATAJOS } from '../../modules/sum-mod/sum-mod.registry';
import { AtajoPantalla } from './atajos.model';

/** Atajos de acceso a pantallas de todos los módulos; cada módulo declara los suyos junto a su registro de pantallas. */
export const ATAJOS_DE_MODULOS: readonly AtajoPantalla[] = [...SUM_MOD_ATAJOS, ...ADM_MOD_ATAJOS];
