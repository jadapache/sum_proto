---
type: feature
id: WI-020
title: "Cierre de RM-012: retiro de la máquina de 20 estados, migración de datos y niveles 3–6"
knowledge_level: K1
status: draft
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/domain/migracion-estados.ts"
  - "src/app/modules/sum-mod/shared/estado-flujo.pipe.ts"
  - "src/app/modules/sum-mod/domain/etapas-requerimiento.ts"
  - "src/app/modules/sum-mod/services/requerimiento.service.ts"
created_at: 2026-12-02
source: user
source_title: "Replantear la lógica del negocio: roles y estados de la solicitud (D-011)"
source_context: "Sexto y último WI de RM-012."
dependencies:
  - "WI-019"
summary: "El estado oficial son los cinco; la etapa guarda el paso interno; se retiran Despacho, Solicitudes devueltas y los niveles 3–6; los datos antiguos se migran al leerlos"
---

# Cierre

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Modelo:** `Requerimiento.estado` es siempre uno de los cinco (Pendiente, En Revisión, Cotización, Enviado, Recibido); `etapa` guarda el paso interno (comparativo, OC emitida…) y `cancelacion` es la marca de cierre. Desaparecen `devuelto`, `motivoDevolucion` y `nivelDevolucion`.
- **Motor:** `requerimiento-state-machine.ts` pasa a `etapas-requerimiento.ts` (`EtapasRequerimiento`): sin Despacho (`EN_DESPACHO`, `despachar`), sin `RECHAZADO`/`CANCELADO`. Cancelar procede en Pendiente, En Revisión y Cotización, solo el Servicio y con motivo salvo en borrador; conserva la etapa y las pantallas de proceso ignoran las canceladas (`activas`).
- **Migración de datos:** `migrarRequerimientos` (lectura de `sum.requerimientos.v1`) lleva el estado anterior a estado + etapa (+ marca de cancelación) con `migrarEstado`; los datos vigentes pasan sin cambios. La configuración guardada de niveles de aprobación descarta los niveles 3–6.
- **Pantallas:** se muestran los cinco nombres o «Cancelada» (pipe `estadoFlujo`; el paso interno queda en el `title`). Los filtros de estado usan los cinco más «Cancelada». Transacciones de inventario queda solo con Recepción. Se retira la pantalla Solicitudes devueltas.
- **Niveles 3–6 (D-012/D-013):** se retiran de la semilla, de `AprobacionService` (`setActivo`), el rol ACT-09 y las pantallas PreAprobación, V.B. Dirección, Presidencia y Costos.
- README, guion de demo (recorridos C y D), `rules-and-states.md` y decisions-log (D-013) actualizados.

## Fuera de alcance
- Las entradas del menú espejo de la aplicación real (Solicitudes devueltas, PreAprobación…) permanecen en `menu-data.ts` sin pantalla propia.
- Los estados anteriores solo sobreviven como entrada de la migración (`EstadoAnterior`) y como texto en la trazabilidad ya registrada.

## Verificación
- `ng test`: 343 pruebas en verde; `ng build` sin errores. Pruebas nuevas de migración (`requerimiento-migracion.spec.ts`).
- Sin verificación en navegador.
