# A05 — Actividades manuales

| ID | Descripción | Actor | Sistema | Info requerida | Info generada | Problema actual | Reproceso | Riesgo | Automatización propuesta | Prioridad |
|---|---|---|---|---|---|---|---|---|---|---|
| MAN-01 | Solicitud de creación de código por correo con adjuntos | Auxiliar de Compras | Zimbra | Cotización, ficha técnica, RSF, servicio, paciente | Correo | Sin ID único ni estado; seguimiento en bandeja | Reenvíos/aclaraciones | Pérdida de trazabilidad; datos de paciente por correo | Solicitud de código como etapa del requerimiento con ID único (FEATURE-015) | P0 |
| MAN-02 | Revisión manual de ficha técnica y registro sanitario en PDF | Analista de Códigos | Visor PDF | PDFs | Datos transcritos | Lectura y transcripción | Sí | Errores de digitación | Carga documental estructurada (FEATURE-009) | P1 |
| MAN-03 | Consulta INVIMA web con captcha | Analista de Códigos | Portal INVIMA | N° registro | Vigencia, expediente | Manual, sin registro de evidencia | — | Registro vencido no detectado | Registro de verificación con fecha/usuario; integración real fuera de alcance (mock) | P1 |
| MAN-04 | Registro en Google Sheet de nuevos códigos | Analista de Códigos | Google Sheets | Todos los datos del producto | Fila | Doble maestro; >4.000 filas | Doble captura | Inconsistencia con ERP, sin control de acceso fino | Eliminar: el catálogo del ERP es el único maestro (FEATURE-015) | P0 |
| MAN-05 | Creación de producto en Ventas Internas por BD | Analista de Códigos | Ventas Internas | Datos del producto | Producto en N BDs | App externa, HTTP sin TLS, modo IE | Repetir por UEN; error Codbar | Seguridad y calidad de dato | Creación única + activación multisede (FEATURE-015/016) | P0 |
| MAN-06 | Copiar código a Cod Legal y Cod IAC | Analista | Ventas Internas | Código | — | Tecleo repetido | Sí | Inconsistencia | Derivar automáticamente (PROPUESTO, validar Q-011) | P2 |
| MAN-07 | Homologación BD a BD | Analista | Ventas Internas | Códigos origen/destino | Homologación | Una operación por par de BDs | Sí | Sedes sin código | Homologación automática multisede (FEATURE-016) | P0 |
| MAN-08 | Configuración de precio de venta interna | Analista | Ventas Internas | Precio, utilidad, bodega | Precio | Manual | — | — | Fuera de alcance prototipo (venta interna se elimina según SRC-001) — Q-012 | P2 |
| MAN-09 | Verificación en SAHI de que el código quedó creado | Analista | SAHI VB6 | Código | — | Verificación manual | Sí | — | Confirmación transaccional en una sola operación | P1 |
| MAN-10 | Gestión de proveedor no relacionado en SAHI | Compras / Códigos | Correo | Proveedor | — | "Proveedor no relacionado en la lista de proveedores SAHI" | Sí | Bloqueo de OC | Asociación producto-proveedor en el mismo registro (FEATURE-017) | P0 |
| MAN-11 | Diligenciamiento del formato R-DCS 101-01 (documentado) | Servicio solicitante | Formato | Insumo, cantidad, justificación | Formato | Formato fuera de línea (DOCUMENTADO SRC-001) | — | — | Formulario web nativo (FEATURE-001) | P0 |
| MAN-12 | Firmas de aprobación (CDA/Gerencia) | Prof. Junior CDA, Gerencia | No observado | — | — | DOCUMENTADO como a reemplazar por workflow | — | — | FEATURE-005 | P0 |
| MAN-13 | Cuadro comparativo de cotizaciones | Compras | No observado (probable Excel) | Cotizaciones | Comparativo | INFERIDO | — | — | FEATURE-011 | P1 |
