---
type: feature
id: WI-027
title: Confirmación en el sistema y aviso manual por correo
knowledge_level: K1
status: completed
phase: now
initiative: RM-013
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/domain/pdf-solicitud.ts
  - src/app/modules/sum-mod/models/form-solicitud.ts
  - src/app/modules/sum-mod/models/requerimiento.model.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - >-
    src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.spec.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
  - src/app/modules/sum-mod/domain/etapas-requerimiento.spec.ts
  - src/app/modules/sum-mod/domain/etapas-requerimiento.ts
  - src/app/modules/sum-mod/services/aviso-solicitante.service.ts
  - src/app/modules/sum-mod/services/revision.service.spec.ts
  - src/app/modules/sum-mod/services/revision.service.ts
  - src/app/modules/sum-mod/testing/revision-oferta.ts
created_at: 2026-12-03T00:00:00.000Z
source: user
source_title: Decisión D-014 / D-015
completed_at: '2026-12-11'
telemetry_work_item_id: f4384678-9f5f-4295-8f96-0e7f8f324f40
---

# WI-027 — Confirmación en el sistema y aviso manual por correo

## Objetivo
Toda confirmación ocurre en el sistema. Se elimina la confirmación del servicio por WhatsApp (medio + nota) en la revisión de solicitud y en la revisión de oferta; no hay confirmación sustituta.

## Alcance
- `servicioConfirmo` sale de las transiciones TR-10b/TR-10c; `RevisionService` y `RevisionOfertaService` ya no exigen confirmación.
- Botón manual «Enviar correo al solicitante» (revisión de solicitud y comparativo de oferta). Nunca se envía solo. Roles: ACT-05, ACT-10, ACT-11, ACT-12. Se encola en el outbox simulado y queda en trazabilidad (`avisoSolicitante`).
- Crear solicitud: campos de contacto (nombre, celular y mail del Jefe del Servicio y del solicitante), precargados con datos de prueba (Julio Florez / 3134231122 / julioflorez@fcv.org). Se guardan en la requisición y salen en el PDF R-DCS 101-01. El correo se valida por formato.
- Fuera de alcance: firma del Jefe del Servicio; los datos reales llegarán al integrar la tabla de Usuarios.

## Verificación
371 pruebas unitarias y `ng build` en verde.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #28 (feat/wi-027-confirmacion-en-sistema).
- **Commits (3):**
  - `4159f56` 2026-12-03 feat(wi-027): add Jefe del Servicio and solicitante contacts to Crear solicitud
  - `c358169` 2026-12-03 feat(wi-027): replace the WhatsApp confirmation with a manual email to the requester
  - `ae26aef` 2026-12-03 docs(wi-027): update the roadmap entry for WI-027
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 3 commit(s) entre 2026-12-03 y 2026-12-03. Entregado: add Jefe del Servicio and solicitante contacts to Crear solicitud; replace the WhatsApp confirmation with a manual email to the requester; update the roadmap entry for WI-027. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
