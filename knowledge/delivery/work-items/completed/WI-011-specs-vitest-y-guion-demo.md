---
type: chore
id: WI-011
title: Specs Vitest completos y guion de demo multi-rol (TASK-020)
knowledge_level: K1
status: completed
phase: now
initiative: RM-011
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/domain/requerimiento-state-machine.spec.ts
  - src/app/modules/sum-mod/services/requerimiento.service.spec.ts
  - src/app/modules/sum-mod/services/expediente.service.spec.ts
  - src/app/modules/sum-mod/services/trazabilidad.service.spec.ts
  - src/app/modules/sum-mod/services/aprobacion-flujo.service.spec.ts
  - src/app/modules/sum-mod/services/despacho-tipocompra.service.spec.ts
  - src/app/modules/sum-mod/services/usuario.service.spec.ts
  - src/app/modules/sum-mod/services/aprobacion.service.spec.ts
  - src/app/modules/sum-mod/services/catalogo.service.spec.ts
  - src/app/modules/sum-mod/services/inventario.service.spec.ts
  - src/app/modules/sum-mod/services/demo.service.spec.ts
  - src/app/modules/sum-mod/services/requerimiento-context.service.spec.ts
  - >-
    src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.spec.ts
  - src/app/core/storage/*.spec.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-020
source_initiative: RM-011
source_roadmap_initiative: RM-011
source_work_item_candidate: WI-CANDIDATE-020
source_title: Specs Vitest completos y guion de demo multi-rol (TASK-020)
source_context: >-
  Migrado desde el backlog SDD TASK-020
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-020 bajo RM-011.
dependencies:
  - WI-008
summary: El criterio de salida es 100 % de TEST P0 y un guion de demo reproducible
completed_at: '2026-12-11'
telemetry_work_item_id: 7ea20f9a-3901-469a-ae52-7289366f3323
---

# Specs Vitest completos y guion de demo multi-rol (TASK-020)

> Type: chore · Level: K1 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-011
- Work Item Candidate: WI-CANDIDATE-020
- Tarea original (trazabilidad): **TASK-020** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

El criterio de salida es 100 % de TEST P0 y un guion de demo reproducible.

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: — (`knowledge/sources/05-features/`).
- Reglas: — (`knowledge/product/rules-and-states.md`).
- Contratos: — (`knowledge/tech/contracts.md`).
- Dependencias: WI-008.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Depende de la finalización de las pantallas.

## Scope

- Completar specs de servicios, máquina de estados y expediente (fake-indexeddb).
- Guion de demo multi-rol con selector de rol y "Restablecer demo".

## Out of scope

- E2E con Playwright (no incluido en la base; pendiente de decisión).
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] Todos los TEST P0 pasan; trazabilidad TEST↔RULE completa; el guion permite recorrer el flujo extremo a extremo.

## Validation

`ng test` y recorrido del guion.

Pruebas asociadas: TEST-001..045 (P0) (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- None

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista solo **archivos de prueba**; este WI no modifica código de producción. Se enumeran en lugar de `sum-mod/**/*.spec.ts` para no pisar los specs que crean WI-002..WI-009 para sus propios servicios y pantallas.

| Grupo | Archivos | Estado |
|---|---|---|
| Completar (existen) | `domain/requerimiento-state-machine.spec.ts`; servicios `requerimiento`, `expediente`, `trazabilidad`, `aprobacion-flujo`, `despacho-tipocompra`; `shared/expediente/expediente-drawer.component.spec.ts` | Ampliar casos faltantes de TEST P0 |
| Nuevos (servicios sin spec) | `usuario`, `aprobacion`, `catalogo`, `inventario`, `demo`, `requerimiento-context` | Crear |
| Nuevos (almacenamiento) | `core/storage/*.spec.ts` (`documento-storage`, `safe-storage`) con `fake-indexeddb` | Crear; el paquete y su uso por spec (`import 'fake-indexeddb/auto'`) ya existen |

**Reducción frente a la propuesta original** (`sum-mod/**/*.spec.ts`): el glob abarcaba todos los specs, incluidos los de WI-002..WI-009.

**Fuera de `code:`:** el guion de demo es documentación, no código; se propone `knowledge/delivery/demo-script.md` (ubicación a confirmar). Los specs de las pantallas nuevas pertenecen al WI que las crea; WI-011 solo cuenta su cobertura contra TEST P0.

**Solapamientos:** ninguno si se respeta la secuencia (WI-011 es el último de la cadena). Si WI-004 o WI-008 modifican alguno de los specs existentes listados (p. ej. `aprobaciones.spec.ts` no figura aquí), se registrará al refinar.

## Evidencia esperada

- Reporte `ng test`
- Guion de demo

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: complete specs, add end-to-end flow and demo script. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
