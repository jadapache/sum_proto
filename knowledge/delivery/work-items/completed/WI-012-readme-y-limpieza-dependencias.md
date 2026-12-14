---
type: chore
id: WI-012
title: README y limpieza de dependencias vestigiales (TASK-021)
knowledge_level: K1
status: completed
phase: now
initiative: RM-011
domains: []
code:
  - README.md
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-021
source_initiative: RM-011
source_roadmap_initiative: RM-011
source_work_item_candidate: WI-CANDIDATE-021
source_title: README y limpieza de dependencias vestigiales (TASK-021)
source_context: >-
  Migrado desde el backlog SDD TASK-021
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-021 bajo RM-011.
dependencies:
  - TASK-001
summary: >-
  El README no menciona sum-mod/req-mod; `@tanstack/angular-hotkeys` y
  `FormDefinition
completed_at: '2026-12-11'
telemetry_work_item_id: 9fd121ed-f179-46d8-9912-7aafe61daa37
---

# README y limpieza de dependencias vestigiales (TASK-021)

> Type: chore · Level: K1 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-011
- Work Item Candidate: WI-CANDIDATE-021
- Tarea original (trazabilidad): **TASK-021** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

El README no menciona sum-mod/req-mod; `@tanstack/angular-hotkeys` y `FormDefinition.width/height` quedaron sin uso tras eliminar el MDI.

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: — (`knowledge/sources/05-features/`).
- Reglas: — (`knowledge/product/rules-and-states.md`).
- Contratos: — (`knowledge/tech/contracts.md`).
- Dependencias: TASK-001.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Modificar `core/shell` y `package.json` requiere aprobación.

## Scope

- Actualizar README con sum-mod/req-mod y Kaddo.
- Opcional, **con confirmación del líder**: retirar `@tanstack/angular-hotkeys` y `width/height` vestigiales.

## Out of scope

- Cambios funcionales.

## Acceptance Criteria

- [ ] El README coincide con el código; si se aprueba la limpieza, `ng build` y `ng test` siguen pasando.

## Validation

Revisión de README y build.

Pruebas asociadas: — (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] ¿Se aprueba retirar dependencias vestigiales?

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

| Glob | Justificación |
|---|---|
| `README.md` | Añadir `sum-mod`/`req-mod` y la estructura Kaddo. Hoy lista solo el shell y otros módulos (secciones Características, Módulos, Estructura principal). |

**Cambio frente a la propuesta original** (`README.md`, `package.json`): `package.json` **sale del `code:`** hasta que el líder confirme el retiro de `@tanstack/angular-hotkeys`, como exige el Scope.

**Ownership condicional (se añade solo con confirmación explícita del líder):**
- `package.json` y `package-lock.json`: retirar `@tanstack/angular-hotkeys` (`package.json:24`). Verificado: ningún archivo de `src/` lo importa. El lock debe acompañar al cambio.

**Excluido a propósito:** los `width/height` vestigiales. Viven en `core/shell/form-registry.ts` (`FormDefinition`) y en todos los registros de módulos; tocarlos implica modificar el shell (Q-032) y el Out of scope prohíbe cambios funcionales. Si se quieren retirar, debería ser un WI aparte con aprobación explícita.

**Solapamientos:** ninguno con otros WI.

## Evidencia esperada

- Diff de README

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: update readme with sum-mod, req-mod and kaddo. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
