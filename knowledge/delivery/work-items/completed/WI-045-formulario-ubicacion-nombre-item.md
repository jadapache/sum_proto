---
type: fix
id: WI-045
title: 'Formulario de requerimiento: ubicación fija y nombre del ítem'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - >-
    src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.spec.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts
dependencies:
  - WI-042
  - WI-043
summary: >-
  La ubicación del requerimiento queda fija al servicio del solicitante y
  alternar «No codificado» conserva el nombre del ítem
created_at: 2026-12-09T00:00:00.000Z
source: user
source_title: Ajustes tras pruebas (rama fix/wi-045-expediente-solicitante)
completed_at: '2026-12-11'
telemetry_work_item_id: 45953eb8-9478-4137-abf2-c0bb11c15e31
---

# Formulario de requerimiento: ubicación fija y nombre del ítem

> Type: fix · Level: K1 · Estado: completed

## Alcance
- **Ubicación bloqueada:** al crear un requerimiento, la ubicación queda fijada al servicio del solicitante.
- **Nombre del ítem:** alternar «No codificado» ya no borra el nombre del insumo capturado.

## Verificación
Pruebas nuevas en `crear-solicitud.component.spec.ts` para ambos comportamientos.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #46 (fix/wi-045-expediente-solicitante).
- **Commits (2):**
  - `10862d2` 2026-12-09 fix(wi-045): lock the request location to the requester's service
  - `9d87b6e` 2026-12-09 fix(wi-045): keep the item name when toggling no codificado
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-09 y 2026-12-09. Entregado: lock the request location to the requester's service; keep the item name when toggling no codificado. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
