# A21 — Inventario UI Angular (base `sum_proto`)
Fuente: `sum_proto.zip` (SRC-003 v2), commit `069e0ef "initial load"`, analizado 2026-11-30. **Reemplaza** el análisis de `SumPrototype` (shell MDI), que queda obsoleto (D-009).

## Hallazgos principales (CONFIRMADO)
1. **Sin MDI ni comandos.** Se eliminaron `core/mdi`, `core/commands`, el catálogo de atajos y `provideHotkeys`. El shell (`core/shell/components/app-shell`) muestra **un solo formulario a la vez** en el área de trabajo mediante `NgComponentOutlet` (`activeForm` signal).
2. **Sin pantallas de Suministros ni Requisiciones** (igual que antes): solo hay `adm-mod`, `con-mod`, `apl-mod`; el resto abre `GenericModuleViewComponent`.
3. **Cambiar de opción destruye el componente anterior** → el estado de trabajo debe vivir en servicios `providedIn: 'root'`, no en el componente.
4. **El outlet no pasa inputs** (`[ngComponentOutlet]` sin `ngComponentOutletInputs`) → un mismo componente con variantes (nivel de aprobación, tipo de informe) se registra mediante **subclases/envoltorios delgados**, uno por opción de menú.
5. **No hay navegación programática entre formularios**: `openFormById` es método del shell; la URL se actualiza con `Location.replaceState` y el deep link `/:moduleSlug/:formSlug` solo se lee en `ngOnInit`. Una pantalla no puede "abrir otra pantalla" sin modificar el shell → Q-032.
6. `FormDefinition.width/height` siguen en el registro pero **ya no se usan** (vestigio del MDI).
7. `@tanstack/angular-hotkeys` sigue en `package.json` pero **no se usa** ni se provee. `numeracion-modal` ya no registra Enter/Escape.
8. Se eliminó `source_base/menu.json`; el menú vive solo en `core/shell/menu-data.ts` (mismos ids `mnu_*`).
9. El README **ahora sí coincide** con el código (core/shell, form-registry.ts, APP_FORMS).

## Stack y convenciones
| Aspecto | Valor | Evidencia |
|---|---|---|
| Framework | Angular 22.2 standalone, signals, control-flow `@if/@for` | package.json, numeracion.component.ts |
| SSR | `@angular/ssr` + Express + hidratación; proteger `window`/`localStorage`/IndexedDB | server.ts, app.config.ts, division-politica.service.ts |
| Estilos | Tailwind 4 (PostCSS) + CSS por componente | .postcssrc.json |
| Registro | `APP_FORMS` en `core/shell/form-registry.ts` = `inicio` + `CON_MOD_FORMS` + `APL_MOD_FORMS` + `ADM_MOD_FORMS`; entrada `{ id: <mnu_*>, title, component, width, height }`; fallback `GenericModuleViewComponent` | form-registry.ts |
| Rutas | `''` y `:moduleSlug/:formSlug` → `AppShellComponent`; slugs desde menú (`slug-router.ts`) | app.routes.ts |
| Búsqueda | Filtro del menú del módulo activo + búsqueda global de opciones (máx. 20) | app-shell.component.ts |
| Datos | Estáticos en componente o servicio con semilla JSON + localStorage (`DivisionPoliticaService`). Sin HttpClient | grep |
| Pruebas | Vitest + jsdom; specs: `app.spec.ts`, `slug-router.spec.ts` | angular.json |

## Componentes existentes
| ID | Archivo | Componente | Propósito | Reutilizable |
|---|---|---|---|---|
| UI-001 | core/shell/components/app-shell | AppShellComponent | Encabezado, barra de módulos, menú colapsable, búsqueda, área de trabajo única | **Sí — contenedor** (no modificar salvo Q-032) |
| UI-003 | core/shell/components/menu-node | MenuNodeComponent | Árbol de menú | Automático |
| UI-004 | core/shell/components/inicio-view | InicioViewComponent | Bienvenida | No |
| UI-006 | shared/components/generic-module-view | GenericModuleViewComponent | Placeholder | Fallback |
| UI-007 | apl-mod/pages/numeracion (+ numeracion-modal) | NumeracionComponent | **Patrón bandeja: header + filtros + tabla + modal** (sin hotkeys) | **Plantilla de bandejas** |
| UI-008 | apl-mod/pages/division-politica + services + models + data | DivisionPoliticaComponent | **Patrón CRUD con servicio root, semilla JSON y localStorage SSR-safe** | **Plantilla de servicios y formularios** |
| UI-009 | apl-mod/pages/documentos-valores-pago | — | Formulario/listado | Referencia de layout |
| UI-010 | con-mod/pages/asociar-productos | — | Asociación | Referencia producto-proveedor |
| UI-011/012 | con-mod, adm-mod restantes | — | Estáticas | No |

(UI-002 MdiWindow y UI-005 ShortcutHelp ya no existen.)

## Opciones de menú relevantes
Sin cambios respecto a la revisión anterior: ver tabla de ids en `ui-process-mapping.md` (sum: soli_soli, soli_cons_soli, soli_vsol, soli_asol, inve_tran, comp_coti, comp_orde, conf_actp; req: inic_msl, proc_csl/pap/vob/vod/apr/apd/dev/tic/tab/vibo, info_*). Verificados en `core/shell/menu-data.ts`.
