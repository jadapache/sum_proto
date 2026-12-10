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
