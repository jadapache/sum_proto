---
type: transition-report
generated_by: manual-consolidation
created_at: 2026-11-30
---

# Reporte de transición SDD → Kaddo

## 1. Estado inicial
- Repo: rama `main`, 1 commit (`069e0ef initial load`); cambios sin commitear en `.gitignore`, `package*.json`, shell y nuevos `core/storage`, `modules/sum-mod`, `modules/req-mod`.
- Kaddo: no instalado. Se usó `@kaddo/cli` vía `npx` (docs v3.150.0).
- Documentación: `documental/` (61 archivos: 47 `.md` + evidencia) **estaba excluida por `.gitignore`**, sin historial Git.
- Código: Angular 22.2 + SSR + Tailwind 4 + Vitest; TASK-001..013 en distintos estados.
- Riesgos: la documentación no tenía respaldo en Git (mitigado con copia verificada y eliminación posterior autorizada).

## 2. Mapeo de conocimiento
Ver `knowledge/sources-map.md`.

## 3. Estado Kaddo
| Paso | Resultado |
|---|---|
| `kaddo init` | state `pre-ai`, mode `standard`, structure `monorepo`, language `es`, team `indie` (ejecutado por el usuario: requiere TTY) |
| `kaddo scan` | `.kaddo/scan.json`, `knowledge/inventory.md` |
| `kaddo context` | `.kaddo/context-pack.md/.json` |
| `kaddo add agents` / `add skills` | `knowledge/agents/**`, `knowledge/skills/**` |
| `kaddo bootstrap` | plantillas business/product/tech; no sobrescribió `roadmap.md` ni `work-items/` |
| `kaddo understand` | fase "Active Delivery"; recomienda `work-item-agent` + skill `work-item-refinement` |
| `kaddo explain` | 4 capas reconocidas (Business Consolidated, Product/Tech Structured, Delivery Traceable) |
| `kaddo owners suggest` | Ejecutado por el usuario sin aceptar sugerencias; se conservó el ownership propuesto (no se aplicó automáticamente) |
| Refinamiento WI-001/WI-002 | `code:` fijado y aprobado por el usuario (ver sección 7). Cobertura: `kaddo status` 2/12 WI reales (reporta 2/96 por la rareza de conteo) |
| Pendiente | `kaddo guard`; ownership de WI-003..WI-012 |

**Estado `pre-ai`:** hay código y especificaciones propias, pero sin base Kaddo. `legacy` describiría al sistema SAHISmart, que es evidencia y no el codebase.

## 4. Roadmap
- Original: F0–F11 (`sources/09-implementation/implementation-roadmap.md`) → Kaddo `RM-000..RM-011` en `delivery/roadmap.md`. Orden, dependencias e IDs TASK preservados; no hubo replanificación.
- Cambios: división propuesta de TASK-014 (3 partes) y TASK-016 (2 partes), manteniendo el padre como referencia; un candidato derivado (`WI-CANDIDATE-VERIF-001`) para cerrar la verificación visual pendiente.
- **Discrepancias detectadas (sin modificar fuentes):**
  1. `agent-context-package.md` cita RULE-001..024, API-001..023, TEST-001..034, TASK-000..025; los documentos vigentes llegan a RULE-031, API-028, TEST-045 y TASK-022.
  2. El scan detecta `express` (no Angular) y "sin tests" (falsos negativos).
  3. `kaddo status` cuenta 94 "work items" porque incluye cualquier `.md` con front matter; los Work Items reales son 12 (`explain`/`understand` lo confirman).
  4. `understand` reporta "0/9 initiatives grounded": los RM no declaran capability domains/señales en el formato que Kaddo espera. Se mantiene el roadmap sin replanificar; opcional enriquecerlo con `roadmap-agent`.
  5. La documentación de Kaddo es inconsistente en rutas (`knowledge/work-items/` vs `knowledge/delivery/work-items/draft/`); se usó la segunda, que es la que genera la herramienta.
- Decisiones pendientes: Q-004, Q-007, Q-016 (P0), Q-032 (shell), retiro de dependencias vestigiales.

## 5. Work Items
| Métrica | Cantidad |
|---|---|
| Tareas originales (TASK-000..022) | 23 |
| Ya DONE (no convertidas) | 3 (TASK-001, 003, 005) |
| IN-PROGRESS (no convertidas; cierran con su slice) | 2 (TASK-002, 004) |
| IN-REVIEW (cubiertas por WI-001 de verificación) | 8 (TASK-006..013) |
| Convertidas a Work Item | 8 tareas pendientes (TASK-014..021) → 11 WI (014 y 016 divididas) + 1 derivado (WI-001) = **12 WI** |
| No convertidas (candidatos de roadmap) | 2 (TASK-000 decisión de negocio, TASK-022 bloqueada por Q-032) |
| Draft | 11 (WI-002..WI-012) |
| Ready | 0 |
| Completed | 1 (WI-001: `ready` → `in-progress` → `completed` con `kaddo start`, `verify` y `learn`; 5/5 criterios verificados con Playwright, H-01 corregido; ver `verification-results-wi-001.md`) |
| Refinados con `code:` aprobado | 12 (WI-001..WI-012) |
| Requieren refinamiento (ownership, `code:`) | 0 |
| Bloqueadas | 0 como WI; TASK-022 (Q-032) y TASK-000 (decisiones) quedan como candidatos de roadmap sin WI |

