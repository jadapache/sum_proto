---
type: feature
id: WI-005
title: 'Actualiza productos: catalogación única y multisede (TASK-015)'
knowledge_level: K2
status: completed
phase: now
initiative: RM-007
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/actualiza-productos/**
  - src/app/modules/sum-mod/services/catalogacion.service.*
  - src/app/modules/sum-mod/models/catalogacion.model.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-015
source_initiative: RM-007
source_roadmap_initiative: RM-007
source_work_item_candidate: WI-CANDIDATE-015
source_title: 'Actualiza productos: catalogación única y multisede (TASK-015)'
source_context: >-
  Migrado desde el backlog SDD TASK-015
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-015 bajo RM-007.
dependencies:
  - WI-004
summary: La creación de códigos usa 5 aplicaciones y ~10 min por código (GAP-08/09/10)
completed_at: '2026-12-11'
telemetry_work_item_id: 39e8aa59-803c-439f-a0e1-08198ea5258c
---

# Actualiza productos: catalogación única y multisede (TASK-015)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-007
- Work Item Candidate: WI-CANDIDATE-015
- Tarea original (trazabilidad): **TASK-015** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

La creación de códigos usa 5 aplicaciones y ~10 min por código (GAP-08/09/10).

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-015, FEATURE-016, FEATURE-017 (`knowledge/sources/05-features/`).
- Reglas: RULE-013, RULE-014, RULE-015 (`knowledge/product/rules-and-states.md`).
- Contratos: API-016, API-017 (`knowledge/tech/contracts.md`).
- Dependencias: WI-004.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-011 (regla de codificación) y Q-008 (relación producto-proveedor) abiertas.

## Scope

- `ActualizaProductosComponent`: crear código con precondiciones (adjudicación, soportes, aval; RULE-013).
- Unicidad de código y código de barras con detalle del producto existente (RULE-014).
- Activación `ProductoSede` multisede y asociación producto-proveedor en una operación atómica (RULE-015).
- API-016/017; estado EN_CATALOGACION → EN_ORDEN_COMPRA.

## Out of scope

- Sincronización con BDs por UEN y precio de venta interna (Q-012).
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] No se crea código sin adjudicación, soportes sanitarios y aval (TEST-020).
- [ ] Código o código de barras duplicado se rechaza mostrando el producto existente (TEST-021).
- [ ] Crear el código activa el producto en todas las sedes y lo asocia al proveedor adjudicado de forma atómica (TEST-022/023).

## Validation

Vitest de servicios (atomicidad) y navegador con Analista de Códigos.

Pruebas asociadas: TEST-020, TEST-021, TEST-022, TEST-023 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] Q-011
- [open] Q-012
- [open] Q-008

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Todas las rutas son nuevas salvo `sum-mod.registry.ts`.

| Glob | Justificación |
|---|---|
| `pages/actualiza-productos/**` | `ActualizaProductosComponent` (`mnu_sum_conf_actp`, existe en `menu-data.ts`). |
| `services/catalogacion.service.*`, `models/catalogacion.model.ts` | Crear código, unicidad (RULE-014), activación `ProductoSede` y asociación producto-proveedor atómicas (RULE-015), con persistencia propia. |
| `sum-mod.registry.ts` | Registrar `mnu_sum_conf_actp`. |

**Cambio frente a la propuesta original** (`pages/actualiza-productos/**`, `services/catalogo.service.ts`): se **retiró `catalogo.service.ts`**. Es un servicio de solo lectura sobre constantes de `seed.mock.ts` y lo consumen `crear-solicitud`, `despacho-recepcion` y `tipo-compra`; las altas viven en un servicio nuevo para no ampliar el alcance de cambio sobre pantallas ya implementadas.

**No se incluyen, con razón verificada en el código:** la máquina de estados (TR-18..20 existen), `requerimiento.service.ts` (`aplicar()` es público), `data/seed.mock.ts` (`PRODUCTOS` se lee, no se modifica; `ProductoMock` no tiene código de barras, que vive en el modelo nuevo) y `data/proveedores.mock.ts` (de WI-002, se consume).

**Riesgo de diseño a decidir en el refinamiento funcional (no cambia el ownership):** los códigos creados viven en `catalogacion.service` y `CatalogoService` no los ve. Si otras pantallas deben mostrarlos, habrá que declarar `catalogo.service.ts` en `code:` o que WI-006 lea de `catalogacion.service`.

**Solapamientos:** `sum-mod.registry.ts` (WI-002, WI-005, WI-006), resuelto por secuencia WI-002 → WI-005 → WI-006.

## Evidencia esperada

- Specs Vitest
- Captura de catalogación

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add product code creation and multisite activation. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
