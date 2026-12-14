---
type: feat
id: WI-048
title: 'Ajustes de UI y funcionales: expediente, orden de compra y etapa En Aprobación'
knowledge_level: K1
status: in-progress
phase: now
initiative: RM-014
domains:
  - sum-mod
dependencies:
  - WI-047
summary: >-
  Botón de expediente en Cotización, OC editable con ubicación de entrega en el PDF, etapa «En Aprobación»,
  nuevos textos guía, tipo «Activo Fijo-Bien Devolutivo» y contador del filtro en rojo
created_at: 2026-12-14T00:00:00.000Z
source: user
source_title: Ajustes para el uso correcto del toolkit Kaddo
---

# Ajustes de UI y funcionales

> Type: feat · Level: K1 · Estado: in-progress

## Alcance
- **Cotización:** botón «Ver expediente» en la cabecera del espacio del requerimiento (muestra los insumos solicitados).
- **Orden de compra (desde solicitud):** se edita la cantidad y se agregan o quitan insumos mientras la OC está en borrador (agregar exige valor unitario; el descuento de la adjudicación se conserva como factor). Un borrador editado ya no se regenera al cambiar de sede.
- **Ubicación de entrega:** dropdown (catálogo de ubicaciones, por defecto la del servicio solicitante) al generar la OC; se guarda en la OC y sale en la NOTA del PDF.
- **Formulario de requerimiento:** «Bien devolutivo» pasa a «Activo Fijo-Bien Devolutivo» en «Tipo producto» (no cambia la lista de solicitud de código).
- **Contador del filtro de acción** (`filtro-accion-contador`) en rojo.
- **Expediente:** nueva etapa «En Aprobación» entre «Solicitado» y «En Revisión» (estado Pendiente); su guía exige las tres firmas. Textos guía de todos los estados reemplazados por los validados por el usuario.

## Decisiones
- Pendiente → «En Aprobación»; Devuelto y Rechazado quedan en «Solicitado».
- La edición de la OC es directa (sin flujo de aprobación adicional).

## Verificación
`ng test`: 66 archivos, 515 pruebas en verde; `ng build` sin errores. Pendiente: verificación visual.
