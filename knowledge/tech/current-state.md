---
type: current-state
project_state: legacy
generated_by: kaddo-bootstrap
template_version: 1
consolidated_from:
  - knowledge/sources/04-ui/angular-ui-inventory.md
  - knowledge/sources/06-api/integration-boundaries.md
  - knowledge/sources/09-implementation/agent-context-package.md
  - .kaddo/scan.json
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Current State

## What exists today (confirmado)
- Proyecto Angular `sum_proto` (commit `069e0ef`, D-009): shell de pantalla única (`core/shell`), menú del ERP con ids `mnu_*`, búsqueda, slugs `/:moduleSlug/:formSlug`. **Sin MDI, sin comandos, sin atajos** (no reintroducir).
- Sobre esa base se construyó el módulo Suministros (`src/modules/sum`, WI-001..WI-048; ver `knowledge/delivery/roadmap.md`) y desde 2026-12-16 el repositorio tiene forma de monorepo (`src/modules/*` con entrada pública `@sahi/<mod>` y `src/libs/*`; ver `tech/codebase.md` y D-020).
- Sin backend ni `HttpClient` (D-002): servicios Angular con semillas, `localStorage` (metadatos) e IndexedDB (binarios PDF del expediente).
- Pruebas: Vitest + jsdom (`ng test`); 522 tests en 68 archivos, incluida la prueba de límites de arquitectura, y `ng build` OK (2026-12-16).

## Observed technical signals
Detalle en `knowledge/inventory.md` y `.kaddo/scan.json` (generados por `kaddo scan`): lenguaje TypeScript, gestor npm, directorio `src/`, señales de storage (`libs/common/storage`) y Vitest.

## Arquitectura confirmada
| Aspecto | Valor |
|---|---|
| Framework | Angular 22.2 standalone, signals, control-flow `@if/@for` |
| SSR | `@angular/ssr` + Express + hidratación → proteger `window`/`localStorage`/IndexedDB |
| Estilos | Tailwind 4 (PostCSS) + CSS por componente |
| Registro de pantallas | `APP_FORMS` en `core/shell/form-registry.ts`; entrada `{id: mnu_*, title, component}` |
| Estado | Servicios `providedIn: 'root'` (el componente se destruye al cambiar de opción) |
| Variantes de pantalla | Subclases/envoltorios delgados (el outlet no pasa inputs) |
| Persistencia | Semillas + localStorage + IndexedDB (fake-indexeddb en tests) |

## Arquitectura propuesta (no confirmada)
- Contratos API `API-001..028` como métodos de servicio con mismos request/response y códigos de error (paso futuro a HTTP = cambio de adaptador). Ver `knowledge/tech/contracts.md`.
- Modelo de dominio normalizado (aprobación como entidad, proveedor por FK, bitácora): `knowledge/tech/domain.md`.
- Arquitectura objetivo del programa (fuera de este prototipo): Angular + Spring Boot, monorepo, OpenTofu on-premise, MSSQL compartido.

## Pendiente de decisión
- Q-032: `ShellNavigationService` para saltos entre etapas con REQ-ID (modifica el shell; hoy TASK-022 bloqueada).
- Q-003: BD/UEN para semillas de catálogos.
- Retirar `@tanstack/angular-hotkeys` sin uso y `width/height` vestigiales de `FormDefinition` (TASK-021, confirmar con líder).
- Herramienta E2E (Playwright PROPUESTO; no incluida en la base).

## Known constraints
- Nunca escribir en la BD legado; DBHub solo lectura (RISK-001).
- Datos por navegador: la demo multi-actor se hace con selector de rol en un mismo navegador (RISK-010).
- Cuota de IndexedDB/localStorage (RISK-009): solo PDF ≤ 10 MB.

## Risks of interpretation
- No tratar el legado SAHISmart/MSSQL como parte del codebase: es evidencia, no plantilla (`knowledge/tech/legacy.md`).
- Los documentos antiguos mencionan `SumPrototype`/MDI: obsoleto desde D-009.
- Valores marcados PROPUESTO no son requisitos confirmados.

## Discrepancias detectadas (scan vs. documentación)
| # | Observación | Clasificación | Acción |
|---|---|---|---|
| 1 | `kaddo scan` detecta `framework: express` y no Angular | Limitación del scan (Angular 22 no reconocido; Express viene de `server.ts` SSR) | Documentado; stack real = Angular 22.2 (evidencia `package.json`) |
| 2 | Scan: "no test directory detected" | Falso negativo: specs `*.spec.ts` junto al código + Vitest | Documentado |
| 3 | `Possible domains: app` | No es un bounded context real; dominios reales: `sum` (módulo Suministros) y el shell (`app/core`) | Documentado |
| 4 | `agent-context-package.md` cita RULE-001..024, API-001..023, TEST-001..034, TASK-000..025 | Información desactualizada: hoy RULE-001..031, API-001..028, TEST hasta 045, TASK-000..022 | Fuente intacta; este knowledge usa los rangos vigentes |
| 5 | `package.json`, shell y `.gitignore` con cambios sin commitear | Estado de trabajo en curso | Sin acción (commits requieren confirmación) |

## Open questions
- [open] ¿Se adopta Playwright para E2E?
- [open] ¿Se aprueba Q-032 (modificar el shell)?
