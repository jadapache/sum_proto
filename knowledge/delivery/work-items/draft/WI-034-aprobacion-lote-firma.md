---
type: feature
id: WI-034
title: "Aprobación en lote, modal de firma y rechazo"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/shared/aprobaciones/firma-modal.component.ts"
  - "src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tableros Aprobar y Firma)"
source_context: "Quinto WI de RM-014; las firmas se hacen desde la grilla de Requerimientos."
dependencies:
  - "WI-030"
  - "WI-032"
summary: "La grilla de Requerimientos aprueba por fila o en lote con modal «Firmar aprobación»; el rechazo exige observación"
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
