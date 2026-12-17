---
type: current-state
updated_at: 2026-12-16
---

# SAHIErp Prototipo — Knowledge

> What is true about this product right now.

## Purpose

Este repositorio aloja los prototipos de modernización del ERP SAHISmart (FCV) sobre el shell de pantalla única `sum_proto`. Hoy contiene dos módulos:

- **Compras y Suministros — Requerimiento de Insumos Médicos** (implementado, WI-001..WI-048): del requerimiento del servicio al cierre por recepción de la OC, con REQ-ID único y expediente documental. Sirve a Servicio solicitante, Bodega, CDA, Gerencia, Compras y Catalogación. Detalle: `business/business.md`, `product/product.md`.
- **Embargos y Retenciones Salariales** (en levantamiento): fuentes en `sources/embargos/source-inventory.md`; contexto de negocio y proceso actual en `business/embargos.md`. Las capas `product/` y `tech/` se consolidan a medida que se analizan los soportes.

## Architecture overview

Angular 22.2 standalone (signals, SSR) sobre el shell de pantalla única `sum_proto`; módulos en `src/modules/` (`sum`, `adm`, `apl`, `contr`) con una entrada pública `@sahi/<mod>` y librerías en `src/libs/`; servicios Angular con semillas + localStorage + IndexedDB; sin backend (D-002). Detalle: `tech/current-state.md`, `tech/codebase.md`.

## Key domains

Suministros: Requerimiento y despacho · Aprobaciones y Requisiciones · Gestión documental (expediente) · Cotización y aval · Catálogo · Orden de compra · Recepción. Ver `product/capabilities.md`.

## Active constraints

- Solo insumos médicos (tipo 3); tipos 99/100 excluidos (D-007).
- Nunca escribir en la BD legado; DBHub solo lectura (`tech/legacy.md`).
- Sin MDI (D-009); atajos de teclado y comandos sí, con ámbitos y catálogo `F1` (D-010); adjuntos solo PDF ≤ 10 MB (D-008).
- Valores PROPUESTO deben validarse antes de tratarse como requisito.

## Mapa de la base de conocimiento

| Capa | Ubicación |
|---|---|
| Business | `knowledge/business/` |
| Product | `knowledge/product/` (`product.md`, `capabilities.md`, `rules-and-states.md`) |
| Tech | `knowledge/tech/` (+ `decisions/decisions-log.md`) |
| Delivery | `knowledge/delivery/` (`roadmap.md`, `work-items/`, verificación y guion de demo) |
| Agentes y skills | `knowledge/agents/`, `knowledge/skills/` |

## Nota de migración

La base de conocimiento se reinició con Kaddo el 2026-12-16. Se conservaron las capas, las decisiones `D-001..D-019` y los Work Items de Suministros; se retiró el paquete de levantamiento previo (`knowledge/sources/`, documentos A01–A32). Las referencias a `knowledge/sources/…` que aún aparezcan en los documentos migrados apuntan a ese paquete, que sigue disponible en el historial de Git (`main`, commit `4165bdf`). Las fuentes de Embargos se registrarán de nuevo en `knowledge/sources/embargos/` con su propio `sources-map.md`.