Mapa TASK → WI: 014→WI-002/003/004 · 015→WI-005 · 016→WI-006/007 · 017→WI-008 · 018→WI-009 · 019→WI-010 · 020→WI-011 · 021→WI-012 · (derivado) WI-001.
Dependencias: WI-001 → WI-002 → WI-003 → WI-004 → WI-005 → WI-006 → WI-007 → WI-008 → {WI-009, WI-010, WI-011}; WI-012 independiente.

Los Work Items se generaron con el esquema real de `kaddo create --from roadmap` (`source: roadmap`, `source_id: WI-CANDIDATE-xxx`) porque el comando es interactivo y no corre sin TTY; mantienen el TASK original en `source_context` y en el cuerpo. `code:` vacío hasta confirmar ownership (confirmado solo en WI-001 y WI-002; ver sección 7).

## 6. Riesgos y decisiones
- Riesgos: P0 de negocio abiertos (Q-004/007/016) afectan WI-004 y WI-006; sin verificación visual de TASK-006..013; ownership 0 %.
- Ambigüedades: reparto de FEATURE/RULE/TEST entre las partes de TASK-014/016 es propuesta a validar.
- Recomendaciones: (1) aprobar o ajustar los WI; (2) `kaddo owners suggest` y revisar globs; (3) refinar WI-001 y WI-002 con `work-item-agent`; (4) actualizar `README.md` del repo con la estructura Kaddo (cubierto por WI-012).

## 7. Refinamiento de WI-001 y WI-002 (ownership)

Estado: ambos en **Draft**; no se ejecutó `kaddo ready`, no hubo implementación ni commits.

### WI-001 (chore, verificación visual) — `code:` aprobado (14 globs)
- Globs (todos bajo `src/app/modules/sum-mod/`): `components/selector-rol.component.*`; `pages/{crear-solicitud,consulta-solicitudes,mis-solicitudes,despacho-recepcion,aprobaciones,solicitudes-devueltas,tipo-compra}/**`; `pages/devueltas-tipocompra-despacho.spec.ts`; `shared/{expediente,bandeja,aprobaciones,stock-panel,estilos}/**`.
- Decisión: sustituir `pages/**` y `shared/**` por directorios nombrados, de modo que no cubra `pages/cotizaciones/**` ni pantallas futuras.
- Restricción del usuario: **alcance exclusivamente visual**; sin modificar lógica, servicios, modelos, data ni shell (excluidos de `code:`). Un defecto de lógica se trata como WI de corrección aparte.

### WI-002 (RFQ y ofertas) — `code:` aprobado (9 globs)
- Globs: `pages/cotizaciones/cotizaciones.component.*`, `pages/cotizaciones/rfq/**`, `pages/cotizaciones/ofertas/**`, `services/cotizacion.service.*`, `services/correo-outbox.service.*`, `models/cotizacion.model.ts`, `models/correo.model.ts`, `data/proveedores.mock.ts`, `sum-mod.registry.ts`.
- Excluidos tras verificar el código: la máquina de estados (TR-10/11/12 existen desde TASK-004), `requerimiento.service.ts` (`aplicar()` es público), `data/seed.mock.ts` (lo importan 4 archivos; las semillas van en archivo nuevo), el drawer del expediente (ya contempla RFQ/COTIZACION) y `core/shell`.

### Decisión resuelta: variantes de Requisiciones en WI-002
**Aprobado por el usuario:** se eliminó de WI-002 la referencia a "variantes de Requisiciones" (Scope, nota de exclusiones y discrepancia). `mnu_req_proc_tab` se mantiene en el alcance de WI-004, que ya lo incluía (sin modificar WI-003/WI-004). Evidencia que lo respalda, **solo para la pestaña Comparativo (WI-004), no para RFQ/Ofertas:** `mnu_req_proc_tab` "Tabulaciones" → `CotizacionesComponent` en pestaña Comparativo (`knowledge/sources/04-ui/ui-process-mapping.md`, línea 28; `00-discovery/legacy-screen-inventory.md` UI-L19; `09-implementation/implementation-tasks.md` TASK-014: "registrado también en mnu_req_proc_tab"). No hay variante `mnu_req_*` para RFQ ni Ofertas. Trazabilidad conservada en las tres fuentes citadas.

