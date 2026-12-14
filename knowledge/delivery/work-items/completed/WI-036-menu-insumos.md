---
type: feature
id: WI-036
title: 'Menú y registro de pantallas: sección Insumos'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/core/shell/menu-data.ts
  - src/app/core/shell/form-registry.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (tablero Menú, estructura
  Propuesta)
source_context: >-
  Séptimo WI de RM-014; retira el módulo Requisiciones y reúne el flujo en
  Suministros › Insumos.
dependencies:
  - WI-032
  - WI-035
summary: >-
  Suministros gana la sección Insumos y la sección Informes; el módulo
  Requisiciones sale del menú y sus pantallas se absorben
completed_at: '2026-12-11'
telemetry_work_item_id: 914fe52c-d2e7-4a9d-a287-6c8d20a83082
---

# Menú y registro de pantallas: sección Insumos

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Suministros › Insumos:** Requerimientos, Cotizaciones, Solicitudes de código, Orden de compra y Recepción en bodega (los mismos ids de menú de siempre, movidos y renombrados).
- **Suministros › Informes:** Consolidado por producto, Consolidado por ubicación, Requisiciones y Requisiciones ampliado, con ids nuevos `mnu_sum_info_*` (antes `mnu_req_info_*`).
- **Módulo Requisiciones retirado** del menú y del registro (`req-mod` eliminado). Mis Solicitudes → pestaña Consultar; Aprobación → Requerimientos; Tipo de Compra → eliminada; Tabulaciones → Cotizaciones (WI-038).
- **Crear solicitud:** `mnu_sum_proc_soli_soli` abre Requerimientos; Ctrl+S abre la pestaña «Requerimiento» sin edición pendiente.
- Ctrl+D (Requeridos mi acción) y las demás pantallas del flujo se conservan.

## Supuestos (por confirmar)
- Las secciones heredadas de Suministros (Procesos, Archivo, Configuración, Edición, Ayuda) se dejan debajo de las nuevas: el tablero Menú solo muestra Insumos, Informes, Configuración y Ayuda, pero no indica qué hacer con las opciones heredadas sin pantalla.
- Las rutas con el módulo `req` ya no resuelven; no se agregaron redirecciones.
- `ComparativoPantallaComponent` (antes Tabulaciones) queda sin registro hasta WI-038.

## Verificación
- `ng test`: 409 pruebas en verde; `ng build` sin errores.
- Pruebas: slug-router (Requisiciones ya no es módulo), deep link de Crear solicitud y Ctrl+S.
- Navegador: menú con Insumos expandido y Requerimientos activo.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #36 (feat/wi-036-menu-insumos).
- **Commits (2):**
  - `1713756` 2026-12-07 feat(wi-036): add the insumos menu section and retire the requisitions module
  - `fa21eef` 2026-12-07 docs(wi-036): document the insumos menu
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add the insumos menu section and retire the requisitions module; document the insumos menu. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
