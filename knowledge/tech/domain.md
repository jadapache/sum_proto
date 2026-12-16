---
type: domain
project_state: legacy
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/03-domain/domain-model.md
  - knowledge/sources/03-domain/data-dictionary.md
---

# Dominio y datos (índice)

Fuente de verdad: `knowledge/sources/03-domain/` (modelo ER, diccionario de datos). Estado: **PROPUESTO** (el modelo legado es evidencia, no plantilla).

Decisiones de modelado: aprobación como entidad (no columnas `Can*`), proveedor por FK en cotización, bitácora append-only, 1 ítem por requerimiento (PROPUESTO).

| ID | Entidad | Tipo | Origen legado |
|---|---|---|---|
| DATA-001/002 | Requerimiento / RequerimientoItem (REQ-AAAA-NNNNN) | Transaccional | comSolicitud / comSolicitudDet |
| DATA-003 | Aprobacion (REQUERIMIENTO / SOBRECOSTO) | Transaccional | Can*/IndAprobado/ObsGerencia |
| DATA-004 | EventoTrazabilidad (append-only) | Histórico | Nuevo |
| DATA-005 | Despacho | Transaccional | invMovimiento |
| DATA-006..009 | RFQ/RFQProveedor, Cotizacion, Comparativo, Sobrecosto | Transaccional | ComSolicitudCotizacion (parcial) |
| DATA-010..013 | Producto, DocumentoSanitario, ProductoSede, ProductoProveedor | Maestro | proProducto, productoInvima |
| DATA-014/015 | AvalTecnico, SolicitudCodigo | Transaccional | Nuevo / correo (MAN-01) |
| DATA-016..018 | OrdenCompra/OCItem, EnvioOC, Recepcion | Transaccional | comOrden/Det, invMovimiento |
| DATA-019/020 | Catálogos (Sede, Bodega, Ubicación, Proveedor, Prioridad), Existencia (mock) | Catálogo/Mock | genUbicacion, genBodega, genTercero |
| DATA-021..022 | Expediente, DocumentoExpediente/VersionDocumento | Transaccional | comRequisicionAdjunto (precedente) |
| DATA-023/024 | NivelAprobacionConfig, TipoCompra (provisional) | Catálogo | comRequisicion (hitos), FecTipoCompra |

Mapeo de estados legado ↔ prototipo (INFERIDO): `knowledge/sources/03-domain/legacy-data-mapping.md`. Implementación actual de modelos: `src/app/modules/sum-mod/models/`.
