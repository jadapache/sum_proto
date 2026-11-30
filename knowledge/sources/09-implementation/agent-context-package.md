# A32 — Agent Context Package (leer primero)

## 1. Resumen
Prototipo de modernización del **Requerimiento de Insumos Médicos** (SAHISmart ERP, FCV): desde la necesidad del servicio hasta el cierre por recepción de la OC, con REQ-ID único transversal.

## 2. Objetivo
Implementar el flujo TO-BE (`01-process/process-to-be.md`) con reglas (`02-rules`) y estados (`02-rules/state-machine.md`) sobre la UI Angular existente.

## 3–4. Alcance y exclusiones
Solo insumos médicos (IdProductoTipo = 3). **Excluido:** medicamentos LBM/Vademécum y No LBM, requisiciones generales, cajas menores, anticipos, traslados interbodegas ajenos a la atención por stock. No ampliar por inferencia.

## 5. Stack confirmado
Proyecto: Angular 22.2 standalone + signals, SSR (`@angular/ssr`), Tailwind 4, `@tanstack/angular-hotkeys`, Vitest + jsdom. **Sin HttpClient ni backend. Decisión D-002: el prototipo es solo navegador** (servicios locales, localStorage + IndexedDB). Arquitectura objetivo del programa (fuera de este prototipo): Angular + Spring Boot, monorepo, OpenTofu on-premise, MSSQL compartido.

## 6–7. UI existente y estructura
Base oficial: **`sum_proto`** (D-009). Shell `core/shell/components/app-shell`: menú del ERP (ids `mnu_*`), búsqueda, slugs `/:moduleSlug/:formSlug` y **un solo formulario a la vez** vía `NgComponentOutlet`. **No hay ventanas MDI, comandos ni atajos** — no los reintroduzcas.
Qué hacer: crear `modules/sum-mod/` y `modules/req-mod/`, exportar `SUM_MOD_FORMS`/`REQ_MOD_FORMS` y agregarlos a `APP_FORMS` en `core/shell/form-registry.ts`. Patrones: `apl-mod/pages/numeracion` (bandeja + modal) y `apl-mod/pages/division-politica` + su servicio (semilla JSON + localStorage SSR-safe).
Reglas de la base: (1) estado en servicios root porque el componente se destruye al cambiar de opción; (2) variantes por subclase delgada porque el outlet no pasa inputs; (3) expediente como drawer lateral; (4) sin navegación programática entre pantallas (Q-032) — usar `RequerimientoContextService` + mensaje guía. Inventario completo: `04-ui/angular-ui-inventory.md`.

## 7b. Decisiones vigentes
`00-discovery/decisions-log.md` (D-001..D-009): pantallas dentro del shell; solo navegador; registro en Suministros; módulo Requisiciones replicado sobre el mismo requerimiento; Visto bueno = CDA, Aprobar = Gerencia; **expediente documental visible para todos los actores** (FEATURE-026); Requisiciones aplica solo a insumos (D-007); adjuntos solo PDF ≤ 10 MB (D-008).

## 8–10. Procesos, reglas, estados
`01-process/process-to-be.md` · `02-rules/business-rules.md` (RULE-001..024) · `02-rules/state-machine.md` + `workflow-transitions.md` (TR-01..26).

## 11–12. Dominio y datos
`03-domain/domain-model.md`, `data-dictionary.md`. Legado como referencia: `03-domain/legacy-data-mapping.md`, `00-discovery/legacy-database-analysis.md`.

## 13. Funcionalidades
`05-features/<dominio>/README.md` (FEATURE-001..030; gestión documental en `05-features/document-management`, Requisiciones en `05-features/requisitions`).

## 14–15. API e integraciones
`06-api/api-contracts.md` (API-001..023, rutas propuestas) · `06-api/integration-boundaries.md` (qué es mock).

## 16. Alcance del prototipo
`08-prototype/prototype-scope.md`.

## 17. Pruebas
`07-testing/test-scenarios.md` (TEST-001..034), `acceptance-criteria.md`.

## 18–19. Dependencias y restricciones
- **Nunca escribir en la BD legado ni usar DBHub para escritura.**
- No inventar reglas; si falta, registrar en `00-discovery/unknowns-and-questions.md`.
- No implementar integraciones marcadas como mock contra sistemas reales.
- Valores marcados PROPUESTO (p.ej. 3 reintentos, base de "menor valor", 1 ítem por requerimiento) son configurables y deben validarse.

## 20. Riesgos
RISK-001..008 (`06-api/integration-boundaries.md`, `00-discovery/legacy-database-analysis.md`).

## 21. Orden de implementación
`09-implementation/implementation-roadmap.md` y `implementation-tasks.md` (TASK-000..025).

## 22. Preguntas bloqueantes (P0)
Q-003 BD/UEN (solo para semillas) · Q-004 tipo de solicitud · Q-007 estados OC abiertos · Q-016 base de "menor valor". GATE 4 requiere que estén resueltas o aceptadas explícitamente.

## 23. Qué leer por tarea
| Tarea | Artefactos |
|---|---|
| TASK-001..006 | A16–A19, A21, A23, A24, A25, decisions-log |
| TASK-007, 009 | FEATURE-025/026, RULE-023, 025..028, A22 UI-L-13 |
| TASK-008, 010..013 | FEATURE-001..005, 027..029, RULE-001..004, 029, 030 |
| TASK-014 | FEATURE-006..014, RULE-005..012 |
| TASK-015 | FEATURE-015..017, A03 UI-L05, A20 |
| TASK-016..018 | FEATURE-018..024, 030, RULE-016..022 |
| TASK-019..021 | A21, A26–A28 |
