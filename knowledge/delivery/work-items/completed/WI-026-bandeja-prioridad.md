---
type: feature
id: WI-026
title: >-
  Bandejas: ajuste de opciones del menú, prioridad, orden por encabezado y
  filtro por tipo de producto
knowledge_level: K1
status: completed
phase: now
initiative: RM-013
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/models/enums.ts
  - src/app/modules/sum-mod/domain/bandeja.ts
  - src/app/modules/sum-mod/services/informes-requisiciones.service.ts
  - src/app/modules/sum-mod/pages/aprobaciones/aprobaciones.spec.ts
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones-base.ts
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones.component.css
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones.component.html
  - src/app/modules/sum-mod/shared/items-solicitud/items-solicitud.component.ts
  - src/app/core/shell/menu-data.ts
  - src/app/core/shell/services/slug-router.spec.ts
  - src/app/modules/sum-mod/domain/guia-etapa.spec.ts
  - src/app/modules/sum-mod/domain/guia-etapa.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.css
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts
  - src/app/modules/sum-mod/services/flujo-completo.spec.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
  - src/app/core/shell/components/app-shell/app-shell.component.html
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: Decisión D-014 / D-015
completed_at: '2026-12-11'
telemetry_work_item_id: 75cce627-8b05-4d9b-897d-6d4743fb47dc
---

# WI-026 — Bandejas: ajuste de opciones del menú, prioridad, orden por encabezado y filtro por tipo de producto

Aplica a dos pantallas:
- «Solicitudes en revisión», donde el Prof. Junior recibe la requisición.
- «Consulta de solicitudes» (atajo «Solicitudes pendientes», Ctrl+D), con las mismas columnas, orden y filtro.

El módulo «Requisiciones» se conserva; este WI ajusta sus opciones y las de Suministros que duplican pantallas.

## Cambios
- Columna **Prioridad** (Crítico, Alto, Medio, Bajo) y columna **Tipo de producto**.
- **Orden por defecto** por prioridad (Crítico → Bajo) y, a igual prioridad, la más antigua primero.
- **Ordenamiento en el encabezado** de todas las columnas: asc → desc → vuelve al orden por prioridad.
- **Filtro por tipo de producto** de selección múltiple (Insumo, Medicamento, Bien devolutivo, Reactivo).
- Consulta de solicitudes: columnas Prioridad y Tipo de producto, encabezados ordenables (sin orden elegido, las más recientes primero) y filtro por tipo en el panel de filtros.
- `VistaLista` admite orden y filtro de tipos de forma opcional; las otras bandejas no cambian.
- **Filtro por tipo de producto como desplegable de selección múltiple** (componente compartido `app-multiselect-dropdown`), en revisión, Consulta y Mis Solicitudes.

## Aprobación (Aprobar solicitud y demás niveles de firma)
- El detalle de la solicitud se abre en un **panel lateral** (mismo patrón del Expediente) en lugar de la card al costado; la tabla de pendientes ocupa todo el ancho. Se cierra con «Cerrar» o sobre el velo.
- El grid de insumos del panel hace scroll horizontal en vez de desajustarse.
- **Aprobación masiva:** primera columna de casillas (con «marcar todas» de la página), barra «N solicitudes marcadas» y botón «Aprobar seleccionadas» con confirmación. Cada firma se revalida por separado y se informa «X de N aprobadas» con las que fallaron. Solo para roles con firma; en Sobrecosto, solo Gerencia. Rechazar sigue siendo individual.

## Crear solicitud
- «Crear Requisición» vuelve a llamarse **Crear solicitud** (menú, títulos, migas y guía de etapa) y se quita de Suministros › Compras: queda solo en Requisiciones. Convive con la opción reservada «Crear solicitud» (Ctrl+S) de Solicitudes; las rutas se distinguen por módulo y grupo.
- La grilla de insumos usa columnas proporcionales (`table-layout: fixed`) para no salirse de la card.

## Menú
- Íconos del riel: carrito de compras para **Suministros** y solicitud (documento con check) para **Requisiciones**.

## Mapeo de prioridades del legado a nivel (PROPUESTO, pendiente de validar)
| Nivel | Prioridades del legado |
|---|---|
| Crítico | Inmediato, Crítico 1 hora, Crítico 6 horas, Crítico 3 días, Resultado Crítico |
| Alto | Antes de 6 Horas, Neonatos - Primera Vez |
| Medio | Un Día |
| Bajo | Otros Días |

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #27 (feat/wi-026-bandeja-prioridad).
- **Commits (9):**
  - `535b085` 2026-12-02 feat(wi-026): add priority, header sorting and a product type filter to the review inbox
  - `876ef37` 2026-12-03 feat(wi-026): add priority, header sorting and a product type filter to the requests inbox
  - `f9e4a69` 2026-12-03 docs(wi-026): describe the menu adjustments, filters and sorting in the roadmap and work item
  - `c26c258` 2026-12-03 feat(wi-026): replace the product type checkboxes with a multiselect dropdown
  - `156914a` 2026-12-03 feat(wi-026): show the approval detail in a side panel instead of a split card
  - `6f56175` 2026-12-03 feat(wi-026): add bulk approval with a checkbox column
  - `4ab763e` 2026-12-03 feat(wi-026): rename Crear Requisición to Crear solicitud and fit its grid in the card
  - `53511a2` 2026-12-03 feat(wi-026): add module icons for Suministros and Requisiciones
  - `a5b965f` 2026-12-03 feat(wi-026): replace the remove button with a trash icon in the request grid
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 9 commit(s) entre 2026-12-02 y 2026-12-03. Entregado: add priority, header sorting and a product type filter to the review inbox; add priority, header sorting and a product type filter to the requests inbox; describe the menu adjustments, filters and sorting in the roadmap and work item; replace the product type checkboxes with a multiselect dropdown; show the approval detail in a side panel instead of a split card; add bulk approval with a checkbox column; y 3 más. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
