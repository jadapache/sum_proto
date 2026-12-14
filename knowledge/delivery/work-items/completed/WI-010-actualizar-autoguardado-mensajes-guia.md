---
type: feature
id: WI-010
title: 'Mensajes guía entre etapas (TASK-019, alcance reducido)'
knowledge_level: K2
status: completed
phase: now
initiative: RM-011
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/shared/guia-etapa/**
  - src/app/modules/sum-mod/domain/guia-etapa.*
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.ts
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.html
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-019
source_initiative: RM-011
source_roadmap_initiative: RM-011
source_work_item_candidate: WI-CANDIDATE-019
source_title: 'Botón Actualizar, autoguardado y mensajes guía (TASK-019)'
source_context: >-
  Migrado desde el backlog SDD TASK-019
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-019 bajo RM-011.
dependencies:
  - WI-008
summary: >-
  Sin navegación programática entre pantallas (Q-032), el usuario necesita
  mensajes guía entre etapas
completed_at: '2026-12-11'
telemetry_work_item_id: d641161e-5d30-4b2c-8d44-0de6e8a98b21
---

# Mensajes guía entre etapas (TASK-019, alcance reducido)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-011
- Work Item Candidate: WI-CANDIDATE-019
- Tarea original (trazabilidad): **TASK-019** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

Sin navegación programática entre pantallas (Q-032), el usuario necesita mensajes guía entre etapas.

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: — (`knowledge/sources/05-features/`).
- Reglas: — (`knowledge/product/rules-and-states.md`).
- Contratos: — (`knowledge/tech/contracts.md`).
- Dependencias: WI-008.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Solapamiento con el autoguardado ya entregado en TASK-008.

## Scope

- **Alcance reducido (decisión del usuario):** solo los **mensajes guía entre etapas** (sin atajos ni comandos, D-009): según el estado del REQ-ID, indicar la siguiente etapa y la pantalla del menú donde continuar.
- Integración en el **drawer del expediente**, presente en todas las pantallas del proceso.
- El botón Actualizar y el autoguardado de borradores (A22) **ya están implementados** (TASK-008 y las bandejas); no se reimplementan, solo se confirman en la verificación.

## Out of scope

- Reimplementar el botón Actualizar o el autoguardado (ya resueltos).
- `ShellNavigationService` y el botón "Ir a…" (TASK-022, bloqueada por Q-032): el mensaje guía es solo informativo, no abre pantallas.
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] El drawer del expediente muestra, según el estado del requerimiento, el mensaje guía con la siguiente etapa y la opción de menú donde continuar (TEST-045).
- [ ] Los estados terminales o sin siguiente etapa no muestran mensaje o muestran uno de cierre.
- [ ] Se confirma, sin reimplementar, que Actualizar sigue presente en las bandejas y que los borradores se conservan al cambiar de opción (TEST-045).

## Validation

Vitest + navegador.

Pruebas asociadas: TEST-045 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] Q-032

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

Decisiones del usuario: reducir el Scope a los mensajes guía e integrarlos en el drawer del expediente.

| Glob | Justificación |
|---|---|
| `shared/guia-etapa/**` | Componente de presentación del mensaje guía (nuevo). |
| `domain/guia-etapa.*` | Función pura estado → mensaje y opción de menú siguiente, con su spec (nuevo). |
| `shared/expediente/expediente-drawer.component.ts`, `.html` (existentes) | Incluir el componente guía. Se declaran **solo esos dos archivos**, no el directorio; el `.css` y el spec no se tocan salvo que la verificación lo exija. |

**No se incluyen:** `shared/**` ni `requerimiento-context.service.ts` (propuesta original), los templates de las pantallas, `core/shell/**` (Q-032) ni el botón Actualizar y el autoguardado (ya implementados).

**Solapamientos:** `expediente-drawer.component.*` con WI-001 (directorio `shared/expediente/**`, solo visual), resuelto por secuencia: WI-001 precede a WI-010 en la cadena. Si el drawer requiere ajuste de `.css` o de su spec, se declarará durante la implementación.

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

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add stage guidance messages to expediente drawer. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
