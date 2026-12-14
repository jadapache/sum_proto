---
type: feature
id: WI-021
title: Siete estados de la solicitud y cadena de cuatro firmas (D-014)
knowledge_level: K1
status: completed
phase: now
initiative: RM-013
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/domain/flujo-compras.ts
  - src/app/modules/sum-mod/domain/migracion-estados.ts
  - src/app/modules/sum-mod/domain/etapas-requerimiento.ts
  - src/app/modules/sum-mod/services/revision.service.ts
  - src/app/modules/sum-mod/services/requerimiento.service.ts
created_at: 2026-12-02T00:00:00.000Z
source: user
source_title: 'Cambio funcional: estados, Crear solicitud y UX (cambioFuncional.md)'
source_context: Primer WI de RM-013.
dependencies:
  - WI-020
summary: >-
  El estado oficial pasa de cinco a siete; cadena de cuatro firmas; se agrega la
  etapa Verificado; los datos guardados recalculan el estado desde la etapa
completed_at: '2026-12-11'
telemetry_work_item_id: 65bf5f45-91b5-492c-8d8d-a63bbce4f0c2
---

# Siete estados

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Vocabulario:** `EstadoFlujo` = Solicitado, Aprobado, Verificado, Cotizado, Producto Creado, Orden de Compra, Recibido. `flujo-compras.ts` queda solo con el vocabulario, la marca de cancelación y `estaCerrada`; se retira su tabla de transiciones, que duplicaba al motor de etapas y no se usaba.
- **Mapeo etapa → estado** (`estadoDeEtapa`): BORRADOR, ENVIADO, PENDIENTE_APROBACION → Solicitado; APROBADO → Aprobado; VERIFICADO → Verificado; EN_COTIZACION … ADJUDICADO → Cotizado; EN_CATALOGACION → Producto Creado; EN_ORDEN_COMPRA … RECEPCION_PARCIAL → Orden de Compra; ATENDIDO y CERRADO → Recibido.
- **Etapa nueva VERIFICADO** (TR-10d `verificar`): exige la validación de Compras y de la Coord. de Planeación e Insumos Médicos y el tipo de compra. La RFQ solo sale de VERIFICADO.
- **Pantalla «Solicitudes por verificar»:** la salida «Cotización» ahora verifica la solicitud y explica qué falta.
- **Cadena de firmas (Solicitado → Aprobado):** cuatro niveles en este orden: Especialista (ACT-12), Jefe del Servicio (ACT-13), Gerencia (ACT-04) y Analista Junior de Calidad (ACT-14). Roles y usuarios demo nuevos (`jefe`, `calidad`); el Jefe del Servicio ve solo su ubicación. El Profesional Junior ya no firma: inicia la validación cuando están las cuatro firmas. Una sola pantalla «Aprobar solicitud» cuyo nivel lo define el rol activo; se retiran «Visto bueno» (Suministros y Requisiciones). La configuración de niveles guardada pasa a la clave `v2`.
- **Migración:** los datos con etapa recalculan el estado con el vocabulario nuevo; los del modelo de 20 estados migran como antes.

## Fuera de alcance
- Aprobación masiva por casillas: WI-026.
- Crear solicitud, bandeja, Expediente: WI-022 a WI-027.

## Verificación
- `ng test`: 336 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas o ajustadas: mapeo etapa → estado, TR-10d, migración, servicio de revisión y los flujos completos con el paso de verificación.
- Sin verificación en navegador.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #22 (feat/wi-021-siete-estados).
- **Commits (2):**
  - `10e1fd5` 2026-12-02 feat(wi-021): move the request flow to seven states with a verified step
  - `46827f1` 2026-12-02 feat(wi-021): add the four-step signature chain and the new approver roles
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.
- **Nota:** parte de lo entregado fue reemplazado por el rediseño (D-015); el comportamiento vigente está en los WI-030..WI-042.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-02 y 2026-12-02. Entregado: move the request flow to seven states with a verified step; add the four-step signature chain and the new approver roles. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento. Parte de lo entregado fue reemplazado por el rediseño (D-015).