### Solapamientos y dependencias pendientes
| Elemento | Afecta | Estado |
|---|---|---|
| `pages/cotizaciones/cotizaciones.component.*` | WI-002 (propietario), WI-003, WI-004 | Se resuelve al refinar WI-003/WI-004; sin cambios anticipados |
| `sum-mod.registry.ts` | WI-002 y casi todo WI de pantalla | Archivo caliente; se resuelve en cada refinamiento |
| `services/correo-outbox.service.*`, `models/correo.model.ts` | WI-002 crea; **WI-007 debe consumirlo o extenderlo, no recrearlo** | Reflejado: `WI-002` añadido a `dependencies` de WI-007 y retirado de su ownership propuesto |
| `req-mod.registry.ts` | WI-004 (registra `mnu_req_proc_tab`) | Fuera de WI-002; se resuelve al refinar WI-004 |

### Refinamiento de WI-003 y WI-004 (`code:` aprobado por el usuario)
- **WI-003** (`code:` 4 globs): `pages/cotizaciones/validacion-tecnica/**`, `pages/cotizaciones/cotizaciones.component.*` (solo añadir su pestaña), `services/validacion-tecnica.service.*`, `models/validacion-tecnica.model.ts`. No toca máquina de estados (TR-13 existe), `requerimiento.service.ts`, `expediente.service.ts` ni `sum-mod.registry.ts`.
- **WI-004** (`code:` 7 globs): `pages/cotizaciones/comparativo/**`, `cotizaciones.component.*`, `services/comparativo.service.*`, `models/comparativo.model.ts`, **dos archivos** de `shared/aprobaciones/` (`aprobaciones.component.html`, `aprobaciones-base.ts`, para reemplazar el detalle provisional del sobrecosto) y `req-mod/req-mod.registry.ts` (`mnu_req_proc_tab`). Se **retiró `aprobacion-flujo.service.ts`** de la propuesta: `decidirSobrecosto()` ya cumple RULE-012 y el flujo no se redefine.
- **Solapamientos resueltos por secuencia** (cadena WI-001 → 002 → 003 → 004, sin ediciones concurrentes): `cotizaciones.component.*` (WI-002/003/004) y `shared/aprobaciones/**` (WI-001 directorio completo vs WI-004 dos archivos).
- **Solapamiento eliminado:** `sum-mod.registry.ts` ya solo lo necesita WI-002 entre los WI de cotizaciones.
- **Pendientes:** `req-mod.registry.ts` probablemente compartido con WI-009 (informes `mnu_req_info_*`); posible ajuste a `pages/aprobaciones/aprobaciones.spec.ts` durante la implementación de WI-004.

### Refinamiento de WI-005..WI-008 (`code:` aprobado por el usuario)
- **WI-005** (4 globs): `pages/actualiza-productos/**`, `services/catalogacion.service.*`, `models/catalogacion.model.ts`, `sum-mod.registry.ts`. Se **retiró `catalogo.service.ts`** (solo lectura, lo consumen 3 pantallas); las altas van en un servicio nuevo. Riesgo de diseño abierto: `CatalogoService` no verá los códigos creados.
- **WI-006** (5 globs): `pages/orden-compra/orden-compra.component.*`, `pages/orden-compra/orden-duplicada-modal/**`, `services/orden-compra.service.*`, `models/orden-compra.model.ts`, `sum-mod.registry.ts`. El glob `pages/orden-compra/**` se partió porque WI-007 proponía el mismo.
- **WI-007** (4 globs): `pages/orden-compra/envio/**`, `orden-compra.component.*` (integrar el envío), `services/envio-oc.service.*`, `domain/pdf-oc.ts`. Se **retiró `domain/pdf.ts`** (lo usa `expediente.service.ts`). Dependencia de WI-002 reiterada: consume o extiende `correo-outbox.service`, no lo recrea.
- **WI-008** (5 globs): `pages/despacho-recepcion/recepcion/**`, dos archivos del contenedor (`.ts`, `.html`), `services/recepcion.service.*`, `models/recepcion.model.ts`. `inventario.service.ts` no se modifica (ya admite el motivo `RECEPCION`).
- **Máquina de estados:** TR-18..26 ya existen, por lo que ningún WI de esta tanda la modifica.
- **Solapamientos resueltos por secuencia:** `sum-mod.registry.ts` (WI-002 → 005 → 006), `orden-compra.component.*` (WI-006 → 007) y `despacho-recepcion.component.ts/.html` (WI-001 → WI-008).
- **Pendiente:** `req-mod.registry.ts` con WI-009 (informes); decisión de si `CatalogoService` debe ver los códigos creados por WI-005.

