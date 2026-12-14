---
type: feature
id: WI-016
title: >-
  Pendiente: firmas sin devolver ni rechazar, edición previa y cancelación por
  el Servicio
knowledge_level: K1
status: completed
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/domain/requerimiento-state-machine.ts
  - src/app/modules/sum-mod/domain/flujo-compras.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
  - src/app/modules/sum-mod/services/aprobacion-flujo.service.ts
  - src/app/modules/sum-mod/shared/aprobaciones/**
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: 'Replantear la lógica del negocio: roles y estados de la solicitud (D-011)'
source_context: >-
  Segundo WI de RM-012. Aplica el estado Pendiente del flujo de cinco estados
  sobre el modelo vigente.
dependencies:
  - WI-015
summary: >-
  En Pendiente solo se firma: sin rechazar ni devolver; se edita antes de la
  primera firma; solo el Servicio cancela con motivo; la última firma avisa a
  Compras
completed_at: '2026-12-11'
telemetry_work_item_id: 55c2998d-0b72-4445-9c08-224b6348881a
---

# Pendiente: firmas y cancelación

> Type: feature · Level: K1 · Estado: draft

## Alcance
- Se retiran `rechazar` y `devolver` (TR-08/TR-09) de la máquina vigente. El rechazo del **sobrecosto** se mantiene como apoyo (D-011).
- `AprobacionFlujoService.decidir` solo acepta `APROBAR`; cualquier otra acción falla con `ESTADO_INVALIDO`.
- La pantalla de firmas muestra solo **Aprobar**; **Rechazar** queda únicamente en la pestaña Sobrecosto.
- Edición: en `BORRADOR` o en Pendiente mientras no se haya firmado el primer nivel (`RequerimientoService.editable`).
- Cancelación (TR-02b): solo ACT-01, con motivo obligatorio en Pendiente.
- La última firma (paso a En Revisión) encola un correo simulado a Compras.
- Los eventos históricos `rechazar`/`devolver` de datos previos se siguen leyendo (bandeja y expediente).

## Fuera de alcance (pasa a otros WI)
- Evaluación de existencias al enviar y despacho: WI-017 (En Revisión).
- Retiro de la pantalla «Solicitudes devueltas» y del modo corrección: WI-020 (limpieza).
- Migración de los estados guardados al modelo de cinco: WI-020.
- Controles de edición y cancelación en las pantallas del Servicio: se agregan al ajustar las bandejas a los cinco estados.

## Verificación
- `ng test`: 327 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: máquina (TR-02b, sin rechazar/devolver), servicio (editar antes de firmar, cancelar con motivo, rol), firmas (sin rechazo/devolución, correo a Compras), pantalla (solo Aprobar).

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #16 (feat/wi-016-pendiente-firmas-cancelacion).
- **Commits (1):**
  - `77f3066` 2026-12-01 feat(wi-016): sign without return or reject, edit before first signature, cancel with reason
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: sign without return or reject, edit before first signature, cancel with reason. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
