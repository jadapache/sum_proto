---
type: feature
id: WI-033
title: Pestaña Requerimiento (crear/editar) y modal Listado de atenciones
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - src/app/modules/sum-mod/services/catalogo.service.ts
  - src/app/modules/sum-mod/data/seed.mock.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (tableros NuevaSolicitud y
  NuevaSolicitudModal)
source_context: Cuarto WI de RM-014; completa la pantalla Requerimientos iniciada en WI-032.
dependencies:
  - WI-032
summary: >-
  El formulario de la pestaña Requerimiento muestra el solicitante en un panel
  colapsado, busca la atención por Id o cliente con modal de listado y guarda
  con Cancelar/Guardar
completed_at: '2026-12-11'
telemetry_work_item_id: 7731d321-f0af-4563-8493-5b6d7d462d91
---

# Pestaña Requerimiento y modal «Listado de atenciones»

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Solicitante:** panel colapsado con el nombre del solicitante y del Jefe del Servicio; al desplegarlo se editan celular y correo. Si falta algún dato aparece «Falta información por ingresar» en rojo.
- **Justificación:** contador `n/500` y límite de 500 caracteres.
- **Atención** (aparece al mencionar «cirugía»): «Buscar por» Id de atención o Cliente (nombre o documento) y «Buscar». Muestra Cliente, Cédula, Tipo de atención, Atención Nº, Fecha de ingreso, Médico y Diagnóstico principal.
- **Modal «Listado de atenciones»** (búsqueda por cliente): Cliente · Tipo de atención · Fecha de ingreso · Médico · Estado, «Total registros encontrados: N», Cancelar / Seleccionar.
- **Pie:** Cancelar / Guardar. Guardar crea el requerimiento en Pendiente y vuelve a la pestaña Consultar con su expediente abierto.
- La búsqueda de insumos con comodín («Cat*7») y la grilla con las columnas reales ya existían y se conservan.

## Supuestos (por confirmar)
- Datos de atenciones de prueba: se agregaron tipo, fecha de ingreso, médico y estado a las atenciones simuladas (y una atención más de la misma cliente).
- No existe el botón «Agregar insumo»: la grilla sigue agregando filas como antes.
- El Id de atención no existente solo avisa; no bloquea el guardado salvo la validación vigente del número.

## Verificación
- `ng test`: 404 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: panel colapsado, búsqueda por Id y por cliente (modal, total, seleccionar), atención inexistente, contador y retorno a Consultar.
- Navegador (rol Solicitante): formulario con panel colapsado y atención cargada.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #33 (feat/wi-033-formulario-requerimiento).
- **Commits (2):**
  - `9bec72c` 2026-12-07 feat(wi-033): add collapsible requester panel and attention search with listing modal
  - `ffc3f17` 2026-12-07 docs(wi-033): document the requirement form tab
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add collapsible requester panel and attention search with listing modal; document the requirement form tab. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
