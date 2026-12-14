---
type: feature
id: WI-024
title: 'Multi-ítem aguas abajo: cotización, OC, catalogación y recepción por línea'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code: []
created_at: 2026-12-09T00:00:00.000Z
source: user
source_title: Decisión D-014 / D-015
completed_at: '2026-12-11'
telemetry_work_item_id: 72fdfcfc-eaf3-4d8e-b6fb-0e02ee2353ba
---

# WI-024 — Multi-ítem aguas abajo: cotización, OC, catalogación y recepción por línea

Decisión: D-015 (RM-014). Una solicitud con varios insumos se cotiza con un precio por línea, se adjudica a un proveedor,
se emite en **una OC con varias líneas** y se recibe línea por línea. La catalogación no depende del requerimiento: cada
insumo sin código tiene su propia solicitud y su propio código.

## Alcance entregado
- **RFQ y ofertas:** se quitó el bloqueo `ESTADO_INVALIDO` de `enviarRfq`. `Oferta.preciosLinea` guarda el valor unitario de cada línea (en el orden de `items`); `valorUnitario` conserva el de la primera. El modal «Registrar oferta» pide un precio por insumo.
- **Comparativo:** `valorComparable` suma cada línea con su precio y cantidad (base `UNITARIO` suma los valores unitarios).
- **Catalogación por insumo:** `SolicitudCodigo.lineaIndex` y `ProductoCatalogado.lineaIndex`. El requerimiento pasa a Orden de compra cuando todas sus líneas sin código tienen código. En Consultar, «Solicitar código» se repite por cada insumo y el modal muestra su nombre.
- **OC con varias líneas:** `OrdenCompra.lineas` (producto, cantidad, recibido y valor unitario por línea); los campos de resumen se conservan (`lineasDeOc` los lee en OC de una línea). Código activo, proveedor asociado y duplicidad se validan por línea. La pantalla y el PDF listan cada línea.
- **Recepción por línea:** `DatosRecepcion.lineaIndex` (obligatorio con varias líneas), saldo por línea, cierre cuando todas las líneas se reciben por completo.

## Cambio transversal
- Las alertas de error muestran solo el mensaje: `ServicioError` retira las referencias «(RULE-NNN)» y las pantallas ya no anteponen el código.
- Los modales «Registrar oferta» y «Agregar proveedores» mantienen el pie visible mientras el cuerpo se desplaza.

## Fuera de alcance
- OC por homólogo con varios insumos: se rechaza con `ESTADO_INVALIDO` («aún no está disponible»).
- Datos demo multi-ítem de punta a punta.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** sin PR registrado.
- **Commits (1):**
  - `8b41983` 2026-12-09 docs(wi-024): add the work item and fix the roadmap entry
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-09 y 2026-12-09. Entregado: add the work item and fix the roadmap entry. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
