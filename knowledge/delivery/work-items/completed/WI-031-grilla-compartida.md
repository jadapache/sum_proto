---
type: feature
id: WI-031
title: Componentes compartidos de grilla (rediseño de Suministros)
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/shared/grilla/grilla.component.ts
  - src/app/modules/sum-mod/shared/grilla/filtro-accion.component.ts
  - src/app/modules/sum-mod/shared/grilla/orden-grilla.ts
  - src/app/modules/sum-mod/shared/grilla/seleccion-grilla.ts
  - src/app/modules/sum-mod/shared/grilla/tiempo-en-etapa.ts
  - src/app/modules/sum-mod/shared/grilla/estado-chip.ts
  - src/app/shared/components/filtros/tarjeta-resultados.component.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (tableros Main, Aprobar,
  Asignación, Cotización)
source_context: >-
  Segundo WI de RM-014; reutilizado por Requerimientos, Aprobación, Asignación y
  Cotizaciones.
dependencies:
  - WI-030
summary: >-
  Grilla configurable por columnas con selección múltiple, orden por encabezado,
  columna de acción, chip de estado y paginación numerada, más el botón de
  filtro rápido con contador
completed_at: '2026-12-11'
telemetry_work_item_id: bae7ac9a-7852-43df-8bee-a18115583a45
---

# Componentes compartidos de grilla

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **`app-grilla`:** recibe sus columnas por configuración (`ColumnaGrilla`: texto, enlace o estado; encabezado en uno o dos renglones) y la acción por fila (`AccionFila`: icono + texto, o ninguna según estado y rol). Emite `abrir` (clic en el Id) y `accion`.
- **Selección múltiple (`SeleccionGrilla`):** fila «Seleccionar todos» (sobre todo el resultado, no solo la página), columna «Seleccionar», contador «N de M seleccionadas» y barra proyectada (`[grilla-barra]`) cuando hay selección. Con selección, las acciones individuales quedan inhabilitadas. Un cambio de datos descarta lo que ya no está.
- **Orden por encabezado (`orden-grilla.ts`):** ascendente → descendente → orden por defecto de la pantalla; flecha ↑ ↓ ↕.
- **Chip de estado:** etiqueta y colores de los nueve estados (plan, sección 3.1).
- **Tiempo en etapa (`tiempoEnEtapa`):** «1 día y 8 horas»; solo horas si pasaron menos de 24 h.
- **Paginación:** `app-tarjeta-resultados` admite números de página (1 2 3 … 5) con `numerada`; la grilla usa 10 por página.
- **`app-filtro-accion`:** botón «Requieren mi acción» / «Mis asignadas» con contador.

## Fuera de alcance
- Las pantallas que usan la grilla: Requerimientos (WI-032), Aprobación (WI-034), Asignación (WI-037) y Cotizaciones (WI-038). Las bandejas actuales no se tocan hasta que las reemplace cada una.
- Filtros de la sección 4 del plan: cada pantalla los compone con `app-panel-filtros` al integrarse.

## Verificación
- `ng test`: 383 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: formato de tiempo, ciclo de orden, colores de los nueve estados, paginación, selección (todos, parcial, acciones inhabilitadas), descarte de selección y estado vacío, y el botón de filtro rápido.
- Sin verificación en navegador: la grilla aún no está montada en ninguna pantalla; la comparación lado a lado con el tablero Main se hace en WI-032.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #31 (feat/wi-031-grilla-compartida).
- **Commits (2):**
  - `f9ebd1f` 2026-12-07 feat(wi-031): add the shared grid components for the redesigned screens
  - `717e8ca` 2026-12-07 docs(wi-031): document the shared grid and open RM-014 in the roadmap
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add the shared grid components for the redesigned screens; document the shared grid and open RM-014 in the roadmap. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
