# A17 — Transiciones

| ID | Origen | Evento | Condición | Acción | Destino | Actor |
|---|---|---|---|---|---|---|
| TR-01 | BORRADOR | enviar | RULE-001, RULE-024 | Registrar evento; disparar validación de stock | ENVIADO | ACT-01 |
| TR-02 | BORRADOR | cancelar | — | — | CANCELADO | ACT-01 |
| TR-03 | ENVIADO | stockEvaluado | existencia ≥ cantidad | Reservar/indicar bodega | EN_DESPACHO | ACT-08 |
| TR-04 | ENVIADO | stockEvaluado | existencia < cantidad | Crear tareas de firma | PENDIENTE_APROBACION | ACT-08 |
| TR-05 | EN_DESPACHO | despachar | cantidad despachada = solicitada | — | ATENDIDO | ACT-02 |
| TR-06 | PENDIENTE_APROBACION | aprobar | nivel < último | Avanzar nivel | PENDIENTE_APROBACION | ACT-03 |
| TR-07 | PENDIENTE_APROBACION | aprobar | último nivel | Fecha aprobación | APROBADO | ACT-04 |
| TR-08 | PENDIENTE_APROBACION | rechazar | motivo obligatorio | — | RECHAZADO | ACT-03/04 |
| TR-09 | PENDIENTE_APROBACION | devolver | observación obligatoria | Reiniciar firmas; marcar `devuelto` | BORRADOR | ACT-03/04/09 |
| TR-10a | APROBADO | asignarTipoCompra | catálogo (Q-031) | Registrar tipo | APROBADO | ACT-05 |
| TR-10 | APROBADO | enviarRFQ | RULE-005, RULE-006, RULE-030 | Envío RFQ (mock) | EN_COTIZACION | ACT-05 |
| TR-11 | EN_COTIZACION | cerrarRecepcionOfertas | ≥1 oferta; insumo nuevo | — | EN_VALIDACION_TECNICA | ACT-05 |
| TR-12 | EN_COTIZACION | cerrarRecepcionOfertas | ≥1 oferta; insumo existente | Calcular comparativo | EN_COMPARATIVO | ACT-05 |
| TR-13 | EN_VALIDACION_TECNICA | otorgarAval | RULE-008 completo | Calcular comparativo | EN_COMPARATIVO | ACT-01 |
| TR-14 | EN_COMPARATIVO | adjudicar | selección = menor valor | — | ADJUDICADO | ACT-05 |
| TR-15 | EN_COMPARATIVO | solicitarSobrecosto | selección ≠ menor; justificación | — | PENDIENTE_APROB_SOBRECOSTO | ACT-05 |
| TR-16 | PENDIENTE_APROB_SOBRECOSTO | aprobarSobrecosto | — | Adjudicar oferta seleccionada | ADJUDICADO | ACT-04 |
| TR-17 | PENDIENTE_APROB_SOBRECOSTO | rechazarSobrecosto | motivo | — | EN_COMPARATIVO | ACT-04 |
| TR-18 | ADJUDICADO | continuar | insumo sin código activo | Crear solicitud de código | EN_CATALOGACION | ACT-08 |
| TR-19 | ADJUDICADO | continuar | código activo existente | Asociar proveedor si falta | EN_ORDEN_COMPRA | ACT-08 |
| TR-20 | EN_CATALOGACION | completarCatalogacion | RULE-013..015 | — | EN_ORDEN_COMPRA | ACT-06 |
| TR-21 | EN_ORDEN_COMPRA | emitirOC | RULE-016, 019, 020 | Generar OC + PDF; encolar envío | OC_EMITIDA | ACT-05 |
| TR-22 | OC_EMITIDA | envioExitoso | — | — | OC_ENVIADA | ACT-08 |
| TR-23 | OC_EMITIDA | envioFallido | intentos = máx | Notificar | ERROR_ENVIO | ACT-08 |
| TR-24 | ERROR_ENVIO | reenviar | — | Reiniciar intentos | OC_EMITIDA | ACT-05 |
| TR-25 | OC_ENVIADA / RECEPCION_PARCIAL | recibir | acumulado < cantidad OC | — | RECEPCION_PARCIAL | ACT-02 |
| TR-26 | OC_ENVIADA / RECEPCION_PARCIAL | recibir | acumulado = cantidad OC | Cerrar | CERRADO | ACT-02 |

Toda transición dispara además RULE-027 (documento/registro al expediente) y actualiza el actor pendiente (RULE-028).
