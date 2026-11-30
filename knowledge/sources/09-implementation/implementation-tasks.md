# A31 — Tareas de implementación (revisión 3)
Rutas relativas a `sum_proto/src/app/` (D-009). Estimación en puntos (1 = ½ día), juicio experto. Responsable: FE (Angular), QA.

| ID | Título | Tipo | Prior. | Depende | Referencias | Feature | Reglas | Criterio de aceptación | Est. (incert.) | Riesgo | Resp. | Estado |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| TASK-000 | Resolver o aceptar Q-004, Q-007, Q-016 (Q-029 y Q-030 resueltas) | Gestión | P0 | — | A06, decisions-log | — | — | Decisiones registradas | — | Alto | PO | Pendiente |
| TASK-001 | Crear `modules/sum-mod` y `modules/req-mod` con `SUM_MOD_FORMS` y `REQ_MOD_FORMS`; agregarlos a `APP_FORMS` en `core/shell/form-registry.ts` | FE | P0 | — | A21, A23 | — | — | Las opciones de A23 abren su componente en el área de trabajo; deep link por slug OK (TEST-046) | 1 (baja) | Bajo | FE | DONE (2026-11-30) |
| TASK-002 | Modelos TS (A18/A19 incl. DATA-021..024) y enums A16 | FE | P0 | 001 | A16, A18, A19 | — | — | Compila strict | 2 (baja) | Bajo | FE | IN-PROGRESS (modelos núcleo hechos; resto con su slice) |
| TASK-003 | `RequerimientoStateMachine` (TR-01..26, TR-10a, niveles configurables) + `TrazabilidadService` | FE lógica | P0 | 002 | A16, A17 | 005, 025 | 004, 023, 029 | Spec Vitest de todas las transiciones | 4 (media) | Medio | FE | DONE (2026-11-30) |
| TASK-004 | Servicios locales con semillas (Requerimiento, Inventario, Aprobación+NivelConfig, Cotización, Catálogo, OrdenCompra, Correo outbox, Usuario/rol) seguros para SSR; "Restablecer demo" | FE | P0 | 003 | A24, A25 | todas | 024 | Métodos = A24; errores con `code` | 5 (media) | Medio | FE | IN-PROGRESS |
| TASK-005 | `DocumentoStorage` sobre IndexedDB (binarios) + `ExpedienteService` (RULE-025..028) + validación PDF ≤ 10 MB (RULE-031) | FE | P0 | 004 | A19, FEATURE-026 | 026 | 025–028, 031 | TEST-036, 037, 044 a nivel servicio | 3 (media) | Medio (RISK-009) | FE | DONE (2026-11-30) |
| TASK-006 | Selector de usuario/rol simulado en el shell (sin modificar su lógica: componente en barra o Inicio) | FE | P0 | 004 | A14 | 005, 026 | 025 | Cambiar rol cambia bandejas y acciones | 1 (media) | Bajo | FE | IN-REVIEW (selector listo; "cambia bandejas" se verifica con TASK-009/011) |
| TASK-007 | `ExpedienteDrawerComponent` (encabezado de estado, timeline, documentos, versiones, visor PDF) + `RequerimientoContextService` (REQ-ID seleccionado, estado de filtros/borradores por pantalla) | FE | P0 | 005 | A22 UI-L-13 | 026 | 025–028 | TEST-035..038, 045 | 5 (media) | Medio | FE | IN-REVIEW (tests OK; falta verificación visual) |
| TASK-008 | `CrearSolicitudComponent` (sum + req csl) + `StockPanelComponent` + modo corrección | FE | P0 | 004 | UI-L-02/03 | 001–003 | 001–003, 024 | TEST-001..005, 033, 034 | 4 (media) | Medio | FE | IN-REVIEW (tests OK + autoguardado A22; falta verificación visual en navegador) |
| TASK-009 | `ConsultaSolicitudesComponent` + `MisSolicitudesComponent` | FE | P0 | 007, 008 | UI-L-01, A23 req | 025, 026 | 028 | Filtro "pendientes de mi acción"; abre expediente | 3 (baja) | Bajo | FE | IN-REVIEW (tests OK; falta verificación visual) |
| TASK-010 | `DespachoRecepcionComponent` pestaña Despacho | FE | P1 | 008 | UI-L-04 | 004 | 003 | TEST-003 | 2 (media) | Bajo | FE | IN-REVIEW (tests OK; falta verificación visual) |
| TASK-011 | `AprobacionesComponent` (nivel 1/2/adicionales; registrado en vsol, asol, req vob/apr/pap/vod/apd/vibo) + pestaña Sobrecosto | FE | P0 | 006, 008 | UI-L-05, A23 | 005, 014, 027 | 004, 012, 029 | TEST-006..008, 019, 039, 043 | 4 (media) | Medio | FE | IN-REVIEW (tests OK; falta verificación visual; ver notas) |
| TASK-012 | `SolicitudesDevueltasComponent` | FE | P1 | 011 | A23 req | 029 | 004 | TEST-041 | 1 (baja) | Bajo | FE | IN-REVIEW (tests OK; falta verificación visual) |
| TASK-013 | `TipoCompraComponent` (catálogo provisional) | FE | P1 | 011 | A23 req | 028 | 030 | TEST-040 | 1 (media, Q-031) | Bajo | FE | IN-REVIEW (tests OK; falta verificación visual) |
| TASK-014 | `CotizacionesComponent`: RFQ, Ofertas, Validación técnica, Comparativo/Tabulación (registrado también en mnu_req_proc_tab) | FE | P0 | 013, 007 | UI-L-06..09 | 006–013 | 005–011 | TEST-009..018 | 7 (alta, Q-016) | Alto | FE | Pendiente |
| TASK-015 | `ActualizaProductosComponent` | FE | P0 | 014 | A03 UI-L05, UI-L-10 | 015–017 | 013–015 | TEST-020..023 | 4 (media) | Medio | FE | Pendiente |
| TASK-016 | `OrdenCompraComponent` + modal duplicidad + PDF cliente + envío simulado con reintentos | FE | P0 | 015 | UI-L-11 | 018–022 | 016–021 | TEST-024..029 | 6 (alta, Q-007) | Alto | FE | Pendiente |
| TASK-017 | Pestaña Recepción y cierre | FE | P0 | 016 | UI-L-12 | 023, 024 | 022 | TEST-030, 031 | 2 (baja) | Bajo | FE | Pendiente |
| TASK-018 | `InformesRequisicionesComponent` (4 variantes, CSV) | FE | P2 | 017 | A23 req | 030 | 024 | TEST-042 | 2 (media) | Bajo | FE | Pendiente |
| TASK-019 | Botón Actualizar en bandejas, autoguardado de borradores y mensajes guía de navegación entre etapas (sin atajos ni comandos, D-009) | FE | P1 | 007–018 | A22, A23 | — | — | TEST-045 | 1 (baja) | Bajo | FE | Pendiente |
| TASK-020 | Specs Vitest (servicios, máquina, expediente con fake-indexeddb) + guion de demo multi-rol | QA | P0 | 017 | A26–A28 | todas | todas | 100 % TEST P0 | 4 (media) | Medio | QA/FE | Pendiente |
| TASK-021 | Agregar sum-mod/req-mod al README; opcional: retirar `@tanstack/angular-hotkeys` sin uso de package.json y `width/height` vestigiales (confirmar con líder) | Doc/Técnica | P2 | 001 | A21 | — | — | README coincide con código | 0.5 | Bajo | FE | Pendiente |
| TASK-022 | *(Solo si se aprueba Q-032)* `ShellNavigationService` para saltos entre etapas con REQ-ID | FE | P2 | 019 | A23 | — | — | Botón "Ir a…" abre la pantalla destino con el REQ-ID | 2 (media) | Medio (modifica shell) | FE | Bloqueada por Q-032 |

Total aproximado: ~63 puntos (~32 días-persona FE), incertidumbre media-alta concentrada en TASK-014 y TASK-016.
