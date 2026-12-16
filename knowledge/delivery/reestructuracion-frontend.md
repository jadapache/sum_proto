---
type: delivery-log
updated_at: 2026-12-16
---

# Reestructuración del frontend (forma de monorepo)

Refactor general sin cambio de comportamiento: cada módulo como «app» en `src/modules/`, lo transversal en `src/libs/`, dependencias en una sola dirección. No es un Work Item. Plan por etapas; este documento registra cada una. Los defectos que se hallen al mover **no** se corrigen aquí: quedan como candidatos a WI.

## Etapa 1 — `libs/`, alias y traslado de lo transversal

- **Qué se movió (`git mv`)**
  - `app/core/storage/*` → `libs/common/storage/`
  - `app/shared/utils/*` → `libs/common/utils/`
  - `app/shared/ui/*` (salvo estilos) → `libs/ui-components/`
  - `app/shared/ui/styles/*` → `libs/ui-styles/`
  - `app/modules/sum-mod/shared/estilos/pantalla.css` → `libs/ui-styles/pantalla.css` (lo usan 10 componentes de Suministros y `visor-pdf`; en `libs` para que ninguna librería dependa de un módulo)
- **Alias** (`tsconfig.json`): `@sahi/common` → `src/libs/common/index.ts`; `@sahi/ui` → `src/libs/ui-components/index.ts`. Cada `index.ts` re-exporta todo lo no-spec de su librería. Los alias `@sahi/sum|apl|adm|con` se agregan en las etapas 2 y 3.
- **Imports:** 143 reescritos (a `@sahi/common` / `@sahi/ui` desde fuera de las librerías; relativos recalculados dentro de ellas). `styles.css` apunta a `libs/ui-styles/`.
- **Pruebas:** antes 67 archivos / 519 tests; después 67 / 519.
- **`ng build`:** OK antes y después (incluye el prerender SSR, que resuelve los alias).
- **Recorrido manual del menú:** validado por el usuario (2026-12-16).
- **Excepciones a las reglas de dependencia:** ninguna.
- **Defectos hallados:** ninguno.

## Etapa 2 — Suministros como «app» con capas

- **Qué se movió (`git mv`, 166 archivos):** `app/modules/sum-mod/` → `src/modules/sum/`.
  - `models/` y `domain/` → `domain/models/` y `domain/`
  - `services/`, `data/`, `testing/` → `data-access/services|data|testing/`
  - `pages/*` → `feature/*`
  - `shared/` y `components/` con servicios (expediente, aprobaciones, items-solicitud, solicitud-codigo, stock-panel, selector-rol) → `feature/compartido/`; sin servicios (asignacion, buscar-insumos, cotizaciones, guia-etapa, `estado-flujo.pipe`) → `ui/`
  - `acciones-lote.service` y `solicitar-codigo-flujo.service` (abren modales) → `feature/compartido/servicios/`
  - `domain/pdf.ts` y `domain/solicitud-form.ts` (importan servicios o semillas) → `data-access/logica-con-servicios/`
  - `sum-mod.registry.ts` y `sum-mod.atajos.ts` → `sum.registry.ts` y `sum.atajos.ts` (solo el nombre del archivo; las constantes `SUM_MOD_*` no cambian)
- **Entrada pública:** `modules/sum/index.ts` exporta lo único que usa el shell: `DemoService`, `UsuarioService`, `RequerimientoContextService`, `filtros-requerimientos`, `SelectorRolComponent`, el registro y los atajos. El shell (`app.config`, `form-registry`, `atajos.registry`, `menu-usuario`) importa solo `@sahi/sum`. Alias agregado en `tsconfig.json`. `req-mod` ya no existía.
- **Imports/rutas reescritos:** 410 (incluye `styleUrl(s)`).
- **Pruebas:** antes 67 archivos / 519 tests; después 67 / 519. **`ng build`:** OK.
- **Recorrido manual del menú (dos roles):** validado por el usuario (2026-12-16).
- **Excepciones a las reglas de capas** (se declaran en la spec de límites, etapa 4):
  - `domain/models/requerimiento.model.ts` importa un tipo de `data-access/data/seed.mock` (solo tipo; no se reescribe).
  - Specs: `domain/pdf-solicitud.spec.ts`, `data-access/services/orden-compra.service.spec.ts` y `ui/guia-etapa/guia-etapa.component.spec.ts` importan otras capas para armar escenarios. La regla de capas se aplicará a código de producción, no a `*.spec.ts`.
- **Defectos hallados:** ninguno.

## Etapa 3 — Módulos base (adm, apl, contr)

