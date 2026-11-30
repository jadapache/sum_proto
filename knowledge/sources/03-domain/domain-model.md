# A18 — Modelo de dominio (PROPUESTO)
El modelo legado es evidencia, no plantilla. Se normalizan: aprobación como entidad (en lugar de columnas Can* por nivel), proveedor por FK en cotización, y bitácora de eventos.

```mermaid
erDiagram
  REQUERIMIENTO ||--|{ REQUERIMIENTO_ITEM : contiene
  REQUERIMIENTO ||--o{ APROBACION : requiere
  REQUERIMIENTO ||--o{ EVENTO_TRAZABILIDAD : registra
  REQUERIMIENTO ||--o| DESPACHO : "se atiende con"
  REQUERIMIENTO ||--o| RFQ : genera
  RFQ ||--|{ RFQ_PROVEEDOR : "se envía a"
  RFQ ||--o{ COTIZACION : recibe
  COTIZACION }o--|| PROVEEDOR : de
  REQUERIMIENTO ||--o| COMPARATIVO : evalúa
  COMPARATIVO ||--o| SOBRECOSTO : "puede requerir"
  COMPARATIVO }o--o| COTIZACION : adjudica
  REQUERIMIENTO_ITEM }o--o| PRODUCTO : refiere
  PRODUCTO ||--o{ DOCUMENTO_SANITARIO : soporta
  PRODUCTO ||--o{ PRODUCTO_SEDE : "activo en"
  PRODUCTO ||--o{ PRODUCTO_PROVEEDOR : "se compra a"
  PROVEEDOR ||--o{ PRODUCTO_PROVEEDOR : ""
  REQUERIMIENTO ||--o| AVAL_TECNICO : obtiene
  REQUERIMIENTO ||--o| SOLICITUD_CODIGO : "puede generar"
  REQUERIMIENTO ||--o{ ORDEN_COMPRA : origina
  ORDEN_COMPRA ||--|{ OC_ITEM : contiene
  ORDEN_COMPRA ||--o{ ENVIO_OC : intenta
  ORDEN_COMPRA ||--o{ RECEPCION : recibe
  SEDE ||--o{ BODEGA : tiene
  BODEGA ||--o{ EXISTENCIA : guarda
  REQUERIMIENTO ||--|| EXPEDIENTE : tiene
  EXPEDIENTE ||--o{ DOCUMENTO_EXPEDIENTE : contiene
  DOCUMENTO_EXPEDIENTE ||--|{ VERSION_DOCUMENTO : versiona
  NIVEL_APROBACION_CONFIG ||--o{ APROBACION : define
  PRODUCTO ||--o{ EXISTENCIA : ""
```

| ID | Entidad | Tipo | Descripción | Identificador | Ciclo de vida | Origen |
|---|---|---|---|---|---|---|
| DATA-001 | Requerimiento | Transaccional | Cabecera con REQ-ID único | id (UUID) + numero (REQ-AAAA-NNNNN) | A16 | comSolicitud |
| DATA-002 | RequerimientoItem | Transaccional | Insumo, cantidad, modalidad, impacto | id | con cabecera | comSolicitudDet |
| DATA-003 | Aprobacion | Transaccional | Firma por nivel (tipo: REQUERIMIENTO / SOBRECOSTO) | id | PENDIENTE→APROBADA/RECHAZADA/DEVUELTA | Can*/IndAprobado/ObsGerencia |
| DATA-004 | EventoTrazabilidad | Histórico | Transición, actor, fecha, observación | id | append-only | Nuevo |
| DATA-005 | Despacho | Transaccional | Atención por stock | id | — | invMovimiento |
| DATA-006 | RFQ / RFQProveedor | Transaccional | Solicitud de cotización | id | ENVIADA/CERRADA | Nuevo |
| DATA-007 | Cotizacion | Transaccional | Oferta de proveedor | id | — | ComSolicitudCotizacion |
| DATA-008 | Comparativo | Transaccional | Ofertas evaluadas, sugerida, seleccionada | id | — | Nuevo |
| DATA-009 | Sobrecosto | Transaccional | Justificación + aprobación | id | — | justificacion |
| DATA-010 | Producto | Maestro | Catálogo de insumos | id; codigo único | ACTIVO/INACTIVO | proProducto |
| DATA-011 | DocumentoSanitario | Maestro | Ficha técnica, INVIMA, UDI | id | vigencia | productoInvima (+ nuevo) |
| DATA-012 | ProductoSede | Maestro | Activación por sede | (producto, sede) | — | Homologación Ventas Internas |
| DATA-013 | ProductoProveedor | Maestro | Asociación proveedor | (producto, proveedor) | — | proProducto.IdTercero (parcial) |
| DATA-014 | AvalTecnico | Transaccional | Aval del servicio | id | — | Nuevo |
| DATA-015 | SolicitudCodigo | Transaccional | Catalogación ligada al REQ | id | — | Correo (MAN-01) |
| DATA-016 | OrdenCompra / OCItem | Transaccional | OC | id; numero | A16 | comOrden/Det |
| DATA-017 | EnvioOC | Transaccional | Intentos de envío | id | PENDIENTE/OK/FALLIDO | Nuevo |
| DATA-018 | Recepcion | Transaccional | Ingreso a bodega | id | — | invMovimiento / invControlRecepcion |
| DATA-019 | Sede, Bodega, Ubicacion, Proveedor, Prioridad | Catálogo | — | — | — | genUbicacion, genBodega, genTercero, comPrioridad |
| DATA-021 | Expediente | Transaccional | Carpeta documental 1:1 con el requerimiento; estado y actor pendiente se derivan del requerimiento | requerimientoId | vive con el requerimiento, no se borra | comRequisicionAdjunto (precedente) |
| DATA-022 | DocumentoExpediente / VersionDocumento | Transaccional | Documento tipificado (FORMULARIO, COTIZACION, FICHA_TECNICA, INVIMA, UDI, AVAL, COMPARATIVO, JUSTIFICACION_SOBRECOSTO, APROBACION, OC_PDF, ENVIO_OC, RECEPCION, OTRO) con versiones inmutables | id / (documentoId, version) | append-only | Nuevo |
| DATA-023 | NivelAprobacionConfig | Catálogo | Niveles de firma (1 CDA, 2 Gerencia, adicionales del módulo Requisiciones), orden, rol, condición, activo | id | — | comRequisicion (hitos) |
| DATA-024 | TipoCompra | Catálogo | Clasificación de compra (provisional, Q-031) | id | — | FecTipoCompra |
| DATA-020 | Existencia | Mock | Stock por bodega/producto | (bodega, producto) | — | invBodegaProducto / invRotacionPro |

Integridad: un Requerimiento tiene 1 ítem en el prototipo (PROPUESTO; el legado permite N — Q-pendiente de decisión, ver A29). Toda entidad derivada referencia `requerimientoId`.
