# WI-022 — Solicitud con varios insumos (grid R-DCS 101-01)

Decisión: D-014 (RM-013). Una solicitud = una RFQ = una OC; el proveedor cotiza todas las líneas.

## Alcance entregado
- `Requerimiento.items: RequerimientoItem[]` (migra el `item` único al leer).
- Crear solicitud: la línea en edición se agrega al grid (`btn-agregar-linea`); no se repiten insumos codificados.
- Grid de solo lectura `app-items-solicitud` en: aprobaciones, revisión de solicitudes, expediente y resultado de envío.
- Existencias evaluadas por línea; informes y listados muestran el primer insumo + "(+N más)".

## Fuera de alcance (WI-023 y siguientes)
- RFQ, ofertas, OC, recepción y catalogación por línea: hoy se bloquean con ESTADO_INVALIDO si la solicitud tiene varios insumos.
- Quitar "Validación técnica", buscador de proveedores con autofiltro, plantilla R-DCS 101-01 imprimible/firmada.
