---
type: feature
id: WI-038
title: 'Cotizaciones: lista y espacio por requerimiento (parte 1)'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.ts
  - >-
    src/app/modules/sum-mod/pages/cotizaciones/cotizacion-requerimiento.component.ts
  - >-
    src/app/modules/sum-mod/shared/cotizaciones/agregar-proveedores-modal.component.ts
  - src/app/modules/sum-mod/services/cotizacion.service.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (tableros CotizacionLista,
  Cotizacion y CotizacionProveedores)
source_context: >-
  Noveno WI de RM-014, en dos PRs: lista y seguimiento de RFQ (este) y
  comparativo/adjudicación (siguiente).
dependencies:
  - WI-032
  - WI-037
summary: >-
  Lista «Requerimientos por cotizar» con «Mis asignadas» y espacio del
  requerimiento con seguimiento de RFQ por proveedor y modal «Agregar
  proveedores»
completed_at: '2026-12-11'
telemetry_work_item_id: 987350d8-edef-4e19-92f5-c890cd38dd67
---

# Cotizaciones: lista, espacio, comparativo y adjudicación

> Type: feature · Level: K1 · Estado: draft

## Alcance de esta parte
- **Lista:** título «Cotizaciones», filtros (Buscar, Estado, Prioridad, Tipo de producto, Servicio, Período), «Mis asignadas N» y grilla «Requerimientos por cotizar» con Id, Prioridad, Servicio, Fecha Asignada, Fecha Vencimiento y Estado de la RFQ («RFQ sin enviar» / «n de m recibidas»). Sin insumo ni cantidad. El Auxiliar ve los suyos; el Jefe de Compras ve los asignados.
- **Espacio del requerimiento:** miga «Suministros / Insumos / Cotizaciones / Requerimiento {Id}», «Volver a cotizaciones» y «Seguimiento de solicitudes de cotización» con «Agregar proveedor» y «Enviar RFQ». Tabla Proveedor · RFQ enviada · Vence · Estado (Por enviar, Sin respuesta · vence en N días, Vencida sin respuesta, Respondió) · Acción (Quitar / Enviar recordatorio).
- **Modal «Agregar proveedores»:** búsqueda, Categoría, Ciudad, «Limpiar filtros»; tabla con checkbox, Proveedor, NIT, Categoría, Ciudad y Última cotización o «Ya agregado»; pie «N proveedores seleccionados · Cancelar · Agregar».
- Se reemplaza la pestaña RFQ anterior.

## Parte 2: cuadro comparativo y adjudicación
- **Cuadro comparativo** (`app-cuadro-comparativo`) dentro del espacio del requerimiento: solo proveedores que respondieron; radio, chip «Menor valor», valor total con IVA, entrega, pago, garantía y Soportes (`n de 1`). Se habilita al cerrar la recepción de ofertas.
- **Selección del proveedor:** por defecto la de menor valor. Si se elige otra: aviso «Supera en  (Y %) a …» y justificación obligatoria. Cancelar / Adjudicar; al adjudicar el requerimiento queda Cotizado. Solo Compras actúa.
- **Retirado:** la revisión técnica (`RevisionOfertaService`, el código `REVISION_PENDIENTE` y la pestaña Comparativo anterior).

## Supuestos (por confirmar)
- Plazo de respuesta de la RFQ: 5 días desde el envío (el tablero no lo define).
- «Enviar recordatorio» envía un correo simulado al proveedor.
- Categoría y ciudad de los proveedores de prueba son datos inventados para la demo.
- Los proveedores se agregan y la RFQ se envía solo con el requerimiento Verificado; después no se agregan más.
- Los proveedores elegidos antes de enviar viven en memoria: se pierden al recargar.

## Supuestos de la parte 2 (por confirmar)
- «Soportes» se muestra como `1 de 1` / `0 de 1`, porque el modelo guarda un solo soporte por oferta.
- Se conserva el registro de ofertas de proveedores y el cierre de recepción (`app-ofertas-tab`) dentro del espacio, porque ningún tablero define dónde se capturan.
- Sin revisión técnica ya no hay concepto favorable previo a seleccionar.
- La base de «menor valor» es el total con IVA (configurable en el servicio).

## Verificación
- `ng test`: 418 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: lista y filas, espacio con miga, modal con filtros y «Ya agregado», envío de RFQ con vencimiento, recordatorio, estado vencido y rol.
- Navegador (rol Auxiliar de Compras): espacio y modal.
- Parte 2: pruebas del cuadro (menor valor y soportes, adjudicación sin justificación, diferencia en $ y % con justificación obligatoria, Cancelar, rol).

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #39 (feat/wi-038b-comparativo-adjudicacion), #38 (feat/wi-038-cotizaciones).
- **Commits (4):**
  - `aa77274` 2026-12-07 feat(wi-038): add quotation list and per-requirement space with supplier follow-up
  - `fda130c` 2026-12-07 docs(wi-038): document the quotation list and supplier follow-up
  - `bfa6c70` 2026-12-07 feat(wi-038): add comparative table and supplier award with justification
  - `aaa571a` 2026-12-07 docs(wi-038): document the comparative table and award
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 4 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add quotation list and per-requirement space with supplier follow-up; document the quotation list and supplier follow-up; add comparative table and supplier award with justification; document the comparative table and award. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
