---
type: feature
id: WI-006
title: Orden de compra y bloqueo por duplicidad (TASK-016 parte 1)
knowledge_level: K2
status: completed
phase: now
initiative: RM-008
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.*
  - src/app/modules/sum-mod/pages/orden-compra/orden-duplicada-modal/**
  - src/app/modules/sum-mod/services/orden-compra.service.*
  - src/app/modules/sum-mod/models/orden-compra.model.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-016A
source_initiative: RM-008
source_roadmap_initiative: RM-008
source_work_item_candidate: WI-CANDIDATE-016A
source_title: Orden de compra y bloqueo por duplicidad (TASK-016 parte 1)
source_context: >-
  Migrado desde el backlog SDD TASK-016 (parte 1 de 2)
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-016A bajo RM-008.
dependencies:
  - WI-005
summary: No existe control de OC duplicadas (GAP-11) y la OC se arma manualmente
completed_at: '2026-12-11'
telemetry_work_item_id: 6e9256c9-717c-4dc4-8a76-5824d34b95a7
---

# Orden de compra y bloqueo por duplicidad (TASK-016 parte 1)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-008
- Work Item Candidate: WI-CANDIDATE-016A
- Tarea original (trazabilidad): **TASK-016 (parte 1 de 2)** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

No existe control de OC duplicadas (GAP-11) y la OC se arma manualmente.

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-018, FEATURE-019, FEATURE-020 (`knowledge/sources/05-features/`).
- Reglas: RULE-016, RULE-017, RULE-019, RULE-020 (`knowledge/product/rules-and-states.md`).
- Contratos: API-018, API-019 (`knowledge/tech/contracts.md`).
- Dependencias: WI-005.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-007 (estados "abiertos" de OC) bloquea la regla de duplicidad definitiva; usar valores PROPUESTO configurables.

## Scope

- `OrdenCompraComponent` y `OrdenCompraService`: OC asistida que hereda REQ-ID, insumo, cantidad, proveedor y valor (RULE-017).
- Bloqueo si el insumo no tiene código activo o no está asociado al proveedor (RULE-016).
- Modal de duplicidad con OC previa, proveedor y saldo pendiente (RULE-019, `OC_DUPLICADA`).
- Sede/dirección de entrega y modalidad de pago obligatorias (RULE-020).

## Out of scope

- PDF y envío (WI-007).
- Legalización contable.
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] No se genera OC si el código no está activo en la sede de entrega o no está asociado al proveedor (TEST-024).
- [ ] La OC hereda los datos del requerimiento (TEST-025).
- [ ] Con una OC abierta para el mismo insumo se bloquea con modal que muestra OC previa, proveedor y cantidades pendientes (TEST-026).
- [ ] Sin sede de entrega o modalidad de pago no se puede emitir (TEST-027).

## Validation

Vitest con semilla de OC abierta; navegador con rol Compras.

Pruebas asociadas: TEST-024, TEST-025, TEST-026, TEST-027 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [resuelta D-017, 2026-12-14] Q-007: la duplicidad se resolvió en WI-040 (OC emitida con saldo del mismo producto)
- [open] Q-022

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Todas las rutas son nuevas salvo `sum-mod.registry.ts`.

| Glob | Justificación |
|---|---|
| `pages/orden-compra/orden-compra.component.*` | Pantalla de OC asistida (`mnu_sum_proc_comp_orde`, existe en `menu-data.ts`). Es el contenedor que WI-007 ampliará. |
| `pages/orden-compra/orden-duplicada-modal/**` | Modal de duplicidad (RULE-019, `OC_DUPLICADA`), según `04-ui/ui-process-mapping.md`. |
| `services/orden-compra.service.*`, `models/orden-compra.model.ts` | Generación, bloqueos (RULE-016), parámetros (RULE-020) y detección de duplicidad. |
| `sum-mod.registry.ts` | Registrar `mnu_sum_proc_comp_orde`. |

**Cambio frente a la propuesta original** (`pages/orden-compra/**`, `orden-compra.service.ts`): `pages/orden-compra/**` se sustituyó por el contenedor y el modal, porque WI-007 proponía el mismo glob.

**No se incluyen:** la máquina de estados (TR-21 `emitirOC` existe), `requerimiento.service.ts`, `data/seed.mock.ts` (los `ANTECEDENTES` de compra se leen) ni `catalogacion.service.*` (de WI-005, se consume para RULE-016).

**Solapamientos:** `orden-compra.component.*` (WI-006 lo crea; WI-007 añadirá acciones de PDF/envío), resuelto por secuencia WI-006 → WI-007. `sum-mod.registry.ts`, resuelto por secuencia (WI-002 → WI-005 → WI-006).

## Evidencia esperada

- Specs Vitest
- Captura del modal de duplicidad

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add assisted purchase order with duplicate check. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
