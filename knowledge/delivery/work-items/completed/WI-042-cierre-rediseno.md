---
type: feature
id: WI-042
title: 'Cierre: datos demo, guion, verificación visual y documentación'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/data/casos-demo.mock.ts
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/data/proveedores.mock.ts
  - src/app/modules/sum-mod/services/demo.service.ts
  - src/app/app.config.ts
  - src/app/modules/sum-mod/shared/expediente/validacion-planeacion.component.ts
  - src/app/modules/sum-mod/pages/aprobaciones/aprobaciones.variantes.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (WI-042; secciones 6 y 9; Anexos
  A y C)
source_context: >-
  Último WI de RM-014: casos de demo de los tableros, limpieza de referencias,
  documentación, guion y verificación visual.
dependencies:
  - WI-030
  - WI-031
  - WI-032
  - WI-033
  - WI-034
  - WI-035
  - WI-036
  - WI-037
  - WI-038
  - WI-039
  - WI-040
  - WI-041
summary: >-
  Siembra los casos de los tableros al abrir la app y con «Restablecer datos de
  demo», retira las últimas referencias a Requisiciones y actualiza README,
  reglas, negocio, roadmap, D-015, trazabilidad y guion
completed_at: '2026-12-11'
telemetry_work_item_id: 45bb44c8-4c64-43d7-bbf9-56f597989d07
---

# Cierre: datos demo, guion, verificación visual y documentación

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Casos de demo** (`data/casos-demo.mock.ts`): requerimientos 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12 y 22 del tablero Main; 16–19 de Asignación/Cotizaciones; 23–35 para la carga «en gestión» (Ana María Ríos 6, Carlos Mendoza 9, Laura Vélez 4). Con firmas (`sum.aprobaciones.v1`), bitácora (`sum.trazabilidad.v1`), asignaciones, RFQ y ofertas (16: 2 de 4, 17: 4 de 4, 19: 1 de 3, 9 sin enviar), adjudicación del 2 y validación de Planeación del 3 («No cubre» en el catéter).
- **Catálogo y semillas** (`seed.mock.ts`): servicios Laboratorio clínico, Admisiones y Hospitalización; Sutura `INS-002108`; homólogos del catéter (`INS-004530`, `INS-004611`, `INS-004655`) en `HOMOLOGOS`; Foley y periférico de la búsqueda `Cat*7`; existencias del catéter CSH 0 / HIC 0 / ICV 2 y consignación 3 + 1; antecedentes OC 112, 64 y 19; usuarios Ana María Ríos, Carlos Mendoza y Laura Vélez (Auxiliar de Compras). Proveedores 6–10 y NIT de Andinos y MedEquip según el tablero. La OC 12 queda a nombre de Ana María Ríos.
- **Carga:** `DemoService.cargarSiFalta()` corre al iniciar en el navegador (`provideAppInitializer`); si falta la marca `sum.demo.casos.v1` limpia y siembra. «Restablecer datos de demo» llama a `restablecerConCasos()`. `restablecer()` sigue dejando el prototipo vacío (lo usan las pruebas). Las claves de datos no cambian de forma; la numeración sigue en 36.
- **Referencias retiradas:** variante «Requisiciones › Aprobación» (y TEST-043), migas «Requisiciones / …» de Crear solicitud e Informes, ruta de la guía de etapa, título «Crear solicitud» → «Nuevo requerimiento» (registro y Ctrl+S), comentarios sobre tipo de compra y Profesional Junior.
- **Documentación:** README, `rules-and-states.md`, `business.md`, roadmap (RM-014 con estado), D-015, `test-traceability.md`, `demo-script.md` y `verification-results-wi-042.md`.

## Supuestos (por confirmar)
- Los tableros muestran instantes distintos: 16, 17 y 19 se siembran asignados y en cotización (Cotizaciones manda); Asignación queda con 8, 18 y 22.
- El 16 tiene un solo insumo (catéter × 10) para que se pueda cotizar y generar su OC.
- Datos inventados: insumo nuevo y ofertas del 2, ofertas de 17 y 19, requerimientos 23–35, horas de firma distintas del 3, proveedor 6 y correos de 6–10.
- Las solicitudes de código 21/20/18 siguen sin requerimiento (ligarlas exigiría requerimientos en catalogación con adjudicación propia).
- El 4 queda en recepción parcial (OC 12, saldo 10) y el 1 Cerrado sin OC sembrada.
- Al cargar por primera vez se reemplazan los datos que el navegador tuviera.

## Verificación
- `ng test`: 442 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: `services/casos-demo.spec.ts` (estados del Main, expediente del 3, Mis asignadas, «en gestión», numeración y marca, tiempo en etapa). Ajustadas por los datos: selector de rol, usuarios, catálogo, inventario, Cotizaciones, Crear solicitud, atajos y guía de etapa. Retirada: TEST-043.
- Navegador: la app carga con los casos sembrados; la comparación con los tableros **no se hizo** (ver `verification-results-wi-042.md`).

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #43 (feat/wi-042-cierre-rediseno).
- **Commits (7):**
  - `7e86f88` 2026-12-07 feat(wi-042): seed the redesign demo cases and load them on first start
  - `24be118` 2026-12-07 refactor(wi-042): remove legacy requisitions references from screens and titles
  - `9594710` 2026-12-07 docs(wi-042): update readme, rules, business, roadmap and record decision d-015
  - `66a927f` 2026-12-07 docs(wi-042): add traceability matrix, demo script and verification results
  - `74686c1` 2026-12-07 fix(wi-042): show requirements still in quotation as verificado until the award
  - `9a11e6a` 2026-12-07 refactor(wi-042): rename the requisitions reports to requerimientos
  - `22a4ad7` 2026-12-09 docs(wi-042): record the visual check against the boards and its defects
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 7 commit(s) entre 2026-12-07 y 2026-12-09. Entregado: seed the redesign demo cases and load them on first start; remove legacy requisitions references from screens and titles; update readme, rules, business, roadmap and record decision d-015; add traceability matrix, demo script and verification results; show requirements still in quotation as verificado until the award; rename the requisitions reports to requerimientos; y 1 más. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
