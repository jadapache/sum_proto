---
type: feature
id: WI-018
title: >-
  Cotización: operación compartida de Compras, soportes y revisión de la oferta
  con Coordinación, Especialista y servicio
knowledge_level: K1
status: completed
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/services/revision-oferta.service.ts
  - src/app/modules/sum-mod/services/comparativo.service.ts
  - src/app/modules/sum-mod/services/cotizacion.service.ts
  - src/app/modules/sum-mod/pages/cotizaciones/**
  - src/app/modules/sum-mod/domain/requerimiento-state-machine.ts
  - src/app/modules/sum-mod/models/enums.ts
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: 'Replantear la lógica del negocio: roles y estados de la solicitud (D-011)'
source_context: >-
  Cuarto WI de RM-012. Cotización equivale a EN_COTIZACION … EN_CATALOGACION en
  el modelo vigente.
dependencies:
  - WI-017
summary: >-
  El Auxiliar y el Profesional Junior operan la cotización; las ofertas llevan
  soporte y no se seleccionan sin concepto favorable de la Coord. y del
  Especialista y confirmación del servicio
completed_at: '2026-12-11'
telemetry_work_item_id: ada6231f-c581-4832-aa0f-30e8bd3b9c4a
---

# Cotización

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Operación compartida de Compras:** `ACTORES_COMPRAS` (ACT-05 Auxiliar y ACT-10 Profesional Junior) opera tipo de compra, RFQ, ofertas, validación técnica, comparativo, adjudicación y creación de código. La máquina de estados admite a ambos en esas transiciones.
- **Soportes:** cada oferta registra el soporte de la cotización (nombre del archivo, simulado) y queda en el documento del expediente.
- **`RevisionOfertaService`:** revisión de cada oferta con el concepto de la Coord. de Planeación e Insumos Médicos (ACT-11) y del Especialista (ACT-12) —el desfavorable exige motivo— y la confirmación del servicio (WhatsApp, correo o teléfono, con nota) que registra Compras.
- **Compuerta en el comparativo:** `seleccionar` exige la revisión completa de la oferta (`REVISION_PENDIENTE`). Si una oferta se rechaza, Compras elige otra.
- **Pestaña Comparativo:** bloque «Revisión de la oferta seleccionada» con los conceptos, los botones Favorable / No favorable para ACT-11/12 y el registro de la confirmación del servicio para Compras. En EN_COMPARATIVO el actor pendiente incluye a Coordinación y Especialista.
- El comparativo (menor valor como apoyo) y el sobrecosto con aprobación de Gerencia se mantienen.
- Decisión D-012: se retiran ACT-03, ACT-06 y Presidencia de la demo (ver decisions-log).

## Fuera de alcance
- Pasar a Enviado por homólogo con OC sin adjudicación: WI-019.
- Retiro de los estados anteriores y de las pantallas obsoletas: WI-020.
- Adjuntar archivos reales: el soporte es solo el nombre del archivo.

## Verificación
- `ng test`: 347 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: servicio de revisión de ofertas (compuerta, motivo obligatorio, roles, Profesional Junior), pestaña Comparativo (recorrido completo y solo lectura) y máquina (actor pendiente en cotización).
- Sin verificación en navegador (pruebas de DOM en jsdom).

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #18 (feat/wi-018-cotizacion).
- **Commits (1):**
  - `12db6ca` 2026-12-02 feat(wi-018): add offer review with coordination, specialist and service before selection
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 1 commit(s) entre 2026-12-02 y 2026-12-02. Entregado: add offer review with coordination, specialist and service before selection. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
