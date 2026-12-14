---
type: feature
id: WI-037
title: Asignación del Jefe de Compras
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/shared/asignacion/asignar-modal.component.ts
  - >-
    src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: Plan de implementación - Rediseño Suministros (tablero Asignación)
source_context: >-
  Octavo WI de RM-014; el Jefe de Compras reparte los Verificados desde la
  grilla de Requerimientos.
dependencies:
  - WI-030
  - WI-032
  - WI-035
summary: >-
  Modal «Asignar requerimientos» con auxiliares y «N en gestión»; la acción por
  fila y la barra masiva asignan responsable y fecha
completed_at: '2026-12-11'
telemetry_work_item_id: 7fb1eaac-cea6-4a99-a216-1c228856478f
---

# Asignación del Jefe de Compras

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Acción «Asignar auxiliar»** por fila (Verificado sin responsable, rol Jefe de Compras) y barra masiva «N de M seleccionadas · se asignarán al auxiliar de compras que elijas».
- **Modal «Asignar requerimientos»:** tabla (Id Req., Prioridad, Servicio, Fecha Solicitud, Estado, Insumos), lista de Auxiliar de Compras con «N en gestión», «Fecha de asignación» (hoy por defecto) y pie «N requerimientos · Cancelar · Asignar». Sin auxiliar elegido no asigna.
- **Resultado:** cada requerimiento se asigna por separado; se informa «X de N asignados» y los fallos.
- **Mis asignadas:** para el Auxiliar de Compras el filtro rápido se llama «Mis asignadas» y cuenta lo que tiene asignado; su acción es «Gestionar cotización».
- `RequerimientoService.asignar` admite la fecha de asignación elegida.

## Supuestos (por confirmar)
- «En gestión» cuenta los requerimientos asignados al auxiliar que no están cerrados ni cancelados.
- Solo existe un Auxiliar de Compras en los usuarios de prueba; Ana María Ríos, Carlos Mendoza y Laura Vélez del tablero llegan con los datos demo (WI-042).
- La fecha de asignación se guarda a las 12:00 locales del día elegido.

## Verificación
- `ng test`: 414 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: acción y modal, asignar sin auxiliar, asignación con fecha y «Mis asignadas», barra masiva y rol del servicio.
- Navegador (rol Jefe de Compras): barra masiva y modal.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #37 (feat/wi-037-asignacion).
- **Commits (2):**
  - `9b0a7f2` 2026-12-07 feat(wi-037): add purchasing assignment modal and batch assign
  - `6bd3e94` 2026-12-07 docs(wi-037): document the purchasing assignment
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add purchasing assignment modal and batch assign; document the purchasing assignment. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
