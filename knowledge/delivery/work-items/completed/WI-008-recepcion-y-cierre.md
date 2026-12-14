---
type: feature
id: WI-008
title: Recepción y cierre (TASK-017)
knowledge_level: K2
status: completed
phase: now
initiative: RM-009
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/despacho-recepcion/recepcion/**
  - >-
    src/app/modules/sum-mod/pages/despacho-recepcion/despacho-recepcion.component.ts
  - >-
    src/app/modules/sum-mod/pages/despacho-recepcion/despacho-recepcion.component.html
  - src/app/modules/sum-mod/services/recepcion.service.*
  - src/app/modules/sum-mod/models/recepcion.model.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-017
source_initiative: RM-009
source_roadmap_initiative: RM-009
source_work_item_candidate: WI-CANDIDATE-017
source_title: Recepción y cierre (TASK-017)
source_context: >-
  Migrado desde el backlog SDD TASK-017
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-017 bajo RM-009.
dependencies:
  - WI-007
summary: El ciclo debe cerrar por recepción de la OC con control de cantidades
completed_at: '2026-12-11'
telemetry_work_item_id: 963c8a35-15a1-4b86-b4ec-9f1d1bc466ba
---

# Recepción y cierre (TASK-017)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-009
- Work Item Candidate: WI-CANDIDATE-017
- Tarea original (trazabilidad): **TASK-017** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

El ciclo debe cerrar por recepción de la OC con control de cantidades.

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-023, FEATURE-024 (`knowledge/sources/05-features/`).
- Reglas: RULE-022 (`knowledge/product/rules-and-states.md`).
- Contratos: API-022 (`knowledge/tech/contracts.md`).
- Dependencias: WI-007.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-020 pendiente.

## Scope

- Pestaña Recepción en `DespachoRecepcionComponent` (cantidad, lote, vencimiento).
- Recepción total → CERRADO; parcial → RECEPCION_PARCIAL (Q-020 PROPUESTO); movimiento de inventario simulado.
- Documento de recepción al expediente.

## Out of scope

- Lotes/series completos.
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] Recepción total cierra el requerimiento (TEST-030).
- [ ] Recepción parcial deja RECEPCION_PARCIAL y permite recepciones posteriores hasta completar (TEST-031).
- [ ] Recibir más de lo pendiente devuelve `CANTIDAD_EXCEDE`.

## Validation

Vitest de `RecepcionService`; navegador con rol Bodega.

Pruebas asociadas: TEST-030, TEST-031 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] Q-020

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Rutas nuevas salvo los dos archivos existentes de `despacho-recepcion`.

| Glob | Justificación |
|---|---|
| `pages/despacho-recepcion/recepcion/**` | Pestaña Recepción (cantidad, lote, vencimiento) como subcomponente. |
| `pages/despacho-recepcion/despacho-recepcion.component.ts`, `.html` (existentes) | Solo para añadir la pestaña; el `.ts` ya anuncia que "la pestaña Recepción se agrega en" este WI. Se declaran **solo esos dos archivos**, no el directorio. |
| `services/recepcion.service.*`, `models/recepcion.model.ts` | Recepción total/parcial (Q-020 PROPUESTO), cantidades y documento de recepción. |

**Cambio frente a la propuesta original** (`pages/despacho-recepcion/**`, `recepcion.service.ts`): el directorio completo se redujo a una subcarpeta y dos archivos, para no abarcar el resto de la pantalla de Despacho.

**No se incluyen, con razón verificada en el código:** `inventario.service.ts` (`registrarMovimiento()` ya admite el motivo `RECEPCION`; se consume), `despacho.service.ts`, la máquina de estados (TR-25/26 existen), `requerimiento.service.ts` y `sum-mod.registry.ts` (la pantalla `mnu_sum_proc_inve_tran` ya está registrada).

**Solapamientos:** `despacho-recepcion.component.ts/.html` con WI-001 (que cubre el directorio completo, solo visual), resuelto por secuencia: WI-001 precede a WI-008 en la cadena de dependencias.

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

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add goods receipt tab with partial and full closing. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
