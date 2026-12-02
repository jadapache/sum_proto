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

## Formato de referencia
`knowledge/sources/evidence/formatos/R-DCS-101-01-v7.xls` (EVIDENCE-D02). Campos detectados en el .xls: servicio, fecha de solicitud, nombre/firma/celular y mail del Jefe del Servicio, nombre y contacto del solicitante, producto requerido, marca y especificaciones, cantidad, paciente (venta a paciente), justificación, impacto clínico/indicador, firma de Gerente, control presupuestal, revisado por Compras Nacionales y aprobado por Dirección Corporativa. La grilla actual cubre producto/presentación/cantidad/modalidad; "marca y especificaciones", paciente y contacto del solicitante quedan para el WI del PDF firmado y la atención del paciente.

## Decisiones sobre el formato (usuario)
1. **Marca y especificaciones**: campo por línea (`especificaciones`), incluido en este WI: formulario, grilla, expediente, RFQ.
2. **Nombre del paciente**: se carga al ingresar el número de atención (WI de atención del paciente / cirugía).
3. **Contacto del solicitante**: implementación aparte; integración con la tabla de Usuarios, con ingreso manual y actualización del registro si falta.
4. **Firmas**: se ingresan como hoy en el campo "Firmas LEN" del PDF R-DCS 101-01.

## Rediseño de la captura (usuario)
- La grilla del formulario es editable directamente: una fila por insumo, con una fila vacía al final que se suma al completar la anterior (sin botón "Agregar").
- Columna y campo renombrados como el formato: "Nombre del producto requerido".
- El desplegable del buscador muestra Código, Nombre, **Existencia Local** (todas las bodegas de la sede, sin Bodega Consignación) y **Existencias Consignación** (solo Bodega Consignación). La existencia que decide la ruta de la solicitud es la local.
