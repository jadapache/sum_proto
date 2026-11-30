# A19 — Diccionario de datos (prototipo)

| Entidad | Campo | Tipo | Oblig. | Descripción | Fuente | Regla |
|---|---|---|---|---|---|---|
| Requerimiento | id | UUID | Sí | ID interno | PROPUESTO | — |
| Requerimiento | numero | string `REQ-AAAA-NNNNN` | Sí | ID único visible | SRC-001 §1 | RULE-023 |
| Requerimiento | ubicacionId | int | Sí | Servicio solicitante | comSolicitud.IdUbicacion | RULE-001 |
| Requerimiento | sedeId | enum HIC/ICV/IMAP/COM | Sí | Sede | SRC-001 | — |
| Requerimiento | prioridadId | int | Sí | Prioridad | comPrioridad | RULE-001 |
| Requerimiento | origen | enum NECESIDAD/ALERTA_ROTACION | Sí | Origen | SRC-001 | — |
| Requerimiento | justificacion | text ≤2000 | Sí | Justificación | comSolicitud.DesJustificacion | RULE-001 |
| Requerimiento | impactoClinico | enum ALTO/MEDIO/BAJO (PROPUESTO) | Sí | Indicador | SRC-001 (valores pendientes) | RULE-001 |
| Requerimiento | estado | enum A16 | Sí | Estado | A16 | — |
| Requerimiento | solicitanteUsuario, fechaRegistro, fechaModifica | string, datetime | Sí | Auditoría | comSolicitud | — |
| RequerimientoItem | productoId | int? | Cond. | Insumo existente | comSolicitudDet.IdProducto | RULE-024 |
| RequerimientoItem | descripcionNuevo | string ≤500 | Cond. | Si no hay producto | comSolicitudDet.DesEspecificacion | RULE-007 |
| RequerimientoItem | cantidad | decimal >0 | Sí | Cantidad | CanSolicitud | RULE-001 |
| RequerimientoItem | presentacionId | int | Sí | Presentación | IdPresentacion | — |
| RequerimientoItem | modalidadConsumo | enum CONSTANTE/PUNTUAL | Sí | Modalidad | SRC-001 | RULE-001 |
| RequerimientoItem | esNuevo | bool | Sí | Calculado | — | RULE-007 |
| Aprobacion | tipo | enum REQUERIMIENTO/SOBRECOSTO | Sí | — | — | RULE-004/012 |
| Aprobacion | nivel, rolRequerido | int, string | Sí | — | Q-013 | RULE-004 |
| Aprobacion | decision, observacion, usuario, fecha | enum, text, string, datetime | Sí al decidir | — | ObsGerencia, FecAprobacion | — |
| EventoTrazabilidad | estadoAnterior, estadoNuevo, evento, usuario, fecha, detalle(json) | — | Sí | Bitácora | estadoAnt (parcial) | RULE-023 |
| Cotizacion | proveedorId, valorUnitario, ivaPct, descuentoComercial, descuentoFinanciero, formaPago, tiempoEntrega, garantia, validez | — | proveedor, valor, validez | Oferta | ComSolicitudCotizacion | RULE-010 |
| Comparativo | cotizacionSugeridaId, cotizacionSeleccionadaId, esSobrecosto | — | Sí | — | indFavorito | RULE-010/011 |
| Sobrecosto | justificacion, diferenciaValor | text, decimal | Sí | — | justificacion | RULE-011 |
| DocumentoSanitario | tipo (FICHA_TECNICA/INVIMA/UDI), numero, vigenciaHasta, archivo, verificadoPor, fechaVerificacion | — | Según tipo | — | productoInvima; video | RULE-008 |
| Producto | codigo, nombre, tipoProducto=3, clasificacion, grupo, nivelRiesgo (I/IIA/IIB/III), tasaIvaCompra, tasaIvaVenta, valorLista, codLegal, codIac, codigoBarras, unidadConsumo, unidadDespacho, activo | — | ver UI-L05 (*) | Catálogo | proProducto, video 06:00 | RULE-014 |
| OrdenCompra | numero, requerimientoId, proveedorId, sedeEntregaId, direccionEntrega, horarioRecepcion, modalidadPago, plazoDias, valorTotal, estado | — | Sí | — | comOrden | RULE-016..021 |
| EnvioOC | intento, fecha, resultado, error | — | Sí | — | — | RULE-021 |
| Recepcion | ocId, cantidadRecibida, lote, fechaVencimiento, fecha, usuario | — | cantidad | — | invMovimiento | RULE-022 |
| Requerimiento | devuelto, motivoDevolucion, nivelDevolucion | bool, text, int | No | Marca de devolución | comSolicitud.indDevuelto, IdMotivoDevolucion | RULE-004 |
| Requerimiento | tipoCompraId | int | Sí antes de RFQ | Tipo de compra | comRequisicion.FecTipoCompra | RULE-030 |
| Expediente | requerimientoId, etapaActual, actorPendienteRol, actorPendienteUsuario, desde | — | Sí (derivado) | Vista de estado | — | RULE-028 |
| DocumentoExpediente | id, expedienteId, tipo, titulo, origen (MANUAL/SISTEMA), entidadOrigen (p.ej. cotizacionId) | — | Sí | Documento | comRequisicionAdjunto | RULE-026/027 |
| VersionDocumento | documentoId, version, nombreArchivo, mime (= application/pdf), tamano (≤ 10.485.760), hashSha256, blobRef, autor, fecha, comentario | — | Sí | Versión inmutable; binario en IndexedDB | — | RULE-026, RULE-031 |
| NivelAprobacionConfig | nivel, nombre, rol, menuId, activo, condicion (json) | — | Sí | Configuración | menú req, comRequisicion | RULE-029 |
