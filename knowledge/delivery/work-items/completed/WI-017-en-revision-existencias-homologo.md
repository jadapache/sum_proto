---
type: feature
id: WI-017
title: >-
  En Revisión: validación de existencias y homólogo, confirmación del servicio y
  tres salidas
knowledge_level: K1
status: completed
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/services/revision.service.ts
  - src/app/modules/sum-mod/pages/revision-solicitudes/**
  - src/app/modules/sum-mod/domain/requerimiento-state-machine.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: 'Replantear la lógica del negocio: roles y estados de la solicitud (D-011)'
source_context: Tercer WI de RM-012. En Revisión equivale a APROBADO en el modelo vigente.
dependencies:
  - WI-016
summary: >-
  Compras y la Coord. de Planeación validan existencias u homólogo, el servicio
  confirma y la revisión cierra por existencias, homólogo o cotización
completed_at: '2026-12-11'
telemetry_work_item_id: 05bc167f-ce1f-4717-a464-809c59f5c429
---

# En Revisión

> Type: feature · Level: K1 · Estado: draft

## Alcance
- `enviar` ya **no desvía a Despacho** por stock: toda solicitud queda Pendiente de firmas. La existencia se muestra solo como dato informativo.
- `RevisionService`: validaciones de existencia u homólogo por el Auxiliar/Profesional Junior (ACT-05/ACT-10) y por la Coord. de Planeación e Insumos Médicos (ACT-11); confirmación del servicio (WhatsApp, correo o teléfono) con nota obligatoria como evidencia.
- Tres salidas, que ejecuta Compras (ACT-05/ACT-10):
  - Existencias confirmadas (ambas validaciones «Hay» + servicio) → atendida (Recibido), TR-10b.
  - Homólogo confirmado (ambas validaciones + servicio) → orden de compra, TR-10c.
  - Sin existencias ni homólogo → cotización: sigue por Tipo de compra y RFQ.
- Pantalla «Solicitudes en revisión» registrada en `mnu_sum_proc_soli_spen` (Solicitudes pendientes).
- Usuarios demo: `junior` (ACT-10), `coordinacion` (ACT-11) y `especialista` (ACT-12); ACT-05 pasa a «Auxiliar de Compras».

## Fuera de alcance
- La OC por homólogo exige adjudicación y código: se completa en WI-019 (Enviado y Recibido).
- Rol del Especialista en la validación de ofertas: WI-018.
- Retiro de la pantalla de Despacho y de los estados anteriores: WI-020.

## Verificación
- `ng test`: 339 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: servicio (validaciones, salidas, roles, estado), pantalla (recorrido de existencias, solo lectura) y máquina (TR-10b/TR-10c).
- Sin verificación en navegador (pruebas de DOM en jsdom).

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #17 (feat/wi-017-en-revision).
- **Commits (5):**
  - `b6325ed` 2026-12-01 feat(wi-017): add review stage with existence and homologue validation and three exits
  - `953634c` 2026-12-02 fix(wi-017): remove presidencia role from the suministros flow
  - `fc8054b` 2026-12-02 refactor(wi-017): merge junior cda and code analyst roles into compras roles
  - `1b2e254` 2026-12-02 feat(wi-017): open role combobox from the user card and drop demo suffix
  - `72f3c61` 2026-12-02 feat(wi-017): drop actor code from role dropdown options
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 5 commit(s) entre 2026-12-01 y 2026-12-02. Entregado: add review stage with existence and homologue validation and three exits; remove presidencia role from the suministros flow; merge junior cda and code analyst roles into compras roles; open role combobox from the user card and drop demo suffix; drop actor code from role dropdown options. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
