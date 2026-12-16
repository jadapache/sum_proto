---
type: legacy-reference
project_state: legacy
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/00-discovery/legacy-database-analysis.md
  - knowledge/sources/00-discovery/mssql-object-inventory.md
  - knowledge/sources/00-discovery/mssql-relationships.md
  - knowledge/sources/00-discovery/mssql-query-evidence.md
  - knowledge/sources/03-domain/legacy-data-mapping.md
---

# Referencia del sistema legado (SAHISmart / MSSQL)

> **Regla:** DBHub es exclusivamente de **lectura**. Prohibido INSERT, UPDATE, DELETE, MERGE, TRUNCATE, ALTER, DROP, CREATE y procedimientos con efectos secundarios. No repetir consultas masivas: reutilizar la evidencia existente (`EVIDENCE-DBxx` en `sources/00-discovery/mssql-query-evidence.md`). Si una consulta adicional es imprescindible: acotada y de solo lectura.

## Hechos (DB-CONFIRMED / DB-OBSERVED)
- Requerimiento = `comSolicitud` + `comSolicitudDet`; tipos en `comSolicitudTipo`. El tipo 45 era solo un candidato inferido; Q-004 se cerró con D-016: la clasificación es Insumo, Medicamento, Bien devolutivo o Reactivo.
- Aprobación por cantidades en el detalle (`CanSolicitud → … → CanEntregada`).
- `comSolicitudDet.IdOrden` vincula ítem→OC **sin FK**; sin RFQ ni comparativo formal; cotizaciones con proveedor como texto.
- No hay UDI, ficha técnica ni aval técnico en el modelo; multisede = una BD por UEN.
- Auditoría: triggers `trg_tabl_dato_*`; sin bitácora de transiciones.

## Inferencias (no tratar como hechos)
Semántica de `IndEstado` (SO, AP, AT, SA, SU, RE, AN) de cabecera y de `comOrden` (PL, PE, PC, CA, AN): Q-005; Q-007 cerrada con D-017 (duplicidad resuelta en WI-040), el mapeo de estados queda para la integración. Relación Det→Orden.

## Riesgos legacy
RISK-001 instancia productiva compartida · RISK-002 semántica de estados inferida · RISK-003 multi-BD por UEN · RISK-004 relaciones sin FK.

## Objetos no leídos
`comSolTipoUbic`, `comSolTipoUsu`, `invControlRecepcion`, `SumVwEntregasPendientes`, `SumVwOtrasSolicitudes`, cuerpos de triggers.
