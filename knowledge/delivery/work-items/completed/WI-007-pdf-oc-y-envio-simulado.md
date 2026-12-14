---
type: feature
id: WI-007
title: PDF de OC y envío simulado con reintentos (TASK-016 parte 2)
knowledge_level: K2
status: completed
phase: now
initiative: RM-008
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/orden-compra/envio/**
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.*
  - src/app/modules/sum-mod/services/envio-oc.service.*
  - src/app/modules/sum-mod/domain/pdf-oc.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-016B
source_initiative: RM-008
source_roadmap_initiative: RM-008
source_work_item_candidate: WI-CANDIDATE-016B
source_title: PDF de OC y envío simulado con reintentos (TASK-016 parte 2)
source_context: >-
  Migrado desde el backlog SDD TASK-016 (parte 2 de 2)
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-016B bajo RM-008.
dependencies:
  - WI-006
  - WI-002
summary: 'El envío de OC es manual (GAP-12, INFERIDO)'
completed_at: '2026-12-11'
telemetry_work_item_id: 136c9d43-7a89-4fd1-af85-70eb27770923
---

# PDF de OC y envío simulado con reintentos (TASK-016 parte 2)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-008
- Work Item Candidate: WI-CANDIDATE-016B
- Tarea original (trazabilidad): **TASK-016 (parte 2 de 2)** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

El envío de OC es manual (GAP-12, INFERIDO).

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-021, FEATURE-022 (`knowledge/sources/05-features/`).
- Reglas: RULE-021, RULE-031 (`knowledge/product/rules-and-states.md`).
- Contratos: API-020, API-021 (`knowledge/tech/contracts.md`).
- Dependencias: WI-006.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-019 (política de reintento) pendiente; el PDF es de prototipo, sin valor legal.

## Scope

- PDF de la OC en formato cliente con firma y horarios de recepción (extiende `generarPdfSimple`).
- Envío asíncrono simulado con outbox y fallo inyectable; 3 reintentos PROPUESTO (RULE-021); ERROR_ENVIO con reenvío manual.
- Estados OC_EMITIDA → OC_ENVIADA | ERROR_ENVIO; documentos y envíos al expediente.

## Out of scope

- SMTP real.
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] La OC emitida genera un PDF válido (RULE-031) visible en el expediente.
- [ ] Con envío exitoso el requerimiento pasa a OC_ENVIADA (TEST-028).
- [ ] Con fallo persistente se agotan los reintentos y queda ERROR_ENVIO con acción Reenviar (TEST-029).

## Validation

Vitest con outbox de fallo inyectable; navegador con Compras.

Pruebas asociadas: TEST-028, TEST-029 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] Q-019

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Todas las rutas son nuevas salvo el contenedor `orden-compra.component.*` (creado por WI-006).

| Glob | Justificación |
|---|---|
| `pages/orden-compra/envio/**` | Acciones de PDF, envío, reintentos y reenvío manual (ERROR_ENVIO). |
| `pages/orden-compra/orden-compra.component.*` | Solo para integrar el bloque de envío. **Solapamiento declarado**, resuelto por secuencia WI-006 → WI-007. |
| `services/envio-oc.service.*` | Orquestación del envío asíncrono simulado: fallo inyectable y 3 reintentos (RULE-021) sobre el outbox. |
| `domain/pdf-oc.ts` | PDF de la OC en formato cliente. Archivo nuevo que usa `generarPdfSimple`. |

**Cambios frente a la propuesta original** (`pages/orden-compra/**`, `domain/pdf.ts`):
- `pages/orden-compra/**` → subcarpeta `envio/**` más el contenedor (el glob completo solapaba con WI-006).
- Se **retiró `domain/pdf.ts`**: lo usa `expediente.service.ts` para todos los documentos del sistema; el PDF de la OC va en un archivo nuevo.

**Dependencia de WI-002 (reiterada):** `services/correo-outbox.service.*` y `models/correo.model.ts` los crea WI-002; WI-007 los **consume o extiende, no los recrea**. Por defecto el fallo inyectable y los reintentos viven en `envio-oc.service`; si ampliar el outbox resulta imprescindible, WI-007 debe declararlo en su `code:` en ese momento.

**No se incluyen:** la máquina de estados (TR-22, TR-23 y TR-24 existen), `requerimiento.service.ts` y `expediente.service.ts` (`registrarDocumentoSistema()` se consume).

## Evidencia esperada

- Specs Vitest
- PDF de OC generado

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add purchase order pdf and simulated delivery with retries. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
