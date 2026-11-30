# A27 — Escenarios de prueba

| ID | Feature | Escenario | Precondición | Acción | Resultado esperado | Regla |
|---|---|---|---|---|---|---|
| TEST-001 | 001 | Registro válido | Usuario servicio | Crear y enviar con todos los campos | REQ-ID generado; estado ENVIADO | RULE-001 |
| TEST-002 | 001 | Campos faltantes | — | Enviar sin justificación | 422; sigue BORRADOR | RULE-001 |
| TEST-003 | 002/004 | Stock disponible | Existencia 50, pide 10 | Enviar; despachar | EN_DESPACHO → ATENDIDO; sin RFQ | RULE-003 |
| TEST-004 | 002 | Stock no disponible | Existencia 0 | Enviar | PENDIENTE_APROBACION; aprobaciones creadas | RULE-003 |
| TEST-005 | 002 | Stock parcial | Existencia 5, pide 10 | Enviar | PENDIENTE_APROBACION con existencia mostrada (PROPUESTO, Q-021) | RULE-003 |
| TEST-006 | 005 | Requerimiento aprobado | PENDIENTE | CDA y Gerencia aprueban | APROBADO | RULE-004 |
| TEST-007 | 005 | Rechazado | PENDIENTE | CDA rechaza con motivo | RECHAZADO | RULE-004 |
| TEST-008 | 005 | Sin aprobación / rol incorrecto | PENDIENTE | Usuario servicio intenta aprobar | 403 | RULE-004 |
| TEST-009 | 006 | RFQ sin aprobación | PENDIENTE_APROBACION | Crear RFQ | 409 RFQ_NO_HABILITADA | RULE-005 |
| TEST-010 | 006 | RFQ válida | APROBADO | Enviar a 3 proveedores | EN_COTIZACION; 3 correos en outbox | RULE-006 |
| TEST-011 | 007/008 | Insumo nuevo | Ítem sin producto | Cerrar ofertas | EN_VALIDACION_TECNICA | RULE-007 |
| TEST-012 | 007/008 | Insumo existente | Producto activo | Cerrar ofertas | EN_COMPARATIVO | RULE-007 |
| TEST-013 | 009 | Documentación incompleta | Nuevo riesgo IIB sin UDI | Continuar | 409 DOCUMENTACION_INCOMPLETA | RULE-008 |
| TEST-014 | 009 | INVIMA vencido | vigencia < hoy | Cargar | 422 INVIMA_VENCIDO | RULE-008 |
| TEST-015 | 010 | Aval técnico pendiente | Docs completos, sin aval | Adjudicar | 409 | RULE-009 |
| TEST-016 | 011/012 | Oferta de menor valor | 3 ofertas | Adjudicar sugerida | ADJUDICADO sin sobrecosto | RULE-010 |
| TEST-017 | 013 | Oferta con sobrecosto | 3 ofertas | Seleccionar no menor + justificación | PENDIENTE_APROB_SOBRECOSTO | RULE-011 |
| TEST-018 | 013 | Sobrecosto sin justificación | — | Seleccionar no menor sin texto | 422 JUSTIFICACION_REQUERIDA | RULE-011 |
| TEST-019 | 014 | Sobrecosto sin aprobación / rechazado | PENDIENTE_APROB_SOBRECOSTO | Intentar crear OC; Gerencia rechaza | 409; vuelve a EN_COMPARATIVO | RULE-012 |
| TEST-020 | 015 | Código nuevo | ADJUDICADO, nuevo | Crear código | Producto activo en 4 sedes; EN_ORDEN_COMPRA | RULE-013 |
| TEST-021 | 015 | Código existente / duplicado | Código ya existe | Crear con mismo código | 409 CODIGO_DUPLICADO con producto | RULE-014 |
| TEST-022 | 016 | Homologación | — | Crear con 2 sedes; forzar fallo en una | Rollback total | RULE-015 |
| TEST-023 | 017 | Asociación producto-proveedor | Producto existente sin proveedor | Continuar desde ADJUDICADO | Asociación creada; EN_ORDEN_COMPRA | RULE-015 |
| TEST-024 | 018 | OC sin código activo | Producto inactivo en sede | Generar OC | 409 CODIGO_INACTIVO | RULE-016 |
| TEST-025 | 018 | Herencia | — | Generar OC | REQ-ID, proveedor, valor, cantidad heredados | RULE-017 |
| TEST-026 | 019 | OC duplicada | OC abierta mismo producto | Emitir | 409 OC_DUPLICADA; modal muestra OC previa, proveedor, pendiente | RULE-019 |
| TEST-027 | 020 | Parametrización incompleta | — | Emitir sin modalidad de pago | 422 | RULE-020 |
| TEST-028 | 021/022 | Error de envío | Mock falla siempre | Emitir | 3 intentos; ERROR_ENVIO | RULE-021 |
| TEST-029 | 022 | Reintento de envío | ERROR_ENVIO, mock OK | Reenviar | OC_ENVIADA | RULE-021 |
| TEST-030 | 023 | Recepción parcial | OC 10 | Recibir 4 | RECEPCION_PARCIAL | RULE-022 |
| TEST-031 | 024 | Cierre | Recibido 4 | Recibir 6 | CERRADO | RULE-022 |
| TEST-032 | 025 | Trazabilidad | Flujo completo | Consultar REQ-ID | Timeline con todas las transiciones y documentos | RULE-023 |
| TEST-033 | 001 | Fuera de alcance | Producto medicamento | Seleccionar | 422 PRODUCTO_FUERA_ALCANCE | RULE-024 |
| TEST-034 | 003 | Antecedentes vacíos | Producto sin compras | Consultar | empty state | RULE-002 |
| TEST-035 | 026 | Expediente visible para todos | Requerimiento EN_COTIZACION | Abrir expediente con rol Servicio, CDA, Gerencia, Compras | Todos lo ven; solo Compras ve acción de carga | RULE-025 |
| TEST-036 | 026 | Actor pendiente | PENDIENTE_APROBACION nivel 2 | Abrir expediente | Muestra "Gerencia" y tiempo en etapa | RULE-028 |
| TEST-037 | 026 | Versionado | Ficha técnica v1 | Cargar nueva ficha | v2 vigente; v1 consultable; sin opción eliminar | RULE-026 |
| TEST-038 | 026 | Documentos automáticos | Flujo completo hasta CERRADO | Abrir expediente | Contiene formulario, aprobaciones, RFQ, cotizaciones, comparativo, OC PDF, envíos, recepción | RULE-027 |
| TEST-039 | 027 | Nivel adicional activo | Activar V.B Costos y Presupuesto | Aprobar niveles 1 y 2 | Sigue PENDIENTE_APROBACION hasta firma del nivel adicional | RULE-029 |
| TEST-040 | 028 | RFQ sin tipo de compra | APROBADO sin tipo | Enviar RFQ | 409 TIPO_COMPRA_REQUERIDO | RULE-030 |
| TEST-041 | 029 | Devolución y corrección | CDA devuelve con motivo | Solicitante corrige y reenvía desde Devueltas | ENVIADO; evento de devolución y reenvío en expediente | RULE-004 |
| TEST-042 | 030 | Informe consolidado | 3 requerimientos de 2 ubicaciones | Consolidado por ubicación | Totales correctos; CSV descargable | RULE-024 |
| TEST-043 | 005 | Misma bandeja por dos menús | Pendiente nivel 1 | Abrir Suministros›Visto bueno y Requisiciones›Visto Bueno | Muestran los mismos pendientes; aprobar en uno lo retira del otro | RULE-004 |
| TEST-044 | 026 | Adjunto inválido | Actor con acción vigente | Cargar (a) JPG, (b) PDF de 10,5 MB, (c) PDF de 9,8 MB | (a) 422 ARCHIVO_NO_PERMITIDO, (b) 422 ARCHIVO_EXCEDE_TAMANO, sin guardar; (c) versión creada | RULE-031 |
| TEST-045 | UI | Estado al cambiar de opción | Filtros aplicados y borrador a medio diligenciar | Ir a otra opción del menú y volver | Filtros y borrador restaurados | — |
| TEST-046 | UI | Deep link | URL `/suministros/<slug-crear-solicitud>` | Abrir en pestaña nueva | Se abre Crear solicitud | — |
