# A29 — Alcance del prototipo (PROPUESTO — requiere aprobación GATE 3)

| Funcionalidad | Implementación | Mock | Fuera de alcance | Justificación |
|---|---|---|---|---|
| UI Angular existente | ✔ reutilizar shell de pantalla única (`sum_proto`), menú, búsqueda, slugs y patrones UI-007/UI-008 | | Ventanas MDI, atajos de teclado, comandos | D-009 |
| Pantallas del proceso | ✔ **construir** en `modules/sum-mod` (8) y `modules/req-mod` (6) | | Rediseño visual | D-001, D-004 |
| Módulo Requisiciones | ✔ pantallas y etapas aplicadas a insumos | | Tipos 99/100 y requisiciones generales; contraseña | D-004, D-007 |
| Gestión documental (expediente) | ✔ | | Firma electrónica de documentos, OCR, retención legal | D-006 |
| Persistencia | ✔ servicios front + localStorage + IndexedDB (D-002) | | Backend, escritura en legado | RISK-001, RISK-009 |
| Stock | | ✔ semillas | Integración real | Sin API; multi-BD |
| Antecedentes | | ✔ semillas | | — |
| Firmas | ✔ workflow | ✔ firma simulada | Firma digital certificada | Sin proveedor |
| RFQ | ✔ registro | ✔ envío correo | Portal de proveedores | — |
| Proveedores | ✔ catálogo semilla | | Alta de proveedores | — |
| Cotizaciones | ✔ registro manual | | Respuesta electrónica del proveedor | — |
| INVIMA | ✔ campos + verificación manual registrada | | Consulta automática | Captcha |
| UDI | ✔ campo obligatorio condicional | | Validación GUDID | — |
| Aval técnico | ✔ | | | — |
| Comparativo | ✔ | | | — |
| Adjudicación / sobrecosto | ✔ | | | — |
| Catalogación | ✔ en BD del prototipo | | Sincronización con BDs UEN, precio venta interna (Q-012) | — |
| Homologación | ✔ ProductoSede | ✔ (simula multi-BD) | | — |
| Producto-proveedor | ✔ | | | — |
| OC | ✔ | | Legalización contable | — |
| PDF | ✔ | | | — |
| Correo | | ✔ outbox + fallo inyectable | SMTP real | — |
| Recepción | ✔ simplificada | ✔ movimiento de inventario | Lotes/series completos | — |
| Auditoría | ✔ EventoTrazabilidad | | | — |
| Ítems por requerimiento | 1 ítem (PROPUESTO) | | Multi-ítem | Simplifica estados; validar con funcional |
