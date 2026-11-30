# A20 — Mapeo legado → propuesto
Ningún mapeo implica escritura en el legado (ver A25).

| Objeto legado | Campo legado | Entidad propuesta | Campo propuesto | Transformación | Evidencia | Confianza |
|---|---|---|---|---|---|---|
| comSolicitud | IdSolicitud | Requerimiento | legacyId | Directo (solo lectura/consulta antecedentes) | DB01 | Alta |
| comSolicitud | IdSolicitudTipo=45 | Requerimiento | (filtro) | Tipo en alcance | DB05 | **Baja — Q-004** |
| comSolicitud | IdUbicacion | Requerimiento | ubicacionId | Directo | DB01 | Alta |
| comSolicitud | IdPrioridad | Requerimiento | prioridadId | Directo | DB01, DB06 | Alta |
| comSolicitud | DesJustificacion | Requerimiento | justificacion | text→string | DB01 | Alta |
| comSolicitud | IndEstado | Requerimiento | estado | SO→ENVIADO/PENDIENTE_APROBACION; AP→APROBADO; AT→ATENDIDO/CERRADO; RE→RECHAZADO; AN→CANCELADO; SA, SU→? | DB07 | **Inferida — Q-005** |
| comSolicitud | ObsGerencia, FecAprobacion, IndAprobado | Aprobacion | observacion, fecha, decision | columnas→filas | DB01 | Media |
| comSolicitudDet | IdProducto, CanSolicitud, IdPresentacion, DesEspecificacion | RequerimientoItem | productoId, cantidad, presentacionId, descripcionNuevo | Directo | DB04 | Alta |
| comSolicitudDet | CanVistoBueno, CanAprobada, CanAprobadaGerencia | Aprobacion | (cantidad aprobada por nivel) | No se replica en prototipo (aprobación total) | DB04 | Media |
| comSolicitudDet | IdOrden | OrdenCompra | requerimientoId (inverso) | relación inversa | DB08 | Media |
| ComSolicitudCotizacion | nombreProveedor | Cotizacion | proveedorId | texto→FK (match manual) | DB04 | Baja |
| ComSolicitudCotizacion | valoUnit, formaPago, garantia, tiempoEntrega, validez, justificacion, indFavorito | Cotizacion / Sobrecosto / Comparativo | — | Directo | DB04 | Alta |
| proProducto | CodProducto, NomProducto, IdNivelRiesgoInsumo, CodLegal, CodIac, ValTLista, IdTasaCompra/Venta, IndHabilitado | Producto | codigo, nombre, nivelRiesgo, … | genLista→enum | DB04, video | Alta |
| productoInvima | invima, vencimiento | DocumentoSanitario(INVIMA) | numero, vigenciaHasta | Directo | DB14 | Alta |
| invBodegaProducto / invRotacionPro | CanExistencia, ExisMinima, CanPuntoPed | Existencia | cantidad, minimo, puntoPedido | Lectura para mock | DB14 | Media |
| comOrden | IdTercero, IdFormaPago, NumDiasPlazo, IdUbicacion, IndEstado | OrdenCompra | proveedorId, modalidadPago, plazoDias, sedeEntregaId, estado | Directo; estados Q-007 | DB04, DB12 | Media |
| comOrdenDet | CanOrden, CanRecibida, ValorU | OCItem | cantidad, cantidadRecibida, valorUnitario | Directo | DB04 | Alta |
| (sin equivalente) | — | DocumentoSanitario(UDI, FICHA), AvalTecnico, RFQ, Comparativo, EnvioOC, EventoTrazabilidad | — | Nuevo | DB14 | — |
| comRequisicion | FecVoBoJefe | Aprobacion | fecha (nivel Visto bueno) | hito→fila | DB16, DB18 | Media |
| comRequisicion | FecVoBoDir, FecAprDir, FecAprComer, FecVistoBuenoPresupuesto, FecPreRevision | Aprobacion | fecha (niveles adicionales) | hito→fila | DB16, DB18 | Baja (Q-027) |
| comRequisicion | FecTipoCompra | Requerimiento | tipoCompraId (fecha en Evento) | — | DB16 | Media |
| comRequisicion | FecAdjCoti, FecTabulacion | EventoTrazabilidad | cotización adjunta / comparativo | hito→evento | DB16 | Media |
| comRequisicion | EstSolicitud | Requerimiento | estado | semántica desconocida | DB17 | Baja (Q-005) |
| comRequisicionAdjunto | RutaAdjunto | VersionDocumento | blobRef | ruta→archivo, tipo OTRO, versión 1 | DB19 | Media |
