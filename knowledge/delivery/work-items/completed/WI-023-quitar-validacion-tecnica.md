---
type: feature
id: WI-023
title: Retirar la validación técnica del flujo
knowledge_level: K1
status: completed
phase: now
initiative: RM-013
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/domain/carril.ts
  - src/app/modules/sum-mod/domain/etapas-requerimiento.spec.ts
  - src/app/modules/sum-mod/domain/etapas-requerimiento.ts
  - src/app/modules/sum-mod/domain/flujo-compras.spec.ts
  - src/app/modules/sum-mod/domain/guia-etapa.spec.ts
  - src/app/modules/sum-mod/domain/guia-etapa.ts
  - src/app/modules/sum-mod/domain/migracion-estados.ts
  - src/app/modules/sum-mod/models/catalogacion.model.ts
  - src/app/modules/sum-mod/models/documentacion-sanitaria.model.ts
  - src/app/modules/sum-mod/models/enums.ts
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.ts
  - src/app/modules/sum-mod/services/catalogacion.service.spec.ts
  - src/app/modules/sum-mod/services/catalogacion.service.ts
  - src/app/modules/sum-mod/services/cotizacion.service.spec.ts
  - src/app/modules/sum-mod/services/cotizacion.service.ts
  - src/app/modules/sum-mod/services/demo.service.ts
  - src/app/modules/sum-mod/services/documentacion-sanitaria.service.spec.ts
  - src/app/modules/sum-mod/services/documentacion-sanitaria.service.ts
  - src/app/modules/sum-mod/services/flujo-completo.spec.ts
  - src/app/modules/sum-mod/services/orden-compra.service.ts
  - src/app/modules/sum-mod/services/revision.service.ts
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: Decisión D-014 / D-015
completed_at: '2026-12-11'
telemetry_work_item_id: 91cb9b2f-2c86-46a9-a88a-26ee06bf7a8a
---

# WI-023 — Retirar la validación técnica del flujo

**Decisión:** al cotizar, la solicitud ya fue firmada por el Especialista (D-014), por lo que no se repite una validación técnica.

## Cambios
- Se elimina la etapa `EN_VALIDACION_TECNICA`, las transiciones TR-11 y TR-13 y el evento `otorgarAval`.
- TR-12: con al menos una oferta, `cerrarRecepcionOfertas` pasa siempre a `EN_COMPARATIVO` (insumo nuevo o existente).
- Se elimina la pestaña «Validación técnica» de Cotizaciones y el aval técnico (`ValidacionTecnicaService`, `AVAL_TECNICO`).
- Los **soportes sanitarios se conservan** como requisito para crear el código de producto (RULE-008/013): ficha técnica, INVIMA vigente y verificado, nivel de riesgo y UDI si IIB/III. Pasan a `DocumentacionSanitariaService` y se cargan en Actualiza productos, en la tarjeta «En catalogación» del insumo nuevo. Se conservan el campo y la columna «Riesgo».
- Los datos guardados con la etapa antigua se migran a `EN_COMPARATIVO`.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #24 (feat/wi-023-quitar-validacion-tecnica).
- **Commits (1):**
  - `7a59482` 2026-12-02 feat(wi-023): remove the technical validation tab and step from the quoting flow
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-02 y 2026-12-02. Entregado: remove the technical validation tab and step from the quoting flow. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
