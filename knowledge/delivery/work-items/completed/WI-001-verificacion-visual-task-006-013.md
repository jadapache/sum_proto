---
type: chore
id: WI-001
title: Verificación visual en navegador de TASK-006..013
knowledge_level: K1
status: completed
phase: now
initiative: RM-002
domains:
  - sum-mod
  - req-mod
code:
  - src/app/modules/sum-mod/components/selector-rol.component.*
  - src/app/modules/sum-mod/pages/crear-solicitud/**
  - src/app/modules/sum-mod/pages/consulta-solicitudes/**
  - src/app/modules/sum-mod/pages/mis-solicitudes/**
  - src/app/modules/sum-mod/pages/despacho-recepcion/**
  - src/app/modules/sum-mod/pages/aprobaciones/**
  - src/app/modules/sum-mod/pages/solicitudes-devueltas/**
  - src/app/modules/sum-mod/pages/tipo-compra/**
  - src/app/modules/sum-mod/pages/devueltas-tipocompra-despacho.spec.ts
  - src/app/modules/sum-mod/shared/expediente/**
  - src/app/modules/sum-mod/shared/bandeja/**
  - src/app/modules/sum-mod/shared/aprobaciones/**
  - src/app/modules/sum-mod/shared/stock-panel/**
  - src/app/modules/sum-mod/shared/estilos/**
created_at: 2026-11-30T00:00:00.000Z
source: roadmap
source_id: WI-CANDIDATE-VERIF-001
source_initiative: RM-002
source_roadmap_initiative: RM-002
source_work_item_candidate: WI-CANDIDATE-VERIF-001
source_title: Verificación visual en navegador de TASK-006..013
source_context: >-
  Migrado desde el backlog SDD TASK-006..013 (cierre de IN-REVIEW)
  (knowledge/sources/09-implementation/implementation-tasks.md). Roadmap
  candidate WI-CANDIDATE-VERIF-001 bajo RM-002.
summary: TASK-006
ready_at: '2026-11-30'
implementation_evidence:
  repositories:
    core:
      role: core
      status: completed
      changed_paths:
        - >-
          knowledge/delivery/work-items/ready/WI-001-verificacion-visual-task-006-013.md
      validations:
        - command: npm test
          status: passed
        - command: npm run build
          status: passed
  ac_verifications:
    - criterion: >-
        TASK-006: cambiar de rol modifica bandejas y acciones disponibles (TEST
        de aceptación visual).
      status: passed
      evidence: >-
        Playwright: 7 roles; Visto bueno solo lectura para Servicio y activo
        para CDA (pasos 1.1, 1.2)
      reference: knowledge/delivery/verification-results-wi-001.md
      method: automated
    - criterion: >-
        TASK-007: el drawer abre desde Crear solicitud y bandejas; muestra
        encabezado, línea de tiempo, documentos, versiones y visor PDF; límite
        PDF ≤ 10 MB visible (TEST-035..038, 044/045).
      status: passed
      evidence: >-
        Playwright: drawer desde Crear solicitud y bandejas, línea de tiempo,
        firmas, documentos, versiones v2 y visor PDF; 864 px (60 %); límite 10
        MB visible; TEST-035..037, 044 (pasos 2.2 a 2.7)
      reference: knowledge/delivery/verification-results-wi-001.md
      method: automated
    - criterion: >-
        TASK-008/009: crear, enviar, cancelar y corregir una solicitud; filtro
        "pendientes de mi acción" y apertura del expediente.
      status: passed
      evidence: >-
        Playwright: crear, borrador restaurado, enviar (EN_DESPACHO y
        PENDIENTE_APROBACION), cancelar, corregir, filtro pendientes y abrir
        expediente (pasos 3.1 a 3.7)
      reference: knowledge/delivery/verification-results-wi-001.md
      method: automated
    - criterion: >-
        TASK-010..013: despacho → ATENDIDO, decisiones de aprobación con
        observación obligatoria, devueltas (Corregir/Reenviar) y asignación de
        tipo de compra.
      status: passed
      evidence: >-
        Playwright: despacho a ATENDIDO, observación obligatoria, devueltas
        Corregir/Reenviar, nivel 1 y 2 a APROBADO, tipo de compra, TEST-043
        (pasos 4.x, 5.x, 6.x)
      reference: knowledge/delivery/verification-results-wi-001.md
      method: automated
    - criterion: >-
        Cada hallazgo queda documentado en
        `knowledge/delivery/verification-results-wi-001.md` (no en
        `implementation-progress.md`, que es fuente original y no se modifica).
      status: passed
      evidence: >-
        Hallazgos H-01 (resuelto), OBS-01 y OBS-02 documentados en el informe de
        resultados
      reference: knowledge/delivery/verification-results-wi-001.md
      method: automated
implementation_status: completed
validation_status: passed
verified_at: '2026-12-01'
completed_at: '2026-12-01'
telemetry_work_item_id: f5ebf991-6c47-4702-ab8c-eabdc8f49a58
---

# Verificación visual en navegador de TASK-006..013

> Type: chore · Level: K1 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Source: roadmap (`knowledge/delivery/roadmap.md`)
- Roadmap Initiative: RM-002
- Work Item Candidate: WI-CANDIDATE-VERIF-001
- Tarea original (trazabilidad): **TASK-006..013 (cierre de IN-REVIEW)** en `knowledge/sources/09-implementation/implementation-tasks.md`
- Nota: Item derivado (no existía en el backlog original): cierra las verificaciones pendientes declaradas en `implementation-progress.md`.

## Objetivo / Problem

TASK-006..013 están IN-REVIEW: tests y build OK, pero ninguna pantalla fue verificada visualmente en navegador (`implementation-progress.md`). TASK-014 y siguientes se apoyan en esas pantallas.

## Context

- Contexto general: `knowledge/product/product.md`, `knowledge/tech/current-state.md`, `knowledge/tech/codebase.md`.
- Features: FEATURE-025, FEATURE-026 (`knowledge/sources/05-features/`).
- Reglas: RULE-025, RULE-027, RULE-028, RULE-031 (`knowledge/product/rules-and-states.md`).
- Contratos: — (`knowledge/tech/contracts.md`).
- Dependencias: ninguna.
- UI: subclases delgadas registradas en `APP_FORMS`; estado en servicios root; incluir `<app-expediente-drawer />`.
- Riesgos / legacy: Posibles defectos de layout o integración con el shell no detectados por tests de componente.

## Scope

- Verificar en navegador: selector de rol (TASK-006, "cambiar rol cambia bandejas y acciones"), expediente drawer (007), crear solicitud (008), consultas/mis solicitudes (009), despacho (010), aprobaciones (011), devueltas (012), tipo de compra (013).
- Confirmar posición/tamaño del drawer (`position: fixed` ≈60 % viewport, máx. 920 px) y ajustar solo si se ve mal.
- Registrar hallazgos como defectos o ajustes menores dentro del alcance de cada TASK.

## Out of scope

- Nuevas funcionalidades.
- Reabrir decisiones de alcance (solo se reportan).

## Acceptance Criteria

- [x] TASK-006: cambiar de rol modifica bandejas y acciones disponibles (TEST de aceptación visual).
- [x] TASK-007: el drawer abre desde Crear solicitud y bandejas; muestra encabezado, línea de tiempo, documentos, versiones y visor PDF; límite PDF ≤ 10 MB visible (TEST-035..038, 044/045).
- [x] TASK-008/009: crear, enviar, cancelar y corregir una solicitud; filtro "pendientes de mi acción" y apertura del expediente.
- [x] TASK-010..013: despacho → ATENDIDO, decisiones de aprobación con observación obligatoria, devueltas (Corregir/Reenviar) y asignación de tipo de compra.
- [x] Cada hallazgo queda documentado en `knowledge/delivery/verification-results-wi-001.md` (no en `implementation-progress.md`, que es fuente original y no se modifica).

## Validation

Ejecutar `ng serve`, recorrer el flujo con los roles semilla ACT-01..06 y adjuntar capturas/notas como evidencia.

Pruebas asociadas: TEST-035..038, TEST-043, TEST-044, TEST-045 (`knowledge/sources/07-testing/test-scenarios.md`).

## Open Questions

- None

## Ownership (refinado; pendiente de confirmación humana antes de `kaddo ready`)

El campo `code:` refleja el código que este WI **puede modificar** para corregir defectos visuales/de integración de TASK-006..013. Refinado contra el árbol real de `src/app/modules/sum-mod/`.

- **Incluido (14 globs):** el selector de rol, las 7 pantallas verificadas (`crear-solicitud`, `consulta-solicitudes`, `mis-solicitudes`, `despacho-recepcion`, `aprobaciones`, `solicitudes-devueltas`, `tipo-compra`), el spec transversal `devueltas-tipocompra-despacho.spec.ts` y los 5 componentes compartidos que esas pantallas usan (`expediente`, `bandeja`, `aprobaciones`, `stock-panel`, `estilos`).
- **Cambio frente a la propuesta original:** se sustituyeron `pages/**` y `shared/**` por directorios nombrados. Así el WI **no** cubre `pages/cotizaciones/**` ni futuras pantallas (`orden-compra`, `recepcion`, `informes`), con lo que no se solapa con WI-002..010.
- **Excluido a propósito:** `services/**`, `domain/**`, `models/**`, `data/**` (el alcance es visual: "Nuevas funcionalidades" está fuera de alcance; si una verificación revela un defecto de lógica, se abre un WI de corrección) y `core/shell/**` (modificar el shell depende de Q-032).
- **Solapamientos que permanecen:** ninguno con otros WI hoy. Si WI-002+ necesitan editar `shared/**`, deberán declararlo en su propio `code:`; WI-001 es de corta duración y debería cerrarse antes.

## Evidencia esperada

- Capturas por pantalla y rol
- Resultado `ng test` / `ng build`

## Definition of Done

- [x] `ng build` y `ng test` pasan.
- [x] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [x] Cada documento generado queda en el expediente (RULE-027) y cada transición en la bitácora (RULE-023).
- [x] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [x] `kaddo guard` sin avisos relevantes.
- [x] Aprendizajes registrados en la sección Learning.

## Learning

The expected behaviour require a good replantation
