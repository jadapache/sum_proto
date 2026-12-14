---
type: feature
id: WI-025
title: Selector de proveedores con autofiltro en la RFQ
knowledge_level: K1
status: completed
phase: now
initiative: RM-013
domains:
  - sum-mod
code: []
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: Decisión D-014 / D-015
completed_at: '2026-12-11'
telemetry_work_item_id: 59c56e97-c0f7-4f12-af41-e63219aa30a1
---

# WI-025 — Selector de proveedores con autofiltro en la RFQ

**Decisión:** la lista de proveedores como casillas no escala; Compras busca y elige los proveedores a invitar.

## Cambios
- Pestaña RFQ (Cotizaciones): campo «Buscar proveedor por nombre, NIT o correo» con lista desplegable que filtra al escribir (sin distinguir tildes ni mayúsculas) y no repite los ya elegidos.
- Los proveedores elegidos se muestran como chips con ✕ para quitarlos; Enter agrega la primera coincidencia.
- Sin cambios de reglas: la RFQ sigue exigiendo al menos un proveedor.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #25 (feat/wi-025-selector-proveedor-rfq).
- **Commits (2):**
  - `14e7059` 2026-12-02 feat(wi-025): pick RFQ providers with a searchable selector
  - `b1338e2` 2026-12-02 feat(wi-025): add the searchable provider selector to the offers tab
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-02 y 2026-12-02. Entregado: pick RFQ providers with a searchable selector; add the searchable provider selector to the offers tab. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
