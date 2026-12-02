---
type: feature
id: WI-020
title: "Cierre de RM-012: nombres de los cinco estados en pantalla, README y guion de demo"
knowledge_level: K1
status: draft
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/domain/migracion-estados.ts"
  - "src/app/modules/sum-mod/shared/estado-flujo.pipe.ts"
created_at: 2026-12-02
source: user
source_title: "Replantear la lógica del negocio: roles y estados de la solicitud (D-011)"
source_context: "Sexto y último WI de RM-012."
dependencies:
  - "WI-019"
summary: "Las pantallas muestran los cinco estados del flujo; README y guion de demo describen el flujo vigente"
---

# Cierre

> Type: feature · Level: K1 · Estado: draft

## Alcance
- `etiquetaEstado` y el pipe `estadoFlujo`: las pantallas (crear solicitud, bandejas Mis solicitudes y Consulta, expediente, envío y recepción) muestran Pendiente / En Revisión / Cotización / Enviado / Recibido, o «Cancelada». El estado interno detallado queda en el `title` de la etiqueta y en `data-estado`.
- README: sección «Proceso de compra» reescrita con los cinco estados, sin devolución ni rechazo.
- Guion de demo: recorrido C (existencias u homólogo) y D (cancelación) actualizados.

## Fuera de alcance (decisión pendiente)
- Retiro del modelo interno de 20 estados y de las pantallas Despacho y Solicitudes devueltas: forman parte del menú espejo de la aplicación real y del modelo persistido; se conservan hasta que se decida.
- Migración de datos de demo e IndexedDB con `migrarEstado`: la función existe y está probada, pero aún no se aplica al leer datos.
- Limpieza de los niveles 3–6 (Presidencia) de Requisiciones.

## Verificación
- `ng test` y `ng build` en verde. Sin verificación en navegador.
