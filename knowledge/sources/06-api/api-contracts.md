# A24 — Contratos API (PROPUESTOS para el prototipo)
Base: `/api/v1/insumos`. **El prototipo es solo navegador (D-002):** las rutas son nombres de referencia; cada fila es un método de un servicio Angular (`RequerimientoService.enviar(id)`, etc.) que devuelve `Observable`/`Promise` con el mismo request/response y lanza errores con el mismo `code`; así el paso a HTTP es un cambio de adaptador. Backend objetivo Spring Boot (descripción del proyecto). Errores en formato `{ "code": "STRING", "message": "…", "details": {…} }`. Códigos: 400/422 validación, 403 rol, 404, 409 conflicto de estado/regla.

| ID | Nombre | Método | Ruta sugerida | Request | Response | Errores | Reglas | Feature |
|---|---|---|---|---|---|---|---|---|
| API-001 | Crear requerimiento | POST | /requerimientos | `{sedeId, ubicacionId, prioridadId, origen, justificacion, impactoClinico, item:{productoId?, descripcionNuevo?, presentacionId, cantidad, modalidadConsumo}}` | `201 {id, numero, estado:"BORRADOR"}` | 422 VALIDACION, 422 PRODUCTO_FUERA_ALCANCE | 001, 024 | 001 |
| API-002 | Editar / cancelar | PUT / POST | /requerimientos/{id}, /requerimientos/{id}/cancelar | igual a API-001 | 200 | 409 ESTADO_INVALIDO | — | 001 |
| API-003 | Enviar | POST | /requerimientos/{id}/enviar | — | `200 {estado, stock:{...}, ruta:"DESPACHO"\|"APROBACION"}` | 409, 503 STOCK_NO_DISPONIBLE | 001–003 | 001/002 |
| API-004 | Listar / detalle | GET | /requerimientos?estado&sede&q ; /requerimientos/{id} | — | paginado / detalle | 404 | — | 001 |
| API-005 | Stock y antecedentes | GET | /productos/{id}/stock?sedeId ; /productos/{id}/antecedentes | — | `[{bodegaId, existencia, minimo}]` ; `[{fecha, proveedor, valorUnitario, ocNumero}]` | 404 | 002 | 002/003 |
| API-006 | Despachar | POST | /requerimientos/{id}/despacho | `{bodegaId, cantidad}` | 200 | 409, 422 | 003 | 004 |
| API-007 | Aprobaciones pendientes | GET | /aprobaciones?pendientes=true | — | lista por rol | — | 004 | 005 |
| API-008 | Decidir aprobación | POST | /aprobaciones/{id}/decision | `{decision:"APROBAR"\|"RECHAZAR"\|"DEVOLVER", observacion}` | 200 `{estadoRequerimiento}` | 403 ROL, 409, 422 OBSERVACION_REQUERIDA | 004, 012 | 005/014 |
| API-009 | Enviar RFQ | POST | /requerimientos/{id}/rfq | `{proveedorIds:[...], fechaLimite}` | 201 `{rfqId}` | 409 RFQ_NO_HABILITADA, 409 TIPO_COMPRA_REQUERIDO | 005, 006 | 006 |
| API-010 | Registrar cotización | POST | /rfq/{id}/cotizaciones | `{proveedorId, valorUnitario, ivaPct, descuentos, formaPago, tiempoEntrega, garantia, validez}` | 201 | 422 PROVEEDOR_NO_INVITADO | 006 | 007 |
| API-011 | Cerrar ofertas | POST | /rfq/{id}/cerrar | — | 200 `{esNuevo, estado}` | 409 SIN_OFERTAS | 007 | 007/008 |
| API-012 | Documentos sanitarios | POST (multipart) | /requerimientos/{id}/documentos | `{tipo, numero?, vigenciaHasta?, archivo}` | 201 | 422 INVIMA_VENCIDO | 008 | 009 |
| API-013 | Aval técnico | POST | /requerimientos/{id}/aval | `{decision, observacion}` | 200 | 409 DOCUMENTACION_INCOMPLETA | 009 | 010 |
| API-014 | Comparativo | GET | /requerimientos/{id}/comparativo | — | `{ofertas:[{cotizacionId, total, ...}], sugeridaId}` | 409 | 010 | 011 |
| API-015 | Adjudicar / solicitar sobrecosto | POST | /requerimientos/{id}/adjudicacion | `{cotizacionId, justificacion?}` | 200 `{estado:"ADJUDICADO"\|"PENDIENTE_APROB_SOBRECOSTO"}` | 422 JUSTIFICACION_REQUERIDA | 010–012 | 012/013 |
| API-016 | Crear código | POST | /requerimientos/{id}/catalogacion | `{producto:{...}, sedes:[...]}` | 201 `{productoId, codigo}` | 409 CODIGO_DUPLICADO (con producto existente), 409 PRECONDICION | 013–015 | 015–017 |
| API-017 | Asociar proveedor | PUT | /productos/{id}/proveedores/{proveedorId} | — | 204 | — | 015 | 017 |
| API-018 | Preparar / actualizar OC | POST / PUT | /requerimientos/{id}/orden-compra ; /ordenes/{id} | `{sedeEntregaId, direccionEntrega, modalidadPago, plazoDias}` | OC borrador | 409 CODIGO_INACTIVO | 016, 017, 020 | 018/020 |
| API-019 | Emitir OC | POST | /ordenes/{id}/emitir | — | 202 `{estado:"OC_EMITIDA"}` | **409 OC_DUPLICADA `{ocPrevia:{numero, proveedor, cantidadPendiente, estado}}`** | 019 | 019 |
| API-020 | PDF | GET | /ordenes/{id}/pdf | — | application/pdf | 404 | 021 | 021 |
| API-021 | Reenviar | POST | /ordenes/{id}/reenviar | — | 202 | 409 | 021 | 022 |
| API-022 | Recepción | POST | /ordenes/{id}/recepciones | `{cantidad, lote, vencimiento}` | 201 `{estadoRequerimiento}` | 422 CANTIDAD_EXCEDE | 022 | 023/024 |
| API-023 | Trazabilidad | GET | /requerimientos/{numero}/trazabilidad | — | `{eventos:[...], documentos:{rfq, cotizaciones, oc, recepciones}}` | 404 | 023 | 025 |
| API-024 | Obtener expediente | GET | /requerimientos/{numero}/expediente | — | `{encabezado:{estado, etapa, actorPendiente:{rol, usuario}, desde}, eventos:[...], documentos:[{id, tipo, titulo, origen, versionVigente:{version, autor, fecha, tamano}}]}` | 404 | 025, 028 | 026 |
| API-025 | Cargar documento / nueva versión | POST | /expedientes/{id}/documentos[/{docId}/versiones] | `{tipo, titulo, archivo(Blob), comentario}` | 201 `{documentoId, version}` | 403 SIN_ACCION_VIGENTE, 422 ARCHIVO_NO_PERMITIDO (no PDF), 422 ARCHIVO_EXCEDE_TAMANO (> 10 MB), 507 ALMACENAMIENTO_LLENO | 026 | 026 |
| API-026 | Versiones / descargar | GET | /documentos/{id}/versiones ; /versiones/{id}/contenido | — | lista / Blob | 404 | 026 | 026 |
| API-027 | Configuración de niveles | GET/PUT | /config/niveles-aprobacion | `[{nivel, nombre, rol, menuId, activo, condicion}]` | 200 | 422 | 029 | 027 |
| API-028 | Asignar tipo de compra | POST | /requerimientos/{id}/tipo-compra | `{tipoCompraId}` | 200 | 409 ESTADO_INVALIDO | 030 | 028 |