### Refinamiento de WI-009..WI-012 (`code:` aprobado por el usuario)
- **WI-009** (4 globs): `pages/informes-requisiciones/**`, `services/informes-requisiciones.service.*`, `domain/csv-export.*`, `req-mod/req-mod.registry.ts`. Se redujo `req-mod/**` a su archivo de registro. Solapamiento con WI-004 resuelto por secuencia.
- **WI-010** (4 globs): `shared/guia-etapa/**`, `domain/guia-etapa.*`, y los dos archivos `expediente-drawer.component.ts` y `.html`. **Hallazgo:** el botón Actualizar (bandeja, aprobaciones, despacho, devueltas, tipo de compra) y el autoguardado A22 (TASK-008) ya estaban implementados. **Decisiones del usuario:** (1) Scope reducido a los mensajes guía; (2) integración en el drawer del expediente. El WI se retituló "Mensajes guía entre etapas (TASK-019, alcance reducido)"; la trazabilidad a TASK-019 se conserva. Solapamiento con WI-001 sobre el drawer, resuelto por secuencia.
- **WI-011** (14 globs, solo specs): enumerados en lugar de `**/*.spec.ts` para no pisar los specs de WI-002..009; 6 servicios existentes sin spec y `core/storage`. El guion de demo es documentación fuera de `code:` (propuesto `knowledge/delivery/demo-script.md`, ubicación a confirmar).
- **WI-012** (1 glob): `README.md`. `package.json` sale del `code:` hasta confirmación del líder; `package.json` y `package-lock.json` quedan como ownership condicional para retirar `@tanstack/angular-hotkeys` (verificado sin uso en `src/`). Los `width/height` vestigiales se excluyen: implican modificar el shell (Q-032).
- **Cobertura:** los 12 WI tienen `code:` aprobado por el usuario. **WI-001 pasó a Ready** (`kaddo ready`, ejecutado por el usuario por requerir TTY; el aviso "Open questions are still present" fue un falso positivo de la línea `- None`). `kaddo guard` tras el cambio: sin coincidencias, porque los 5 archivos modificados (`package*.json`, 3 del shell) no pertenecen a ningún `code:`; el ownership de WI-001 se validará cuando haya cambios en sus rutas. `kaddo understand` ahora recomienda `implementation-agent` / `implementation-planning` para WI-001 ("no adapter is installed"). WI-002..WI-012 siguen en Draft.

## 8. Próximo paso
1. **Work Item recomendado: WI-001** (verificación visual de TASK-006..013), luego **WI-002** (RFQ y ofertas).
2. Por qué: WI-002 reutiliza expediente drawer, tipo de compra y bandejas aún sin verificación visual; WI-001 es barato y reduce el riesgo del resto.
3. Dependencias: ninguna (WI-001); WI-002 depende de TASK-013/007 y WI-001.
4. Contexto: `.kaddo/context-pack.md` + `knowledge/product/rules-and-states.md` + `tech/contracts.md` + fuentes citadas en el WI.
5. Acceptance Criteria: definidos en cada WI (ver archivo).
6. Agente: `work-item-agent` (skill `work-item-refinement`), luego `kaddo owners suggest`, `kaddo ready WI-001`, `kaddo context && kaddo understand` (cambia a `implementation-agent`).
7. Handoff: Implementation Handoff generado por `kaddo understand` tras `ready`; crear rama antes de implementar; sin commit/push sin confirmación.
8. Verificación esperada: `ng test`, `ng build`, capturas por rol; `kaddo verify WI-001` y `kaddo guard` al finalizar (el formato de evidencia de `verify` no está documentado públicamente: verificar con `kaddo verify --help`).

## Actualización 2026-12-14

Este informe describe la transición del 2026-11-30; se conserva tal cual y aquí se anota solo lo que cambió después.

| Punto del informe | Estado al 2026-12-14 |
|---|---|
| Work Items WI-002..WI-012 | Completados y cerrados (`work-items/completed/`) |
| Roadmap | Se agregaron RM-012..RM-014 (D-011, D-014, D-015) y WI-015..WI-047; ver `roadmap.md` |
| Q-032 (shell) y dependencias vestigiales | Q-032 aprobada con D-010; `@tanstack/angular-hotkeys` se conserva (atajos reimplementados, D-010) |
| Q-004, Q-007, Q-016 (P0) | Siguen listadas como pendientes en `decisions-log.md`; no se registró decisión posterior |
| `kaddo guard` y ownership de WI-003..WI-012 | Sin evidencia de ejecución de `guard`; los `code:` de los WI cerrados se generaron retroactivamente (WI-024 y WI-025 quedaron con `code: []` porque sus archivos ya no existen en esas rutas) |
| `CatalogoService` y códigos de WI-005; `req-mod.registry.ts` con WI-009 | Sin registro de resolución; revisar contra el código antes de darlos por cerrados |
