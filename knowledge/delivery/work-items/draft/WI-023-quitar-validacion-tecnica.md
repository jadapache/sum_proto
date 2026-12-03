# WI-023 — Retirar la validación técnica del flujo

**Decisión:** al cotizar, la solicitud ya fue firmada por el Especialista (D-014), por lo que no se repite una validación técnica.

## Cambios
- Se elimina la etapa `EN_VALIDACION_TECNICA`, las transiciones TR-11 y TR-13 y el evento `otorgarAval`.
- TR-12: con al menos una oferta, `cerrarRecepcionOfertas` pasa siempre a `EN_COMPARATIVO` (insumo nuevo o existente).
- Se elimina la pestaña «Validación técnica» de Cotizaciones y el aval técnico (`ValidacionTecnicaService`, `AVAL_TECNICO`).
- Los **soportes sanitarios se conservan** como requisito para crear el código de producto (RULE-008/013): ficha técnica, INVIMA vigente y verificado, nivel de riesgo y UDI si IIB/III. Pasan a `DocumentacionSanitariaService` y se cargan en Actualiza productos, en la tarjeta «En catalogación» del insumo nuevo. Se conservan el campo y la columna «Riesgo».
- Los datos guardados con la etapa antigua se migran a `EN_COMPARATIVO`.
