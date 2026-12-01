---
type: decisions
project_state: pre-ai
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/00-discovery/decisions-log.md
---

# Decisiones vigentes (D-001..D-010)

Todas decididas el 2026-11-30 por Daniel (FCV). Fuente: `knowledge/sources/00-discovery/decisions-log.md`. Estado de cada una: **confirmada** (decisión humana explícita).

| ID | Decisión | Impacto |
|---|---|---|
| D-001 | Pantallas del proceso se construyen dentro del shell existente, en `modules/sum-mod` y `modules/req-mod` | UI, backlog |
| D-002 | Prototipo solo navegador: servicios Angular con semillas + almacenamiento local; sin backend | API, persistencia |
| D-003 | Registro del requerimiento en Suministros (`mnu_sum_proc_soli_soli`) | UI, FEATURE-001 |
| D-004 | Módulo web Requisiciones (`req`) se replica e incorpora en el mismo prototipo | UI, FEATURE-027..030 |
| D-005 | Visto bueno = Profesional Junior CDA; Aprobar solicitud = Gerencia | RULE-004, ACT-03/04 |
| D-006 | Gestión documental: expediente por requerimiento visible a todos los actores | FEATURE-026, RULE-025..028 |
| D-007 | Requisiciones aplica solo a insumos médicos; tipos 99/100 y requisiciones generales excluidos | Alcance |
| D-008 | Adjuntos solo PDF ≤ 10 MB | RULE-031 |
| D-009 | Base oficial `sum_proto` (commit 069e0ef): pantalla única, sin MDI; `SumPrototype` descartado. **Enmendada por D-010:** ya no excluye comandos y atajos | UI, tasks |
| D-010 | 2026-12-01 (Daniel, FCV): se reimplementan **atajos de teclado y comandos** para el piloto (`@tanstack/angular-hotkeys`), con tres ámbitos (transversal, módulo activo, pantalla activa) y catálogo `F1`. Sigue sin MDI (`Alt+W`/`Alt+T` de ventanas no aplican). Q-032 aprobada para modificar el shell (cambio mínimo). `Ctrl+T` (Transacciones de inventario) solo en la aplicación instalada (PWA); en pestaña, `Alt+T`. Ver WI-013 y `knowledge/sources/Rev Comandos/RevComandos.md` | UI, shell, PWA |

Decisiones pendientes: Q-004, Q-007, Q-016 (P0), Q-027, Q-028, Q-031 (Q-032 aprobada con D-010). Ver `knowledge/business/business.md` y `knowledge/delivery/roadmap.md`.
