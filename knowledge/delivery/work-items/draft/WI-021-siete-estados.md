---
type: feature
id: WI-021
title: "Siete estados de la solicitud y cadena de cuatro firmas (D-014)"
knowledge_level: K1
status: draft
phase: now
initiative: RM-013
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/domain/flujo-compras.ts"
  - "src/app/modules/sum-mod/domain/migracion-estados.ts"
  - "src/app/modules/sum-mod/domain/etapas-requerimiento.ts"
  - "src/app/modules/sum-mod/services/revision.service.ts"
  - "src/app/modules/sum-mod/services/requerimiento.service.ts"
created_at: 2026-12-02
source: user
source_title: "Cambio funcional: estados, Crear solicitud y UX (cambioFuncional.md)"
source_context: "Primer WI de RM-013."
dependencies:
  - "WI-020"
summary: "El estado oficial pasa de cinco a siete; cadena de cuatro firmas; se agrega la etapa Verificado; los datos guardados recalculan el estado desde la etapa"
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
