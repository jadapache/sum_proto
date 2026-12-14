---
type: feature
id: WI-015
title: 'Modelo del flujo de compras: cinco estados, transiciones y roles nuevos'
knowledge_level: K1
status: completed
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/domain/flujo-compras.ts
  - src/app/modules/sum-mod/domain/flujo-compras.spec.ts
  - src/app/modules/sum-mod/domain/migracion-estados.ts
  - src/app/modules/sum-mod/models/enums.ts
created_at: 2026-12-01T00:00:00.000Z
source: user
source_title: 'Replantear la lógica de negocio: roles y estados de la solicitud'
source_context: >-
  D-011 y RM-012 en knowledge/business/business.md. Primer WI de la serie: solo
  capa de dominio.
dependencies: []
summary: >-
  Máquina de estados pura de cinco estados con firmas en Pendiente, cancelación
  como marca de cierre, roles ACT-10..12 y migración de los 20 estados
  anteriores
completed_at: '2026-12-11'
telemetry_work_item_id: a2cc5e5b-f4d0-421c-8c85-d5b636167407
---

# Modelo del flujo de compras (cinco estados)

> Type: feature · Level: K1 · Estado: draft

## Contexto
El flujo vigente del área (D-011) tiene cinco estados —Pendiente, En Revisión, Cotización, Enviado, Recibido—, sin devolución ni rechazo; solo el Servicio cancela. Las firmas electrónicas ocurren dentro de Pendiente.

## Alcance
- `domain/flujo-compras.ts`: estados, eventos, tabla de transiciones con actor y condiciones, `transicionar`, `eventosDisponibles`, `estaCerrada`, `siguienteNivelFirma`, `FlujoError`.
- Cancelación como **marca de cierre** (`MarcaCancelacion`: fecha, motivo, actor, usuario) que conserva el último estado; solo antes de emitir la OC.
- `models/enums.ts`: ACT-05 = Auxiliar de Compras; nuevos ACT-10 (Profesional Junior de Compras), ACT-11 (Coord. Planeación e Insumos Médicos) y ACT-12 (Especialista).
- `domain/migracion-estados.ts`: equivalencia de los 20 estados anteriores a los 5 nuevos (rechazada/cancelada → marca sobre el último estado).

## Estrategia de convivencia
La máquina anterior (`requerimiento-state-machine.ts`) **no se toca** en este WI: servicios y pantallas siguen funcionando. WI-016..WI-019 migran cada etapa a la nueva; WI-020 retira el modelo anterior y aplica `migrarEstado` a los datos de demo y a IndexedDB.

## Supuestos
- La última firma pasa automáticamente a En Revisión.
- Cancelar: solo ACT-01, con motivo, desde Pendiente, En Revisión o Cotización (no con OC enviada ni recibida).
- Firman ACT-03, ACT-04 y ACT-09 (niveles actuales sin cambio).
- Las salidas de En Revisión las ejecutan ACT-05, ACT-10 y ACT-11; el ingreso a Bodega, ACT-02.

## Verificación
- `flujo-compras.spec.ts` (20 pruebas): firmas, tres salidas, OC, recepción, cancelación, cierre y migración.
- `ng test`: 333 pruebas en verde.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #15 (feat/wi-015-modelo-flujo-cinco-estados).
- **Commits (1):**
  - `6a7259d` 2026-12-01 feat(wi-015): add five-state purchase flow model and new roles
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: add five-state purchase flow model and new roles. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
