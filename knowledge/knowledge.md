---
type: current-state
updated_at: 2026-11-30
---

# sum_prop — Knowledge

> What is true about this product right now.

## Purpose

Prototipo de modernización del módulo **Compras y Suministros — Requerimiento de Insumos Médicos** del ERP SAHISmart (FCV): del requerimiento del servicio al cierre por recepción de la OC, con REQ-ID único y expediente documental. Sirve a Servicio solicitante, Bodega, CDA, Gerencia, Compras y Catalogación. Detalle: `business/business.md`, `product/product.md`.

## Architecture overview

Angular 22.2 standalone (signals, SSR) sobre el shell de pantalla única `sum_proto`; módulos `sum-mod` y `req-mod`; servicios Angular con semillas + localStorage + IndexedDB; sin backend (D-002). Detalle: `tech/current-state.md`, `tech/codebase.md`.

## Key domains

Requerimiento y despacho · Aprobaciones y Requisiciones · Gestión documental (expediente) · Cotización y aval · Catálogo · Orden de compra · Recepción. Ver `product/capabilities.md`.

## Active constraints

- Solo insumos médicos (tipo 3); tipos 99/100 excluidos (D-007).
- Nunca escribir en la BD legado; DBHub solo lectura (`tech/legacy.md`).
- Sin MDI (D-009); atajos de teclado y comandos sí, con ámbitos y catálogo `F1` (D-010); adjuntos solo PDF ≤ 10 MB (D-008).
- Valores PROPUESTO deben validarse antes de tratarse como requisito.

## Mapa de la base de conocimiento

| Capa | Ubicación |
|---|---|
| Business | `knowledge/business/` |
| Product | `knowledge/product/` |
| Tech | `knowledge/tech/` (+ `decisions/`) |
| Delivery | `knowledge/delivery/` (`roadmap.md`, `work-items/`, `transition-report.md`) |
| Fuentes originales | `knowledge/sources/` (levantamiento SDD A01–A32 + evidencia; **no modificar**) |
| Mapeo fuente → Kaddo | `knowledge/sources-map.md` |
