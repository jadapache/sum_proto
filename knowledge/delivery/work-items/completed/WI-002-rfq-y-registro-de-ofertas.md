---
type: feature
id: WI-002
title: RFQ y registro de ofertas (TASK-014 parte 1)
knowledge_level: K2
status: completed
phase: now
initiative: RM-006
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.*
  - src/app/modules/sum-mod/pages/cotizaciones/rfq/**
  - src/app/modules/sum-mod/pages/cotizaciones/ofertas/**
  - src/app/modules/sum-mod/services/cotizacion.service.*
  - src/app/modules/sum-mod/services/correo-outbox.service.*
  - src/app/modules/sum-mod/models/cotizacion.model.ts
  - src/app/modules/sum-mod/models/correo.model.ts
  - src/app/modules/sum-mod/data/proveedores.mock.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-014A
source_initiative: RM-006
source_roadmap_initiative: RM-006
source_work_item_candidate: WI-CANDIDATE-014A
source_title: RFQ y registro de ofertas (TASK-014 parte 1)
source_context: >-
  Migrado desde el backlog SDD TASK-014 (parte 1 de 3)
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-014A bajo RM-006.
dependencies:
  - TASK-013
  - TASK-007
  - WI-001
summary: >-
  Compras necesita enviar una RFQ electrónica a proveedores y registrar las
  ofertas dentro del requerimiento aprobado (GAP-04)
completed_at: '2026-12-11'
telemetry_work_item_id: 56c7967e-d406-4bd3-8bdb-05163d3eebc5
---

# RFQ y registro de ofertas (TASK-014 parte 1)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-006
- Work Item Candidate: WI-CANDIDATE-014A
- Tarea original (trazabilidad): **TASK-014 (parte 1 de 3)** en `knowledge/sources/09-implementation/implementation-tasks.md`

## Objetivo / Problem

Compras necesita enviar una RFQ electrónica a proveedores y registrar las ofertas dentro del requerimiento aprobado (GAP-04).

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-006, FEATURE-007 (`knowledge/sources/05-features/`).
- Reglas: RULE-005, RULE-006, RULE-023, RULE-027, RULE-030 (`knowledge/product/rules-and-states.md`).
- Contratos: API-009, API-010, API-011 (`knowledge/tech/contracts.md`).
- Dependencias: TASK-013, TASK-007, WI-001.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Q-015 (mínimo de cotizaciones) y Q-016 abiertas; riesgo alto del TASK-014 original (7 pts, dividido en 3 partes).

## Scope

- `CotizacionesComponent` — pestañas RFQ y Ofertas; `CotizacionService` con semillas de proveedores.
- Enviar RFQ solo con estado APROBADO y tipo de compra asignado (RULE-005, RULE-030); ≥ 1 proveedor (RULE-006; mínimo exacto Q-015).
- Registrar cotización (valor unitario, IVA, descuentos, forma de pago, tiempo de entrega, garantía, validez) y cerrar ofertas (API-009..011).
- Outbox de correo mock para la RFQ; documentos RFQ y cotización al expediente (RULE-027).
- Registrar en el menú Suministros (`mnu_sum_proc_comp_coti`).

## Out of scope

- Validación técnica y aval (WI-003).
- Comparativo/adjudicación (WI-004).
- Portal de proveedores / respuesta electrónica del proveedor.
- Variantes de Requisiciones (`mnu_req_*`): la única con respaldo en el levantamiento es `mnu_req_proc_tab` (Tabulaciones → pestaña Comparativo), que corresponde a WI-004.
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).
- Ventanas MDI, atajos de teclado o comandos (D-009).
- Modificar el shell (`core/shell`) — salvo aprobación de Q-032.
- Multi-ítem por requerimiento (1 ítem, PROPUESTO).

## Acceptance Criteria

- [ ] La RFQ se bloquea si el requerimiento no está APROBADO (TEST-009).
- [ ] Enviar RFQ sin tipo de compra devuelve `TIPO_COMPRA_REQUERIDO`.
- [ ] Se exige al menos 1 proveedor (TEST-010).
- [ ] Registrar cotización de un proveedor no invitado devuelve `PROVEEDOR_NO_INVITADO`.
- [ ] Cerrar ofertas sin ofertas devuelve `SIN_OFERTAS`; con ofertas decide `esNuevo` y avanza a EN_VALIDACION_TECNICA o EN_COMPARATIVO.
- [ ] RFQ y cotizaciones aparecen en el expediente con versión, autor y fecha; cada transición queda en la bitácora.

## Validation

Vitest sobre `CotizacionService` y la máquina de estados (TR de cotización) + componente; recorrido en navegador con rol Compras.

Pruebas asociadas: TEST-009, TEST-010 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- [open] Q-015 mínimo de cotizaciones y vigencia
- [resuelta D-018, 2026-12-14] Q-016 base de "menor valor": total con IVA (afecta WI-004)

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

`code:` lista lo que este WI puede crear o modificar. Todas las rutas son **nuevas** salvo `sum-mod.registry.ts`; la estructura de subcarpetas es una decisión de diseño de este refinamiento.

| Glob | Justificación |
|---|---|
| `pages/cotizaciones/cotizaciones.component.*` | Contenedor con pestañas (RFQ, Ofertas); es el único archivo compartido de la pantalla. |
| `pages/cotizaciones/rfq/**`, `pages/cotizaciones/ofertas/**` | Pestañas propias de este WI. WI-003 y WI-004 tendrán sus propias subcarpetas. |
| `services/cotizacion.service.*` | Incluye el spec; RFQ, ofertas y cierre (API-009..011). |
| `services/correo-outbox.service.*`, `models/correo.model.ts` | Outbox mock de la RFQ; WI-007 lo reutilizará. |
| `models/cotizacion.model.ts` | Tipos de RFQ, oferta y proveedor. |
| `data/proveedores.mock.ts` | Semillas de proveedores en archivo nuevo para **no** tocar `data/seed.mock.ts`, que importan otros 4 archivos. |
| `sum-mod.registry.ts` | Registrar `mnu_sum_proc_comp_coti` (existe en `menu-data.ts`). |

**Reducciones frente a la propuesta original** (`pages/cotizaciones/**`, `cotizacion.service.ts`, `cotizacion*.ts`):
- `pages/cotizaciones/**` se reemplazó por el contenedor más dos subcarpetas, para que WI-003/WI-004 no queden solapados con este.
- `models/cotizacion*.ts` se acotó a un único archivo.

**No se incluyen, con razón verificada en el código:**
- `domain/requerimiento-state-machine.ts`: TR-10, TR-11 y TR-12 (enviar RFQ, cerrar ofertas) ya existen de TASK-004.
- `services/requerimiento.service.ts`: `aplicar()` ya es público (lo usan `despacho` y `aprobacion-flujo`).
- `data/seed.mock.ts`, `shared/expediente/**`: el drawer ya contempla las entidades `RFQ` y `COTIZACION`.
- `core/shell/**` y `req-mod.registry.ts`: el shell depende de Q-032; las variantes de Requisiciones se eliminaron de este WI (decisión de revisión).

**Solapamientos que permanecen:**
1. `pages/cotizaciones/cotizaciones.component.*` lo tocarán WI-003 y WI-004 para añadir sus pestañas. Se asigna a WI-002; los otros deben declararlo explícitamente, o bien se resuelve haciendo que las pestañas se registren en un arreglo.
2. `sum-mod.registry.ts` es un archivo caliente que editarán casi todos los WI de pantalla (una línea por pantalla).
3. **Dependencia de WI-007:** `services/correo-outbox.service.*` y `models/correo.model.ts` los crea WI-002; WI-007 (declarado como dependiente) debe consumirlos o extenderlos, no recrearlos.

**Decisión de alcance (aprobada):** se eliminó del Scope la referencia a "variantes de Requisiciones". La evidencia del levantamiento solo respalda `mnu_req_proc_tab` (Tabulaciones → Comparativo), que pertenece a WI-004 (`04-ui/ui-process-mapping.md:28`, `00-discovery/legacy-screen-inventory.md` UI-L19, `09-implementation/implementation-tasks.md` TASK-014).

## Evidencia esperada

- Specs Vitest
- Captura de RFQ y ofertas en navegador

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add rfq and offers registration; improve cotizaciones layout and tab styling. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
