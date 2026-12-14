---
type: feature
id: WI-030
title: 'Nueve estados, tres firmas y roles nuevos (rediseño de Suministros)'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/domain/flujo-compras.ts
  - src/app/modules/sum-mod/domain/etapas-requerimiento.ts
  - src/app/modules/sum-mod/domain/migracion-estados.ts
  - src/app/modules/sum-mod/services/aprobacion-flujo.service.ts
  - src/app/modules/sum-mod/services/revision.service.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
  - src/app/modules/sum-mod/services/comparativo.service.ts
  - src/app/modules/sum-mod/models/enums.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (tableros Estados, Flujo y
  Validación)
source_context: Primer WI de RM-014.
dependencies:
  - WI-027
summary: >-
  El estado oficial pasa de siete a nueve; cadena de tres firmas con rechazo y
  observación obligatoria; roles Jefe de Compras y Tablas Básicas; sin tipo de
  compra ni sobrecosto; ID numérico
completed_at: '2026-12-11'
telemetry_work_item_id: c08bea33-84b4-4969-8b45-30b7757b1cee
---

# Nueve estados

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Vocabulario:** `EstadoFlujo` = Pendiente, Devuelto, Rechazado, Aprobado, Atendido sin compra, Verificado, Cotizado, Orden de Compra, Cerrado. Desaparece «Producto Creado»: crear el código es interno y el requerimiento sigue en Cotizado hasta emitir la OC.
- **Cadena de firmas:** Especialista (ACT-12), Jefe del Servicio (ACT-13) y Gerencia (ACT-04). Se retira el nivel de Calidad (ACT-14).
- **Rechazo:** exige observación. El Especialista o el Jefe dejan el requerimiento Devuelto; el Servicio corrige y reenvía y la cadena reinicia en el nivel 1. Gerencia deja Rechazado y cierra.
- **Revisión de Planeación:** la Coord. de Planeación (ACT-11) cierra la revisión: todos los insumos cubiertos → Atendido sin compra; si no → Verificado. Compras y Planeación validan por insumo.
- **Asignación:** el Jefe de Compras (ACT-15) asigna un Auxiliar de Compras (`auxiliarId`, `fechaAsignacion`).
- **Roles:** nuevos Jefe de Compras (ACT-15) y Tablas Básicas (ACT-16); se retiran el Analista de Calidad (ACT-14) y el Profesional Junior de Compras (ACT-10). Usuarios demo actualizados.
- **Se eliminan:** el tipo de compra y su pantalla, y la aprobación de sobrecosto. Una oferta que no es la de menor valor se adjudica directo con justificación obligatoria. También la ruta homólogo → orden de compra.
- **ID numérico:** el número de requerimiento y de OC es un entero autoincremental (se guarda como texto, `1`, `2`, …). Los datos guardados con el formato anterior siguen legibles.
- **Datos guardados:** las claves de niveles de aprobación pasan a una versión nueva; la migración de estados antiguos conserva el mapeo (el antiguo «sobrecosto» se lee como En comparativo).

## Fuera de alcance
- Pantallas del rediseño: WI-031 en adelante.
- Semillas con los casos de cada tablero y guion de demo: WI-042.
- Tipo `number` para `numero`: se evaluará con la pantalla de Requerimientos (WI-032); hoy se conserva como texto para no cambiar contratos de servicios y specs.

## Verificación
- `ng test`: 366 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas o ajustadas: cada transición del modelo (TR-08a/b, TR-09, TR-10b/d/e), rechazo con observación, cadena de tres niveles, cierre por Planeación, adjudicación con justificación, migración, numeración entera y flujos completos.
- Sin verificación en navegador.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #30 (feat/wi-030-modelo-nueve-estados), #29 (feat/wi-030-modelo-nueve-estados).
- **Commits (3):**
  - `0509c6d` 2026-12-07 feat(wi-030): adopt the nine-state model with three signatures and new roles
  - `e5ea07b` 2026-12-07 feat(wi-030): number requirements and purchase orders with an autoincrement integer
  - `01f743f` 2026-12-07 docs(wi-030): add the work item for the nine-state model
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 3 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: adopt the nine-state model with three signatures and new roles; number requirements and purchase orders with an autoincrement integer; add the work item for the nine-state model. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
