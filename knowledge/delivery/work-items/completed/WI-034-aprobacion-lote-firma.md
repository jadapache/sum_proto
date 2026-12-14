---
type: feature
id: WI-034
title: 'Aprobación en lote, modal de firma y rechazo'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/shared/aprobaciones/firma-modal.component.ts
  - >-
    src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: Plan de implementación - Rediseño Suministros (tableros Aprobar y Firma)
source_context: Quinto WI de RM-014; las firmas se hacen desde la grilla de Requerimientos.
dependencies:
  - WI-030
  - WI-032
summary: >-
  La grilla de Requerimientos aprueba por fila o en lote con modal «Firmar
  aprobación»; el rechazo exige observación
completed_at: '2026-12-11'
telemetry_work_item_id: 644e3e5a-de34-4668-8400-8acf7b3f1cb2
---

# Aprobación en lote, modal de firma y rechazo

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Aprobar por fila:** con rol Especialista, Jefe o Gerencia, «Aprobar» abre el modal «Firmar aprobación» en lugar de la pantalla anterior.
- **Barra masiva:** «N de M seleccionadas · se aprobarán como <nivel> (aprobación final)» con «Rechazar seleccionadas» y «Aprobar seleccionadas»; solo cuentan las filas que esperan la firma del usuario.
- **Modal (`app-firma-modal`, 640 px):** mini-tabla (Id Req., Prioridad, Servicio, Fecha Solicitud), «Firmante» de solo lectura (`usuario · rol`) y «Contraseña»; Cancelar / «Firmar y aprobar».
- **Rechazo:** observación obligatoria, en rojo si falta; Especialista y Jefe devuelven, Gerencia rechaza (regla de WI-030).
- **Resultado:** cada firma se revalida por separado; se informa «X de N aprobadas/rechazadas» y los motivos de las que fallaron.

## Supuestos (por confirmar)
- La contraseña es obligatoria pero no se verifica (no existe autenticación en el prototipo).
- «Rechazar» solo está en la barra masiva; no hay botón de rechazo por fila.
- La pantalla «Aprobar solicitud» anterior sigue registrada hasta WI-036.

## Verificación
- `ng test`: 410 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: modal por fila, contraseña vacía, firma que avanza de nivel, barra masiva con acciones inhabilitadas, rechazo con observación y firma fallida sin detener las demás.
- Navegador (rol Gerencia): barra masiva y modal de firma.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #34 (feat/wi-034-aprobacion-lote).
- **Commits (2):**
  - `b39c415` 2026-12-07 feat(wi-034): add batch approval with signature modal and rejection
  - `e6c60f2` 2026-12-07 docs(wi-034): document batch approval and signature
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add batch approval with signature modal and rejection; document batch approval and signature. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
