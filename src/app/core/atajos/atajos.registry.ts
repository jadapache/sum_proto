import { ADM_MOD_ATAJOS } from '../../modules/adm-mod/adm-mod.atajos';
import { SUM_MOD_ATAJOS } from '../../modules/sum-mod/sum-mod.atajos';
import { AtajoPantalla } from './atajos.model';

/** Atajos de acceso a pantallas de todos los módulos; cada módulo declara los suyos en su archivo `*.atajos.ts` (separado del registro de pantallas, que se carga bajo demanda). */
export const ATAJOS_DE_MODULOS: readonly AtajoPantalla[] = [...SUM_MOD_ATAJOS, ...ADM_MOD_ATAJOS];
