# Registro de decisiones

| ID | Fecha | Decisión | Responde a | Decidido por | Impacto en artefactos |
|---|---|---|---|---|---|
| D-001 | 2026-11-30 | Las pantallas del proceso **se construyen dentro del marco existente** (shell de la base vigente; ver D-009) en `modules/sum-mod` y `modules/req-mod` | Q-023 | Daniel (FCV) | A21–A23, A31 |
| D-002 | 2026-11-30 | Prototipo **solo en navegador**: servicios Angular con semillas + almacenamiento local; sin backend | Q-024 | Daniel (FCV) | A24, A25, A29, A31 (se elimina tarea Spring Boot) |
| D-003 | 2026-11-30 | El registro del requerimiento de insumos va en **Suministros** (`mnu_sum_proc_soli_soli`) | Q-025 | Daniel (FCV) | A23, FEATURE-001 |
| D-004 | 2026-11-30 | El **módulo web de Requisiciones** (`req`) se replica e incorpora en el mismo prototipo | Q-025 | Daniel (FCV) | A03, A12, A21–A23, FEATURE-027..030 |
| D-005 | 2026-11-30 | Visto bueno (`mnu_sum_proc_soli_vsol`) = firma **Profesional Junior CDA**; Aprobar solicitud (`mnu_sum_proc_soli_asol`) = **Gerencia** | Q-026 | Daniel (FCV) | RULE-004, A14, FEATURE-005 |
| D-006 | 2026-11-30 | Se incorpora **gestión documental**: expediente por requerimiento que todos los actores pueden consultar en cualquier momento, con estado del documento | Nuevo requisito | Daniel (FCV) | FEATURE-026, RULE-025..028, DATA-021..023 |

| D-007 | 2026-11-30 | Se **confirma** la interpretación de D-004: pantallas y etapas de Requisiciones aplicadas solo a insumos médicos; Bienes Devolutivos (99), Activos Fijos (100) y requisiciones generales quedan excluidos | Q-029 | Daniel (FCV) | A29, A32 |
| D-008 | 2026-11-30 | Adjuntos del expediente: **solo PDF, máximo 10 MB por archivo** (evitar sobrecarga) | Q-030 | Daniel (FCV) | RULE-031, FEATURE-026, A19, A25, TEST-044 |
| D-009 | 2026-11-30 | La base de código oficial es **`sum_proto`** (commit 069e0ef): shell de pantalla única, **sin ventanas MDI ni manejo de comandos/atajos**. Se descarta `SumPrototype` como referencia | Nueva entrega | Daniel (FCV) | A21–A23, FEATURE-026, A28, A30–A32 |

## Interpretación aplicada (confirmada — D-007)
El módulo `req` del legado hoy se usa para **Requisición de Bienes Devolutivos (tipo 99) y Activos Fijos (tipo 100)** (EVIDENCE-DB17), no para insumos. Se interpreta D-004 como: replicar sus **pantallas y su flujo de etapas** dentro del prototipo y aplicarlos al requerimiento de insumos médicos. Los tipos 99/100 (y demás requisiciones generales) **siguen excluidos** como contenido. Ambos menús (Suministros y Requisiciones) operan sobre el **mismo requerimiento y el mismo REQ-ID**; no se crean dos flujos paralelos.
