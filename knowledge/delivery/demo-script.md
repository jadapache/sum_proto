# Guion de demo multi-rol — Compras y Suministros

Recorrido reproducible del prototipo de punta a punta. Todo corre en el navegador (sin backend): los datos viven en `localStorage` e IndexedDB, los proveedores, el catálogo y los correos son simulados.

## Preparación

1. `npm start` y abrir `http://localhost:4200`.
2. **Restablecer datos de demo** (botón del encabezado) para partir de cero. Vuelve al rol *Servicio solicitante*.
3. El **selector de rol** del encabezado cambia de actor sin autenticación. Se usará en cada paso.
4. Buscar las pantallas con el buscador del encabezado (*Buscar en el sistema…*) por el nombre de la opción.
5. Tener a mano un **PDF pequeño cualquiera** (≤ 10 MB) para la ficha técnica del paso 6.

> El expediente de un requerimiento se abre haciendo clic en su REQ-ID desde cualquier bandeja o pantalla del proceso. El mensaje guía del expediente dice siempre qué sigue, a quién le toca y en qué opción del menú continuar.

## Recorrido A — Insumo nuevo, con sobrecosto (flujo completo hasta CERRADO)

| # | Rol | Opción del menú | Acción | Resultado esperado |
|---|---|---|---|---|
| 1 | Servicio solicitante | Suministros › Crear solicitud | Completar los campos obligatorios con un **insumo no codificado** (por descripción, p. ej. «Catéter de prueba»), cantidad 10. Enviar. | REQ-ID `REQ-AAAA-NNNNN`; queda **Pendiente** (firmas). |
| 2 | Especialista, Jefe del Servicio, Gerencia y Analista Junior de Calidad (en este orden) | Suministros › Aprobar solicitud | Con cada rol, abrir la solicitud → Aprobar. | Tras la cuarta firma queda `APROBADO`. |
| 3 | Profesional Junior de Compras | Suministros › Solicitudes por verificar | Con las cuatro firmas, inicia la validación de existencias/homólogo (ver paso siguiente). | La solicitud sigue `APROBADO` hasta verificarla. |
| 4 | Compras | Requisiciones › Tipo de Compra | Asignar un tipo de compra (catálogo provisional). | El tipo queda asignado; sin él la RFQ se bloquea (`TIPO_COMPRA_REQUERIDO`). |
| 5 | Compras | Suministros › Cotizaciones › **RFQ** | Elegir los 3 proveedores → Enviar RFQ. | `EN_COTIZACION`; 3 correos simulados. |
| 5b | Compras | Cotizaciones › **Ofertas** | Registrar una oferta por proveedor, p. ej. valor unitario 120, 100 y 110. Probar el proveedor «no invitado» (`PROVEEDOR_NO_INVITADO`) y **Cerrar ofertas** antes de registrar (`SIN_OFERTAS`). Luego Cerrar ofertas. | Insumo nuevo → `EN_VALIDACION_TECNICA`. |
| 6 | Analista de Códigos | Cotizaciones › **Validación técnica** | Riesgo IIB, registro INVIMA, vigencia futura, UDI, ficha técnica (el PDF), marcar la verificación manual → Guardar. Probar antes una vigencia vencida (`INVIMA_VENCIDO`) y sin UDI (`UDI_REQUERIDO`). | «Documentación completa». |
| 6b | Servicio solicitante | Cotizaciones › **Validación técnica** | Escribir una observación → Otorgar aval. | `EN_COMPARATIVO`. |
| 7 | Compras | Cotizaciones › **Comparativo** | Se sugiere la oferta de menor valor. Elegir **otra** (la de 120): exige justificación (`JUSTIFICACION_REQUERIDA`); escribirla → Solicitar aprobación de sobrecosto. | `PENDIENTE_APROB_SOBRECOSTO`. |
| 7b | Gerencia | Suministros › Aprobar solicitud › pestaña **Sobrecosto** | Ver el comparativo real, la diferencia y la justificación. Rechazar (vuelve a `EN_COMPARATIVO`) y repetir el paso 7; esta vez Aprobar. | `ADJUDICADO`. |
| 8 | Compras | Suministros › Actualiza productos | Continuar. | Insumo nuevo → `EN_CATALOGACION`. |
| 8b | Analista de Códigos | Actualiza productos | Crear código (p. ej. `INS-9100`, con código de barras). Probar `INS-0001` (`CODIGO_DUPLICADO`, muestra el producto existente). | Activo en HIC, ICV, IMAP y COM, asociado al proveedor adjudicado → `EN_ORDEN_COMPRA`. |
| 9 | Compras | Suministros › Orden de compra | Preparar OC (hereda REQ-ID, insumo, cantidad, proveedor y valor), elegir sede y modalidad de pago → Emitir. Probar emitir sin modalidad de pago. | `OC_EMITIDA`, número `OC-AAAA-NNNNN`. |
| 10 | Compras | Orden de compra › **Envío de órdenes de compra** | Activar **Simular fallo de envío** → Enviar: 3 intentos fallidos. Desactivar el fallo → Reenviar. | `ERROR_ENVIO` y luego `OC_ENVIADA`; PDF de la OC en el expediente. |
| 11 | Bodega/Almacén | Suministros › Transacciones de inventario › **Recepción** | Recibir 4 (lote y vencimiento futuro) → `RECEPCION_PARCIAL`. Intentar recibir más de lo pendiente (`CANTIDAD_EXCEDE`). Recibir las 6 restantes. | `CERRADO`. |
| 12 | Cualquiera | Abrir el expediente del REQ-ID | Revisar línea de tiempo, documentos (formulario, aprobaciones, RFQ, cotizaciones, ficha, INVIMA, aval, comparativo, justificación, código, OC, recepciones) y el mensaje de cierre. | Trazabilidad y expediente completos. |

