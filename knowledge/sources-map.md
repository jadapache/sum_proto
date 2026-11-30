---
type: sources-map
generated_by: manual-consolidation
---

# Mapeo de fuentes originales → capas Kaddo

Las fuentes viven intactas en `knowledge/sources/` (copia verificada con `diff -rq` de la antigua carpeta `documental/`, 61 archivos). Acción: **Referenciar** = se enlaza sin duplicar; **Consolidar** = se resume en la capa Kaddo conservando la referencia; **Preservar** = se conserva como fuente de verdad; **Convertir** = se transforma en Work Items.

| Fuente original (`knowledge/sources/…`) | Capa Kaddo | Artefacto destino | Acción | Estado | Observaciones |
|---|---|---|---|---|---|
| `00-discovery/discovery-summary.md`, `manual-activities.md`, `video-observations.md`, `source-inventory.md` | Business | `business/business.md` | Consolidar | Hecho | Convención de evidencia preservada |
| `00-discovery/unknowns-and-questions.md` | Business / Delivery | `business/business.md` (abiertas) + `delivery/roadmap.md` | Referenciar | Hecho | Q-001..Q-032 sin duplicar |
| `00-discovery/decisions-log.md` | Tech | `tech/decisions/decisions-log.md` | Consolidar | Hecho | D-001..D-009 |
| `00-discovery/legacy-*`, `mssql-*` | Tech | `tech/legacy.md` | Referenciar | Hecho | Sin nuevas consultas a DBHub |
| `01-process/process-as-is.md`, `actors-and-responsibilities.md` | Business | `business/business.md` | Consolidar | Hecho | Detalle AS-01..AS-14 en fuente |
| `01-process/process-to-be.md`, `process-gap-analysis.md` | Product | `product/product.md` | Consolidar | Hecho | |
| `02-rules/business-rules.md`, `state-machine.md`, `workflow-transitions.md` | Product | `product/rules-and-states.md` | Consolidar (índice) | Hecho | Detalle en fuente |
| `03-domain/domain-model.md`, `data-dictionary.md` | Tech | `tech/domain.md` | Consolidar (índice) | Hecho | |
| `03-domain/legacy-data-mapping.md` | Tech | `tech/legacy.md` | Referenciar | Hecho | |
| `04-ui/angular-ui-inventory.md` | Tech | `tech/current-state.md`, `tech/codebase.md` | Consolidar | Hecho | |
| `04-ui/ui-functional-spec.md`, `ui-process-mapping.md` | Product/Tech | Work Items (Context) | Referenciar | Hecho | |
| `05-features/**` (30 FEATURE) | Product | `product/capabilities.md`, Work Items | Referenciar | Hecho | |
| `06-api/api-contracts.md`, `integration-boundaries.md` | Tech | `tech/contracts.md` | Consolidar (índice) | Hecho | |
| `07-testing/*` | Delivery | Work Items (Validation / AC) | Referenciar | Hecho | |
| `08-prototype/prototype-scope.md` | Product | `product/product.md` | Consolidar | Hecho | |
| `09-implementation/implementation-roadmap.md` | Delivery | `delivery/roadmap.md` | Preservar | Hecho | Fases F0–F11 → RM-000..RM-011 |
| `09-implementation/implementation-tasks.md` | Delivery | `delivery/work-items/draft/` | Convertir | Parcial | 12 WI para tareas pendientes (ver transition-report) |
| `09-implementation/implementation-progress.md` | Delivery | `delivery/roadmap.md`, `product/capabilities.md` | Consolidar | Hecho | Estado DONE/IN-REVIEW |
| `09-implementation/agent-context-package.md` | Todas | `knowledge.md`, `.kaddo/context-pack.md` | Adaptar | Hecho | Rangos desactualizados documentados |
| `evidence/**` (frames, flujograma, referencias) | Business | `business/business.md` (referencias) | Preservar | Hecho | Binarios intactos |
| `README.md` (paquete SDD) | — | — | Preservar | Hecho | Describe el paquete original |
