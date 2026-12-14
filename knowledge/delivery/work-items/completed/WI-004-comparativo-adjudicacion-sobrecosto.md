---
type: feature
id: WI-004
title: 'Comparativo/Tabulación, adjudicación y sobrecosto (TASK-014 parte 3)'
knowledge_level: K2
status: completed
phase: now
initiative: RM-006
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/cotizaciones/comparativo/**
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.*
  - src/app/modules/sum-mod/services/comparativo.service.*
  - src/app/modules/sum-mod/models/comparativo.model.ts
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones.component.html
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones-base.ts
  - src/app/modules/req-mod/req-mod.registry.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-014C
source_initiative: RM-006
source_roadmap_initiative: RM-006
source_work_item_candidate: WI-CANDIDATE-014C
source_title: 'Comparativo/Tabulación, adjudicación y sobrecosto (TASK-014 parte 3)'
source_context: >-
  Migrado desde el backlog SDD TASK-014 (parte 3 de 3)
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-014C bajo RM-006.
dependencies:
  - WI-003
  - TASK-011
summary: >-
  El comparativo se hace hoy fuera del ERP (GAP-05) y no hay control formal de
  sobrecosto (GAP-06)
completed_at: '2026-12-11'
telemetry_work_item_id: 8c7a2e83-666b-407d-a2f5-9cc73c257df1
---

# Comparativo/Tabulación, adjudicación y sobrecosto (TASK-014 parte 3)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-006
- Work Item Candidate: WI-CANDIDATE-014C
- Tarea original (trazabilidad): **TASK-014 (parte 3 de 3)** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

El comparativo se hace hoy fuera del ERP (GAP-05) y no hay control formal de sobrecosto (GAP-06).

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-011, FEATURE-012, FEATURE-013 (`knowledge/sources/05-features/`).
- Reglas: RULE-010, RULE-011, RULE-012 (`knowledge/product/rules-and-states.md`).
- Contratos: API-014, API-015 (`knowledge/tech/contracts.md`).
- Dependencias: WI-003, TASK-011.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-016 abierta (definición de "menor valor"): mantener la base como configuración.

## Scope

- Comparativo/Tabulación con sugerencia de menor valor (RULE-010; base configurable: valor unitario × cantidad con IVA, PROPUESTO).
- Selección ≠ menor exige justificación (RULE-011) y pasa a PENDIENTE_APROB_SOBRECOSTO; adjudicación (API-014/015).
- Integrar con `AprobacionFlujoService` (RULE-012, ya implementado en TASK-011): reemplazar el detalle provisional por el comparativo real.
- Registrar también en `mnu_req_proc_tab`; documentos comparativo/justificación al expediente.

## Out of scope

- Redefinir el flujo de aprobación de sobrecosto (ya implementado).
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] Con ≥ 1 oferta válida se sugiere la de menor valor por defecto (TEST-016).
- [ ] Seleccionar una oferta distinta de la sugerida exige justificación no vacía (`JUSTIFICACION_REQUERIDA`, TEST-017/018).
- [ ] Sobrecosto justificado pasa a PENDIENTE_APROB_SOBRECOSTO; la aprobación de Gerencia lleva a ADJUDICADO y el rechazo vuelve a EN_COMPARATIVO.
- [ ] Selección = menor valor adjudica directamente.
- [ ] El comparativo queda en el expediente y el detalle de sobrecosto muestra el comparativo real.

## Validation

Vitest de cálculo y transiciones; navegador con Compras y Gerencia (TEST-043 de consistencia entre bandejas).

Pruebas asociadas: TEST-016, TEST-017, TEST-018, TEST-019 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [resuelta D-018, 2026-12-14] Q-016 definición de "menor valor": total con IVA

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Rutas nuevas salvo las marcadas como existentes.

| Glob | Justificación |
|---|---|
| `pages/cotizaciones/comparativo/**` | Pestaña Comparativo/Tabulación, adjudicación y justificación. Incluye el componente delgado que abre la pestaña Comparativo para `mnu_req_proc_tab`. |
| `pages/cotizaciones/cotizaciones.component.*` | Solo para añadir la pestaña Comparativo (creado por WI-002). **Solapamiento declarado.** |
| `services/comparativo.service.*`, `models/comparativo.model.ts` | Cálculo de menor valor (base configurable, Q-016), selección, justificación y adjudicación (RULE-010/011). |
| `shared/aprobaciones/aprobaciones.component.html`, `shared/aprobaciones/aprobaciones-base.ts` (existentes) | Reemplazar el detalle provisional del sobrecosto ("estará disponible con el módulo de Cotizaciones") por el comparativo real. Se declaran **solo esos dos archivos**, no el directorio. |
| `req-mod/req-mod.registry.ts` (existente) | Registrar `mnu_req_proc_tab`, respaldado en `04-ui/ui-process-mapping.md:28`, `00-discovery/legacy-screen-inventory.md` UI-L19 y TASK-014. |

**Reducciones frente a la propuesta original** (`pages/cotizaciones/**`, `comparativo.service.ts`, `aprobacion-flujo.service.ts`):
- `pages/cotizaciones/**` → subcarpeta `comparativo/**` más el contenedor.
- **Se retiró `services/aprobacion-flujo.service.ts`**: `decidirSobrecosto()` ya aprueba (→ ADJUDICADO) y rechaza (→ EN_COMPARATIVO) según RULE-012 y el Out of scope prohíbe redefinir ese flujo. Solo cambia la presentación del detalle.

**No se incluyen:** la máquina de estados (TR-14..17 existen), `requerimiento.service.ts`, `sum-mod.registry.ts` (la pestaña vive en la pantalla que registra WI-002) y `core/shell/**`. Si el cambio del detalle rompe `pages/aprobaciones/aprobaciones.spec.ts` (comprueba el texto de justificación), habrá que declarar ese spec durante la implementación.

**Solapamientos:**
1. `cotizaciones.component.*`: WI-002/003/004, resuelto por secuencia (WI-002 → WI-003 → WI-004).
2. `shared/aprobaciones/**`: WI-001 (visual, directorio completo) y WI-004 (2 archivos). Resuelto por secuencia: WI-001 precede a WI-004 en la cadena de dependencias.
3. `req-mod.registry.ts`: probable solapamiento futuro con los WI que registren `mnu_req_info_*` (WI-009, informes). Se resolverá al refinar WI-009.

## Evidencia esperada

- Specs Vitest
- Captura de tabulación y sobrecosto

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add comparative, award and overcost selection. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
