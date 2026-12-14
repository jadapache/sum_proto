---
type: feature
id: WI-019
title: 'Enviado: orden de compra por homólogo sin adjudicación ni código nuevo'
knowledge_level: K1
status: completed
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/services/orden-compra.service.ts
  - src/app/modules/sum-mod/models/orden-compra.model.ts
  - src/app/modules/sum-mod/pages/orden-compra/**
  - src/app/modules/sum-mod/domain/requerimiento-state-machine.ts
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: 'Replantear la lógica del negocio: roles y estados de la solicitud (D-011)'
source_context: >-
  Quinto WI de RM-012. Enviado equivale a EN_ORDEN_COMPRA … OC_ENVIADA en el
  modelo vigente.
dependencies:
  - WI-018
summary: >-
  Cuando En Revisión confirma el homólogo, Compras emite la OC fijando proveedor
  y valor, sin comparativo, adjudicación ni creación de código
completed_at: '2026-12-11'
telemetry_work_item_id: 0d4a3d60-fecc-40e2-b7d1-f9f6f233d7cc
---

# Enviado

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **OC por homólogo:** una solicitud que sale de En Revisión por homólogo llega a la OC sin adjudicación. `OrdenCompraService.esHomologo` la reconoce; `generarBorrador` recibe proveedor, valor unitario e IVA (`DatosHomologoOC`) y marca la OC con `origen: 'HOMOLOGO'`. La ruta con adjudicación no cambia (`origen: 'ADJUDICACION'`).
- **Códigos sembrados:** en el homólogo de un código del catálogo vigente no se exige asociación proveedor‑insumo (el catálogo sembrado no registra proveedores); sí se exigen código activo, duplicidad y datos de entrega/pago.
- **Roles:** el Profesional Junior (ACT-10) también prepara y emite la OC (máquina de estados y servicio).
- **Pantalla Orden de compra:** chip «Por homólogo» y campos de proveedor, valor e IVA antes de «Preparar OC».
- Envío, recepción en Bodega y cierre conservan su lógica vigente (EN_ORDEN_COMPRA → OC_ENVIADA → ATENDIDO/CERRADO ≈ Enviado → Recibido).

## Fuera de alcance
- Envío de la OC solo por Auxiliar (ACT-05): sin cambio.
- Unificación de nombres de estado, retiro de lo obsoleto y migración de datos: WI-020.

## Verificación
- `ng test` y `ng build` en verde; pruebas nuevas en `orden-compra-homologo.service.spec.ts`.
- Sin verificación en navegador.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #19 (feat/wi-019-enviado-recibido).
- **Commits (1):**
  - `18be94a` 2026-12-02 feat(wi-019): add purchase order by homologue without award or new code
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-02 y 2026-12-02. Entregado: add purchase order by homologue without award or new code. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
