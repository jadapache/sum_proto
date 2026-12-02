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

## Tipo de producto y observación Cirugía (cambioFuncional.md)
- Combobox **Tipo de producto** (Insumo, Medicamento, Bien devolutivo, Reactivo): filtra el buscador por el tipo del catálogo; el servicio rechaza productos de otro tipo (PRODUCTO_FUERA_ALCANCE). Por defecto Insumo.
- Buscador tipo *like* con comodín: `Cat*7` lista los catéteres de 7 Fr.
- Campo **Observación** (antes «Origen») con la opción **Cirugía**: despliega un panel con el número de la atención y trae Nombre, Cédula y Diagnóstico principal del paciente (mock `ATENCIONES`: 100234, 100235, 100236). Sin atención válida no se envía; los datos del paciente quedan en la solicitud y se ven en el expediente.
- Supuesto: «observación» se resolvió extendiendo el campo Origen con la opción Cirugía.

## Ajustes de captura (formato R-DCS 101-01)
- El campo «Observación» se reemplaza por **«Solicitud por:»** con solo Nuevo y Baja (el dato `origen` anterior queda fijo en «Necesidad»).
- El panel de la atención del paciente aparece cuando la **Justificación** contiene «cirugía» (sin distinguir mayúsculas ni tildes); sin un número de atención existente no se envía.
- Nuevas columnas por insumo: **Nombre del paciente** (por defecto el de la atención), **Forma de facturación** (Consumo / Venta a paciente) y **Cantidad mensual**, obligatoria cuando la modalidad es Constante. Se ven también en la revisión y en el expediente.

## Prioridad del legado y facturación obligatoria
- **Prioridad** usa las opciones del legado (Antes de 6 Horas, Crítico 1 hora, Crítico 3 días, Crítico 6 horas, Inmediato, Neonatos - Primera Vez, Otros Días, Resultado Crítico, Un Día; por defecto «Un Día»). Reemplaza a «Impacto clínico» en el formulario; el impacto clínico que aún usan aprobaciones e informes se deriva de la prioridad (críticas y urgentes → Alto, Un Día → Medio, Otros Días → Bajo).
- **Forma de facturación** es obligatoria por insumo, sin valor por defecto: «Venta a paciente» o «Producto para consumo constante».
- Nota: la prioridad Crítico/Alto/Medio/Bajo de la bandeja (cambioFuncional.md) queda por definir frente a esta lista del legado.

## PDF R-DCS 101-01 versionado
Al enviar la solicitud se genera el documento «Formato R-DCS 101-01 <REQ>» en el expediente (v1, firmas «Pendiente»). Cada firma (Especialista, Jefe del Servicio, Gerencia, Analista Junior de Calidad) agrega una versión nueva del mismo documento con el bloque «Firmas LEN» actualizado. El PDF trae encabezado, grilla de productos, justificación y firmas; pagina si excede una hoja.