## Recorrido B — Insumo existente y bloqueo por duplicidad

1. **Servicio solicitante**: crear una solicitud de *Sutura Vicryl 3-0* para la sede HIC (la existencia sembrada está en ICV) y enviarla → aprobación.
2. Repetir las cuatro firmas, tipo de compra, RFQ, oferta, cierre de ofertas (va directo a `EN_COMPARATIVO`, sin validación técnica) y adjudicar la oferta de menor valor.
3. **Compras**: Actualiza productos → Continuar (asocia el proveedor, `EN_ORDEN_COMPRA`).
4. **Compras**: Orden de compra → Preparar → Emitir con sede **HIC**: se muestra el **modal de OC duplicada** (`OC-DEMO-0150`, «Proveedor Demo C», 60 pendientes). Cambiar la sede de entrega a **ICV** y emitir.

## Recorrido C — Existencias o homólogo (sin cotización)

1. **Servicio solicitante**: solicitar un insumo (p. ej. *Guantes de nitrilo talla M*) y completar las cuatro firmas (Especialista, Jefe del Servicio, Gerencia y Analista Junior de Calidad) → Aprobado.
2. **Compras** y **Coord. de Planeación e Insumos Médicos**: validar existencias; Compras registra la confirmación del servicio (puede ser por WhatsApp, con nota) → cierra por existencias (Recibido). Para cotizar, además asigna el tipo de compra (Requisiciones) y elige «Cotizar»: la solicitud queda Verificada y solo entonces se envía la RFQ.
3. Si no hay existencia pero hay homólogo: validarlo igual y cerrar por homólogo → Orden de compra, con proveedor y valor definidos por Compras (sin cotización ni adjudicación) → Orden de Compra.

## Recorrido D — Cancelación (opcional)

- Con *Servicio solicitante*, cancelar con motivo antes de emitir la OC: la solicitud conserva su último estado y queda cerrada con la marca de cancelación. No existen devolución ni rechazo (D-011).
- Los **niveles de aprobación adicionales** existen en el modelo y están inactivos; no hay pantalla para activarlos, por lo que solo se demuestran con las pruebas automáticas (TEST-039).

## Informes

Con *Compras* o *Gerencia*: Requisiciones › Informes → Consolidado por Producto, por Ubicación, Requisiciones y Requisiciones Ampliado, con filtros y **Exportar CSV**. Con *Servicio solicitante* solo se ven las solicitudes de su ubicación.

## Qué mostrar para validar el prototipo

- **Trazabilidad**: cada paso deja un evento (REQ-ID, estado anterior/nuevo, usuario, fecha) en la línea de tiempo del expediente.
- **Expediente documental**: los documentos generados por el sistema son PDF, versionados y no se pueden eliminar.
- **Control por rol**: cada pantalla muestra «solo lectura» si el rol no es el que debe actuar; el expediente muestra el actor pendiente.
- **Persistencia**: cambiar de opción y volver conserva filtros y el formulario a medio diligenciar; **Actualizar** relee los datos.

## Limitaciones conocidas (prototipo)

- Sin backend ni autenticación; los proveedores, catálogos, correos y el envío de OC son simulados; el PDF no tiene valor legal.
- Decisiones propuestas pendientes de confirmar: mínimo de cotizaciones (Q-015), base de «menor valor» (Q-016), estados «abiertos» de OC (Q-007), modalidades de pago (Q-022), política de reintento (Q-019), recepción parcial sin cierre (Q-020), regla de codificación (Q-011), quién otorga el aval (Q-018) y comportamiento de UDI en riesgo IIA/I (Q-017).
- Los pasos de este guion se verificaron con los 265 tests automáticos y con recorridos por pantalla de cada etapa; el recorrido A completo en una sola sesión de navegador no se grabó.
- Trazabilidad de pruebas: `knowledge/delivery/test-traceability.md`.
