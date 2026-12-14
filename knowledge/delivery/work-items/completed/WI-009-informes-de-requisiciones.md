---
type: feature
id: WI-009
title: Informes de requisiciones (TASK-018)
knowledge_level: K2
status: completed
phase: now
initiative: RM-010
domains:
  - req-mod
code:
  - src/app/modules/sum-mod/pages/informes-requisiciones/**
  - src/app/modules/sum-mod/services/informes-requisiciones.service.*
  - src/app/modules/sum-mod/domain/csv-export.*
  - src/app/modules/req-mod/req-mod.registry.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-018
source_initiative: RM-010
source_roadmap_initiative: RM-010
source_work_item_candidate: WI-CANDIDATE-018
source_title: Informes de requisiciones (TASK-018)
source_context: >-
  Migrado desde el backlog SDD TASK-018
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-018 bajo RM-010.
dependencies:
  - WI-008
summary: >-
  El módulo Requisiciones incluye informes consolidados y listados (FEATURE-030,
  PROPUESTO)
completed_at: '2026-12-11'
telemetry_work_item_id: 5993a1e8-3e75-461d-b1fd-e6ebdb2112c2
---

# Informes de requisiciones (TASK-018)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-010
- Work Item Candidate: WI-CANDIDATE-018
- Tarea original (trazabilidad): **TASK-018** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

El módulo Requisiciones incluye informes consolidados y listados (FEATURE-030, PROPUESTO).

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-030 (`knowledge/sources/05-features/`).
- Reglas: — (`knowledge/product/rules-and-states.md`).
- Contratos: — (`knowledge/tech/contracts.md`).
- Dependencias: WI-008.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Variantes exactas no especificadas en detalle (PROPUESTO).

## Scope

- `InformesRequisicionesComponent` con 4 variantes (subclases delgadas) y exportación CSV.

## Out of scope

- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] Las 4 variantes de informe muestran datos coherentes con las bandejas y exportan CSV (TEST-042).

## Validation

Vitest de agregaciones/CSV; navegador.

Pruebas asociadas: TEST-042 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- None

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Rutas nuevas salvo `req-mod.registry.ts`.

| Glob | Justificación |
|---|---|
| `pages/informes-requisiciones/**` | `InformesRequisicionesComponent` y sus 4 subclases delgadas (`mnu_req_info_cop`, `_cou`, `_req`, `_ret`, que existen en `menu-data.ts`). El nombre sigue a `04-ui/ui-process-mapping.md` (`informes-requisiciones/`). |
| `services/informes-requisiciones.service.*` | Consolidado por producto, por ubicación, listado y ampliado (solo lectura sobre `RequerimientoService`). |
| `domain/csv-export.*` | Exportación CSV en cliente, con su spec. |
| `req-mod/req-mod.registry.ts` (existente) | Registrar los 4 menús `mnu_req_info_*`. |

**Reducciones frente a la propuesta original** (`req-mod/**`, `sum-mod/pages/informes/**`):
- `req-mod/**` era excesivo: el módulo solo contiene el registro; se redujo a `req-mod.registry.ts`.
- `pages/informes/**` → `pages/informes-requisiciones/**`, el nombre del mapeo de UI.

**No se incluyen:** `sum-mod.registry.ts` (los informes son de Requisiciones), `requerimiento.service.ts` (se lee), la máquina de estados ni `core/shell/**`.

**Solapamiento resuelto:** `req-mod.registry.ts` con WI-004 (`mnu_req_proc_tab`), por secuencia WI-004 → … → WI-009.

## Evidencia esperada

- Specs Vitest

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add requisitions reports with csv export. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
