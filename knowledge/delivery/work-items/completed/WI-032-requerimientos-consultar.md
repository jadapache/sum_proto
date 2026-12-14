---
type: feature
id: WI-032
title: Requerimientos › Consultar (rediseño de Suministros)
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/pages/requerimientos/requerimientos.component.ts
  - >-
    src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts
  - src/app/modules/sum-mod/domain/accion-fila.ts
  - src/app/modules/sum-mod/domain/filtros-requerimientos.ts
  - src/app/modules/sum-mod/shared/grilla/barra-filtros.component.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: Plan de implementación - Rediseño Suministros (tablero Main)
source_context: Tercer WI de RM-014; primera pantalla que usa la grilla compartida.
dependencies:
  - WI-030
  - WI-031
summary: >-
  Pantalla Requerimientos con pestañas Requerimiento y Consultar; Consultar
  lista una fila por requerimiento con la acción que corresponde al rol
completed_at: '2026-12-11'
telemetry_work_item_id: f25ca3e8-e73d-49bd-b9cb-102752fb4707
---

# Requerimientos › Consultar

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Pantalla `Requerimientos`** (reemplaza «Consulta de solicitudes» y «Mis solicitudes», mismos ids de menú): pestañas «Requerimiento» y «Consultar» (por defecto), botón Actualizar y F5.
- **Consultar:** barra de filtros en una fila (Buscar por id o insumo, Estado, Tipo de producto, Servicio, Período), «Limpiar filtros», «Buscar» y «Requieren mi acción N». Grilla con Id (abre el expediente), Prioridad, Servicio, Fecha Solicitud, Estado y Acción; orden por defecto: prioridad y luego el más antiguo.
- **Acción por fila (`accionDeFila`, plan 3.3):** según rol y estado: Corregir y reenviar, Aprobar, Revisar requerimiento, Asignar auxiliar, Gestionar cotización, Solicitar código, Generar OC, Revisar, Recibir mercancía o Ver expediente.
- **`app-barra-filtros`:** barra compartida para los tableros siguientes.
- Se retiran las bandejas anteriores (`bandeja-base`, consulta-solicitudes, mis-solicitudes). Ctrl+D abre Consultar con «Requieren mi acción».

## Supuestos (por confirmar)
- Opciones de Período: 7, 30 (por defecto), 90 días y todo; el tablero solo muestra «Últimos 30 días».
- Iconos de Aprobar, Generar OC y Recibir elegidos por mí (no están en los tableros).
- Destinos provisionales de las acciones: las pantallas actuales, hasta que WI-034 a WI-041 las reemplacen.
- La pestaña «Requerimiento» incrusta el formulario actual hasta WI-033.
- No se marca en rojo la fecha vencida: la regla no está definida.
- `Requerimiento.numero` sigue siendo `string`.

## Verificación
- `ng test`: 400 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: acción por rol y estado, filtros, pestañas, columnas, «Requieren mi acción», expediente y Corregir y reenviar.
- Navegador (Playwright, rol Jefe de Compras): grilla, chips y acciones según el tablero Main; la barra de filtros pasa el filtro rápido a una segunda línea en pantallas angostas.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #32 (feat/wi-032-requerimientos-consultar).
- **Commits (2):**
  - `5f91d87` 2026-12-07 feat(wi-032): add requirements screen with consult tab and per-role row actions
  - `687a16d` 2026-12-07 docs(wi-032): document the requirements consult screen
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add requirements screen with consult tab and per-role row actions; document the requirements consult screen. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
