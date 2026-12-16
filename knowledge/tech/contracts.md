---
type: contracts
project_state: legacy
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/06-api/api-contracts.md
  - knowledge/sources/06-api/integration-boundaries.md
---

# Contratos e integraciones (índice)

Fuente de verdad: `knowledge/sources/06-api/`. Estado: **PROPUESTO**. El prototipo es solo navegador (D-002): cada contrato `API-0xx` es un método de servicio Angular con mismo request/response y errores `{code, message, details}` (códigos 400/422, 403, 404, 409); base de referencia `/api/v1/insumos`.

## Contratos (API-001..028)
| Grupo | IDs | Estado de implementación |
|---|---|---|
| Requerimiento: crear/editar/cancelar/enviar/listar | API-001..004 | implementado (TASK-004/008/009) |
| Stock y antecedentes | API-005 | mock implementado |
| Despacho | API-006 | IN-REVIEW (TASK-010) |
| Aprobaciones | API-007/008, API-027 | IN-REVIEW (TASK-011) |
| RFQ, cotización, cierre de ofertas | API-009..011 | pendiente (TASK-014) |
| Documentos sanitarios, aval | API-012/013 | pendiente (TASK-014) |
| Comparativo, adjudicación/sobrecosto | API-014/015 | pendiente (TASK-014) |
| Catalogación y proveedor | API-016/017 | pendiente (TASK-015) |
| OC: preparar, emitir (409 OC_DUPLICADA), PDF, reenviar | API-018..021 | pendiente (TASK-016) |
| Recepción | API-022 | pendiente (TASK-017) |
| Trazabilidad y expediente | API-023..026 | implementado (TASK-003/005/007) |
| Tipo de compra | API-028 | IN-REVIEW (TASK-013) |

## Límites de integración (resumen)
| Integración | En el prototipo |
|---|---|
| MSSQL legado | Solo lectura opcional (export puntual para semillas); **sin escritura** |
| Stock / antecedentes | Mock con semillas |
| Firma | Simulada (usuario + fecha + hash) |
| Correo (RFQ, OC) | Outbox mock con fallo inyectable |
| INVIMA / UDI | Verificación manual registrada / campo manual |
| Ventas Internas / homologación | Reemplazado por `ProductoSede` |
| PDF | Real (librería local) |
| Autenticación | Usuarios/roles semilla (ACT-01..06) |
