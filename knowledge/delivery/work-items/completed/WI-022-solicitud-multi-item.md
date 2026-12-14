---
type: feature
id: WI-022
title: Solicitud con varios insumos (grid R-DCS 101-01)
knowledge_level: K1
status: completed
phase: now
initiative: RM-013
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/domain/items-requerimiento.ts
  - src/app/modules/sum-mod/models/form-solicitud.ts
  - src/app/modules/sum-mod/models/requerimiento.model.ts
  - src/app/modules/sum-mod/pages/aprobaciones/aprobaciones.spec.ts
  - src/app/modules/sum-mod/pages/aprobaciones/aprobaciones.variantes.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.css
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - >-
    src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.spec.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts
  - >-
    src/app/modules/sum-mod/pages/informes-requisiciones/informes-requisiciones.component.spec.ts
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.ts
  - src/app/modules/sum-mod/services/aprobacion-flujo.service.spec.ts
  - src/app/modules/sum-mod/services/catalogacion.service.spec.ts
  - src/app/modules/sum-mod/services/catalogacion.service.ts
  - src/app/modules/sum-mod/services/comparativo.service.spec.ts
  - src/app/modules/sum-mod/services/comparativo.service.ts
  - src/app/modules/sum-mod/services/cotizacion.service.spec.ts
  - src/app/modules/sum-mod/services/cotizacion.service.ts
  - src/app/modules/sum-mod/services/demo.service.spec.ts
  - src/app/modules/sum-mod/services/envio-oc.service.spec.ts
  - src/app/modules/sum-mod/services/expediente.service.spec.ts
  - src/app/modules/sum-mod/services/flujo-completo.spec.ts
  - src/app/modules/sum-mod/services/informes-requisiciones.service.spec.ts
  - src/app/modules/sum-mod/services/informes-requisiciones.service.ts
  - src/app/modules/sum-mod/services/orden-compra.service.spec.ts
  - src/app/modules/sum-mod/services/orden-compra.service.ts
  - src/app/modules/sum-mod/services/recepcion.service.spec.ts
  - src/app/modules/sum-mod/services/requerimiento.service.spec.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
  - src/app/modules/sum-mod/services/revision.service.spec.ts
  - src/app/modules/sum-mod/services/revision.service.ts
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones-base.ts
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones.component.html
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.html
  - >-
    src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.spec.ts
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.ts
  - src/app/modules/sum-mod/shared/guia-etapa/guia-etapa.component.spec.ts
  - src/app/modules/sum-mod/shared/items-solicitud/items-solicitud.component.ts
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/services/inventario.service.ts
  - src/app/modules/sum-mod/services/recepcion.service.ts
  - src/app/modules/sum-mod/shared/stock-panel/stock-panel.component.ts
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.css
  - src/app/modules/sum-mod/domain/guia-etapa.spec.ts
  - src/app/modules/sum-mod/domain/guia-etapa.ts
  - src/app/modules/sum-mod/shared/guia-etapa/guia-etapa.component.ts
  - src/app/modules/sum-mod/models/enums.ts
  - src/app/modules/sum-mod/services/catalogo.service.ts
  - src/app/modules/sum-mod/services/catalogo.service.spec.ts
  - src/app/modules/sum-mod/domain/pdf-solicitud.ts
  - src/app/modules/sum-mod/domain/pdf.ts
  - src/app/modules/sum-mod/services/aprobacion-flujo.service.ts
  - src/app/modules/sum-mod/services/expediente.service.ts
  - src/app/core/atajos/atajos.service.spec.ts
  - src/app/core/shell/menu-data.ts
  - src/app/core/shell/services/slug-router.spec.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: Decisión D-014 / D-015
completed_at: '2026-12-11'
telemetry_work_item_id: 16152c92-11a0-4193-9fe9-6bbdf93d7f73
---

# WI-022 — Solicitud con varios insumos (grid R-DCS 101-01)

Decisión: D-014 (RM-013). Una solicitud = una RFQ = una OC; el proveedor cotiza todas las líneas.

## Alcance entregado
- `Requerimiento.items: RequerimientoItem[]` (migra el `item` único al leer).
- Crear solicitud: la línea en edición se agrega al grid (`btn-agregar-linea`); no se repiten insumos codificados.
- Grid de solo lectura `app-items-solicitud` en: aprobaciones, revisión de solicitudes, expediente y resultado de envío.
- Existencias evaluadas por línea; informes y listados muestran el primer insumo + "(+N más)".

## Fuera de alcance (WI-023 y WI-024)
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

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #23 (feat/wi-022-solicitud-multi-item).
- **Commits (20):**
  - `19f0d0a` 2026-12-02 feat(wi-022): let a request carry several insumos with a R-DCS 101-01 grid
  - `c896cf2` 2026-12-02 docs(wi-022): add the R-DCS 101-01 v7 format as evidence
  - `d74dd56` 2026-12-02 feat(wi-022): add brand and specifications to each requested line
  - `c3bc612` 2026-12-02 fix(wi-022): hide the empty stock panel and let sent lines ignore a leftover modality
  - `4d3494c` 2026-12-02 feat(wi-022): redesign Solicitudes en revisión with per-insumo validation rows
  - `4d86604` 2026-12-02 feat(wi-022): edit insumos directly in the grid and split local and consignment stock
  - `2e319e5` 2026-12-02 fix(wi-022): drop the side stock card and show the last purchase in the search dropdown
  - `f973547` 2026-12-02 feat(wi-022): clear the form on send and open a compact expediente
  - `14dd453` 2026-12-02 feat(wi-022): collapse cancellation and shrink the next-step hint to one line
  - `792d5e1` 2026-12-02 feat(wi-022): add product type combobox, wildcard search and surgery attention panel
  - `dc9bc38` 2026-12-02 feat(wi-022): add request-by field, patient, billing and monthly quantity columns
  - `117b3ca` 2026-12-02 feat(wi-022): use legacy priorities and require the billing method per insumo
  - `c7bdaf8` 2026-12-02 feat(wi-022): align the request grid to the R-DCS 101-01 header and drop save draft
  - `ba9af67` 2026-12-02 feat(wi-022): move presentation next to quantity with a filterable list
  - `05e7bd4` 2026-12-02 feat(wi-022): use a product-style dropdown for presentation and narrow monthly quantity
  - `5113921` 2026-12-02 style(wi-022): center the request grid headers
  - `cfc38fc` 2026-12-02 style(wi-022): narrow the presentation column
  - `eb06e78` 2026-12-02 feat(wi-022): generate the R-DCS 101-01 pdf and add a version per signature
  - `9d471a5` 2026-12-02 feat(wi-022): rename the screen to Crear Requisición and move it under Compras
  - `4cb6a66` 2026-12-02 feat(wi-022): keep a reserved Crear solicitud option with its Ctrl+S shortcut
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 20 commit(s) entre 2026-12-02 y 2026-12-02. Entregado: let a request carry several insumos with a R-DCS 101-01 grid; add the R-DCS 101-01 v7 format as evidence; add brand and specifications to each requested line; hide the empty stock panel and let sent lines ignore a leftover modality; redesign Solicitudes en revisión with per-insumo validation rows; edit insumos directly in the grid and split local and consignment stock; y 14 más. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
