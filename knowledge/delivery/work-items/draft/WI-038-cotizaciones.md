---
type: feature
id: WI-038
title: "Cotizaciones: lista y espacio por requerimiento (parte 1)"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.ts"
  - "src/app/modules/sum-mod/pages/cotizaciones/cotizacion-requerimiento.component.ts"
  - "src/app/modules/sum-mod/shared/cotizaciones/agregar-proveedores-modal.component.ts"
  - "src/app/modules/sum-mod/services/cotizacion.service.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tableros CotizacionLista, Cotizacion y CotizacionProveedores)"
source_context: "Noveno WI de RM-014, en dos PRs: lista y seguimiento de RFQ (este) y comparativo/adjudicación (siguiente)."
dependencies:
  - "WI-032"
  - "WI-037"
summary: "Lista «Requerimientos por cotizar» con «Mis asignadas» y espacio del requerimiento con seguimiento de RFQ por proveedor y modal «Agregar proveedores»"
---

# Cotizaciones: lista y espacio por requerimiento (parte 1)

> Type: feature · Level: K1 · Estado: draft

## Alcance de esta parte
- **Lista:** título «Cotizaciones», filtros (Buscar, Estado, Prioridad, Tipo de producto, Servicio, Período), «Mis asignadas N» y grilla «Requerimientos por cotizar» con Id, Prioridad, Servicio, Fecha Asignada, Fecha Vencimiento y Estado de la RFQ («RFQ sin enviar» / «n de m recibidas»). Sin insumo ni cantidad. El Auxiliar ve los suyos; el Jefe de Compras ve los asignados.
- **Espacio del requerimiento:** miga «Suministros / Insumos / Cotizaciones / Requerimiento {Id}», «Volver a cotizaciones» y «Seguimiento de solicitudes de cotización» con «Agregar proveedor» y «Enviar RFQ». Tabla Proveedor · RFQ enviada · Vence · Estado (Por enviar, Sin respuesta · vence en N días, Vencida sin respuesta, Respondió) · Acción (Quitar / Enviar recordatorio).
- **Modal «Agregar proveedores»:** búsqueda, Categoría, Ciudad, «Limpiar filtros»; tabla con checkbox, Proveedor, NIT, Categoría, Ciudad y Última cotización o «Ya agregado»; pie «N proveedores seleccionados · Cancelar · Agregar».
- Se reemplaza la pestaña RFQ anterior.

## Pendiente (parte 2 del WI-038)
- Cuadro comparativo solo con proveedores confirmados, «Menor valor», selección con justificación y diferencia en $ y %, Cancelar / Adjudicar.
- Retiro de las pestañas Ofertas y Comparativo, la revisión técnica y el estado «Pendiente de revisión técnica». Hasta entonces se muestran debajo del seguimiento, sin filtrar por requerimiento.

## Supuestos (por confirmar)
- Plazo de respuesta de la RFQ: 5 días desde el envío (el tablero no lo define).
- «Enviar recordatorio» envía un correo simulado al proveedor.
- Categoría y ciudad de los proveedores de prueba son datos inventados para la demo.
- Los proveedores se agregan y la RFQ se envía solo con el requerimiento Verificado; después no se agregan más.
- Los proveedores elegidos antes de enviar viven en memoria: se pierden al recargar.

## Verificación
- `ng test`: 418 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: lista y filas, espacio con miga, modal con filtros y «Ya agregado», envío de RFQ con vencimiento, recordatorio, estado vencido y rol.
- Navegador (rol Auxiliar de Compras): espacio y modal.
