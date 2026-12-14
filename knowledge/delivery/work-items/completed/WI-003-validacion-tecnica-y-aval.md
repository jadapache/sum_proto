---
type: feature
id: WI-003
title: Validación técnica de insumo nuevo y aval (TASK-014 parte 2)
knowledge_level: K2
status: completed
phase: now
initiative: RM-006
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/cotizaciones/validacion-tecnica/**
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.*
  - src/app/modules/sum-mod/services/validacion-tecnica.service.*
  - src/app/modules/sum-mod/models/validacion-tecnica.model.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-014B
source_initiative: RM-006
source_roadmap_initiative: RM-006
source_work_item_candidate: WI-CANDIDATE-014B
source_title: Validación técnica de insumo nuevo y aval (TASK-014 parte 2)
source_context: >-
  Migrado desde el backlog SDD TASK-014 (parte 2 de 3)
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-014B bajo RM-006.
dependencies:
  - WI-002
summary: >-
  Para insumos nuevos se debe validar la documentación sanitaria y obtener el
  aval técnico del servicio antes del comparativo (GAP-07)
completed_at: '2026-12-11'
---

# Validación técnica de insumo nuevo y aval (TASK-014 parte 2)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-006
- Work Item Candidate: WI-CANDIDATE-014B
- Tarea original (trazabilidad): **TASK-014 (parte 2 de 3)** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

Para insumos nuevos se debe validar la documentación sanitaria y obtener el aval técnico del servicio antes del comparativo (GAP-07).

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-008, FEATURE-009, FEATURE-010 (`knowledge/sources/05-features/`).
- Reglas: RULE-007, RULE-008, RULE-009, RULE-031 (`knowledge/product/rules-and-states.md`).
- Contratos: API-012, API-013 (`knowledge/tech/contracts.md`).
- Dependencias: WI-002.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-017 (UDI en IIA/I) y Q-018 (quién otorga el aval) sin resolver; datos sanitarios son simulados.

## Scope

- Pestaña Validación técnica: ficha técnica, registro INVIMA (número + vigencia), UDI condicional por riesgo (RULE-007..009).
- Verificación INVIMA manual registrada; aval técnico del servicio solicitante (ACT-01).
- Estado EN_VALIDACION_TECNICA → EN_COMPARATIVO; documentos sanitarios y aval al expediente (PDF ≤ 10 MB, RULE-031).

## Out of scope

- Consulta automática al portal INVIMA (captcha).
- Validación GUDID de UDI.
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] Una oferta o requerimiento sin código activo se marca como insumo nuevo y activa la ruta documental (TEST-011/012).
- [ ] INVIMA con vigencia vencida se rechaza con `INVIMA_VENCIDO` (TEST-013).
- [ ] UDI es obligatorio si el riesgo es IIB o III (TEST-014); comportamiento IIA/I pendiente de Q-017.
- [ ] No se otorga aval con documentación incompleta (`DOCUMENTACION_INCOMPLETA`); con aval el requerimiento pasa a EN_COMPARATIVO (TEST-015).

## Validation

Vitest de servicios y reglas; navegador con roles Analista de Códigos y Servicio solicitante.

Pruebas asociadas: TEST-011, TEST-012, TEST-013, TEST-014, TEST-015 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] Q-017
- [open] Q-018
- [open] Q-011

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Todas las rutas son nuevas salvo el contenedor `cotizaciones.component.*` (creado por WI-002).

| Glob | Justificación |
|---|---|
| `pages/cotizaciones/validacion-tecnica/**` | Pestaña propia (ficha técnica, INVIMA, UDI, aval). Sustituye al `pages/cotizaciones/**` propuesto, que solapaba con WI-002 y WI-004. |
| `pages/cotizaciones/cotizaciones.component.*` | Solo para añadir la pestaña Validación técnica al contenedor. **Solapamiento declarado** (ver abajo). |
| `services/validacion-tecnica.service.*` | Reglas RULE-007..009, aval y documentos sanitarios (incluye su spec). |
| `models/validacion-tecnica.model.ts` | Tipos de ficha técnica, INVIMA y riesgo sanitario. |

**No se incluyen, con razón verificada en el código:**
- `domain/requerimiento-state-machine.ts`: TR-13 (`otorgarAval`, exige `documentosSanitariosCompletos`) ya existe.
- `services/requerimiento.service.ts`: `aplicar()` es público.
- `services/expediente.service.ts`: `registrarDocumentoSistema()` ya existe; se consume.
- `sum-mod.registry.ts`: la pestaña vive en la pantalla `mnu_sum_proc_comp_coti` que registra WI-002.
- `data/**`: los datos sanitarios simulados viven en los specs/servicio, sin tocar `seed.mock.ts`.

**Solapamientos:**
1. `cotizaciones.component.*` lo editan WI-002, WI-003 y WI-004. Queda **resuelto por secuencia**: la cadena de dependencias WI-002 → WI-003 → WI-004 impide ediciones concurrentes, y cada WI solo añade su pestaña.
2. `sum-mod.registry.ts`: WI-003 ya no lo necesita (solapamiento eliminado).

**Dependencia:** consume `models/cotizacion.model.ts` (WI-002) para saber las ofertas y `esInsumoNuevo`; no lo modifica.

## Evidencia esperada

- Specs Vitest
- Captura del flujo de aval

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add technical validation and approval tab. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