- **Qué se movió (`git mv`, 48 archivos), solo mover, sin capas internas:** `app/modules/adm-mod` → `src/modules/adm`, `app/modules/apl-mod` → `src/modules/apl`, `app/modules/con-mod` → `src/modules/contr`. Los archivos `<mod>-mod.registry|atajos` pasan a `<mod>.registry|atajos`.
- **Nombre `contr`, no `con`:** `CON` es un nombre reservado de Windows; no se puede crear una carpeta `con/`. Decisión del usuario (2026-12-16): carpeta y alias `@sahi/contr`.
- **Entrada pública:** cada módulo tiene `index.ts` y su alias (`@sahi/adm`, `@sahi/apl`, `@sahi/contr`). El shell (`form-registry`, `atajos.registry`) importa solo los alias. `src/app/modules/` y `src/app/shared/` quedaron vacíos y se eliminaron.
- **Imports reescritos:** 10.
- **Pruebas:** antes 67 archivos / 519 tests; después 67 / 519. **`ng build`:** OK.
- **Excepción a la regla 1 (entre módulos):** `adm/adm.registry.ts` carga `ProximoVencerComponent` de `@sahi/contr` (`import(@sahi/contr)`). Acoplamiento que ya existía; no se reescribe. Por eso `contr/index.ts` exporta también `contratos-pages.component`.
- **Recorrido manual del menú:** validado por el usuario (2026-12-16).
- **Defectos hallados:** ninguno.

## Etapa 4 — Prueba de límites de arquitectura

- **Qué se agregó:** `src/architecture.spec.ts` (Vitest, sin dependencias nuevas: `node:fs` y expresiones regulares). Recorre los `.ts` de producción de `src/` y falla si un import viola las reglas 1 a 4 (entre módulos, shell solo por `@sahi/<mod>`, libs sin `modules/` ni `app/`, capas de `modules/sum`). Los `*.spec.ts` no se evalúan: arman escenarios con varias capas. Corre en el hook `pre-commit` (`npm test`).
- **Excepciones declaradas (lista explícita con motivo, dentro de la spec):**
  1. `modules/adm/adm.registry` → `modules/contr` (carga `ProximoVencerComponent`; acoplamiento previo).
  2. `modules/sum/domain/models/requerimiento.model` → `modules/sum/data-access` (solo un tipo de la semilla).
  Una tercera prueba falla si una excepción deja de usarse, para que no queden obsoletas.
- **Validación provocando cada violación** (archivos temporales ya eliminados): entre módulos (`apl → @sahi/sum`), shell con ruta interna (`app → ../modules/sum/domain/...`), librería hacia módulo (`libs/common → @sahi/sum`), `domain` con `@angular/core`, `domain → data-access`, `data-access → feature` y `ui → data-access`. Las siete fallaron con el mensaje esperado; después se revirtieron.
- **Pruebas:** antes 67 archivos / 519 tests; después 68 / 522 (la spec nueva aporta 1 archivo y 3 tests).
- **Defectos hallados:** ninguno.

## Cambios de identidad del proyecto (decisión del usuario, 2026-12-16)

- `project.name` de Kaddo: `sahierp_proto` (reemplaza a `erp_prop`, que el plan consideraba).
- Título de `knowledge/knowledge.md` y de la página (`src/index.html`): **SAHIErp Proto**.

## Etapa 5 — Conocimiento Kaddo al día

- **`tech/codebase.md`:** nueva estructura (`src/app` shell, `src/modules/*`, `src/libs/*`), alias, reglas de dependencia, excepciones declaradas y patrón 5 «una entrada pública por módulo» (reemplaza al patrón 5 anterior).
- **`tech/current-state.md`:** estado vigente (monorepo, 522 tests en 68 archivos) y dominios reales (`sum` y el shell).
- **`tech/decisions/decisions-log.md`:** **D-020** (2026-12-16, Daniel, FCV): reestructuración sin cambio de comportamiento; se actualizó también D-001.
- **`.kaddo/config.yml`:** `domains: [sum]` (se agregará `emb` cuando exista). `project.name` queda `sahierp_proto`.
- **Rutas viejas corregidas** en `knowledge.md`, `product/capabilities.md`, `tech/domain.md`, `tech/discovery/db-lookup.md`, `delivery/test-traceability.md` y `README.md`. El kit (`docs/kit-levantamiento/`) no citaba rutas de código viejas. Los Work Items completados y `sources/suministros/rediseno-ui/plan-rediseno-suministros.md` no se reescriben (historia).
- **Pendiente:** correr `kaddo scan` (interactivo) para que `.kaddo/scan.json` y el context pack dejen de citar `sum-mod`; hasta entonces `context-pack.md` conserva ~43 menciones viejas generadas por el scan anterior.
