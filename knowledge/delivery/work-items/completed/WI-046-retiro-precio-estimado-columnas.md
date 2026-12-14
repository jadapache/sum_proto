---
type: feature
id: WI-046
title: Retiro del precio estimado y ajuste de columnas del registro
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/data/casos-demo.mock.ts
  - src/app/modules/sum-mod/domain/pdf-solicitud.ts
  - src/app/modules/sum-mod/models/form-solicitud.ts
  - src/app/modules/sum-mod/models/requerimiento.model.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.css
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - >-
    src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.spec.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
  - src/app/modules/sum-mod/shared/items-solicitud/items-solicitud.component.ts
dependencies:
  - WI-042
  - WI-043
summary: >-
  Se elimina el precio estimado del ítem del requerimiento y se ajustan las
  columnas de la grilla de insumos del registro
created_at: 2026-12-09T00:00:00.000Z
source: user
source_title: Ajustes tras pruebas (rama feat/wi-046-mod-cols-registro)
completed_at: '2026-12-11'
telemetry_work_item_id: 1b4c9f15-c236-436b-b4e8-a34b4b63f06d
---

# Retiro del precio estimado y ajuste de columnas del registro

> Type: feature · Level: K1 · Estado: completed

## Alcance
- **Cambio incompatible (`feat(wi-046)!`):** `RequerimientoItem` ya no tiene `precioEstimado`; se retira del modelo, del formulario, del PDF y de los casos demo.
- Encabezado «venta a paciente» abreviado, número de fila oculto, nombres de producto y paciente ajustados a dos líneas.
- Todos los campos de texto de la grilla de insumos se parten en varias líneas y la fila crece como una celda de texto; se amplía la columna «Cantidad».


## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #47 (feat/wi-046-mod-cols-registro).
- **Commits (3):**
  - `76a54d2` 2026-12-09 feat(wi-046)!: remove the estimated price from the requirement
  - `4d0149f` 2026-12-09 style(wi-046): wrap long names and grow the row like a plain cell
  - `2a5b088` 2026-12-09 style(wi-046): wrap every text field in the supplies grid and widen quantity
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 3 commit(s) entre 2026-12-09 y 2026-12-09. Entregado: remove the estimated price from the requirement; wrap long names and grow the row like a plain cell; wrap every text field in the supplies grid and widen quantity. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
