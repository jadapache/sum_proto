---
type: roadmap
updated_at: 2026-11-30
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/09-implementation/implementation-roadmap.md
  - knowledge/sources/09-implementation/implementation-tasks.md
  - knowledge/sources/09-implementation/implementation-progress.md
---

# sum_prop — Roadmap

> Roadmap **preservado** de `knowledge/sources/09-implementation/` (revisión 3, D-001..D-009). No es una replanificación: mismas fases F0–F11, mismo orden y mismos IDs `TASK-xxx` (el sufijo numérico de `WI-CANDIDATE-xxx` coincide con el TASK original). Estimación original ≈ 63 puntos (1 punto = ½ día), incertidumbre concentrada en TASK-014 y TASK-016.

```mermaid
flowchart LR
  F0[RM-000 P0 de negocio] --> F1[RM-001 Base]
  F1 --> F2[RM-002 Expediente]
  F1 --> F3[RM-003 Crear solicitud + consultas]
  F3 --> F4[RM-004 Despacho]
  F3 --> F5[RM-005 Aprobaciones]
  F5 --> F6[RM-006 Tipo de compra + Cotizaciones]
  F6 --> F7[RM-007 Actualiza productos]
  F7 --> F8[RM-008 Orden de compra]
  F8 --> F9[RM-009 Recepción y cierre]
  F2 --> F9
  F9 --> F10[RM-010 Informes]
  F10 --> F11[RM-011 Pruebas y demo]
```

Leyenda de estado (de `implementation-progress.md`, 2026-11-30): **DONE**, **IN-REVIEW** (tests OK, falta verificación visual en navegador), **IN-PROGRESS**, **Pendiente**, **Bloqueada**.

## Now

Entran primero el cierre de las decisiones P0 y las fases pendientes en orden de dependencia.

## RM-000: P0 de negocio (TASK-000)

- TASK-000 — Resolver o aceptar Q-004, Q-007, Q-016 (Q-029/Q-030 resueltas). Estado: NEEDS-DECISION. No bloquea TASK-001..013; TASK-014 y TASK-016 usan valores PROPUESTO configurables. **Se mantiene como candidato de roadmap (decisión humana, no unidad de implementación).**

## RM-001: Base (TASK-001..006) — completado / en revisión

- TASK-001 DONE · TASK-002 IN-PROGRESS (modelos restantes con su slice) · TASK-003 DONE · TASK-004 IN-PROGRESS (Cotización, OrdenCompra, Correo outbox diferidos a TASK-014/016) · TASK-005 DONE · TASK-006 IN-REVIEW.

## RM-002: Expediente, solicitud, despacho y aprobaciones (TASK-007..013) — en revisión

- TASK-007 expediente drawer IN-REVIEW · TASK-008 crear solicitud IN-REVIEW · TASK-009 consultas IN-REVIEW · TASK-010 despacho IN-REVIEW · TASK-011 aprobaciones IN-REVIEW · TASK-012 devueltas IN-REVIEW · TASK-013 tipo de compra IN-REVIEW.
- WI-CANDIDATE-VERIF-001: Verificación visual en navegador de TASK-006..013 y cierre de sus Acceptance Criteria (cierra los "falta verificación visual" de `implementation-progress.md`; derivado, no estaba en el backlog original).

## RM-006: Cotizaciones y tabulación (TASK-014, prioridad P0, 7 pts, riesgo alto, Q-016)

TASK-014 original es demasiado grande para un Work Item controlable: se **propone dividir** conservando el padre como referencia. El reparto de FEATURE/RULE/TEST entre partes es una propuesta a validar; el total coincide con TASK-014 (FEATURE-006..013, RULE-005..011, TEST-009..018).

- WI-CANDIDATE-014A: RFQ y registro de ofertas — TASK-014 (parte 1) · FEATURE-006/007 · RULE-005..006 · TEST-009/010 · API-009..011
- WI-CANDIDATE-014B: Validación técnica de insumo nuevo y aval — TASK-014 (parte 2) · FEATURE-008..010 · RULE-007..009 · TEST-011..015 · API-012/013
- WI-CANDIDATE-014C: Comparativo/Tabulación, adjudicación y sobrecosto — TASK-014 (parte 3) · FEATURE-011..013 · RULE-010..011 · TEST-016..018 · API-014/015 (depende de Q-016)

## Next

## RM-007: Actualiza productos (TASK-015, P0, 4 pts)

- WI-CANDIDATE-015: Actualiza productos (catalogación, homologación ProductoSede, producto-proveedor) — TASK-015 · FEATURE-015..017 · RULE-013..015 · TEST-020..023 · API-016/017 · depende de TASK-014

## RM-008: Orden de compra (TASK-016, P0, 6 pts, riesgo alto, Q-007)

TASK-016 original se **propone dividir** (padre como referencia).

- WI-CANDIDATE-016A: Orden de compra y bloqueo por duplicidad — TASK-016 (parte 1) · FEATURE-018..020 · RULE-016..020 · TEST-024..027 · API-018/019 (depende de Q-007)
- WI-CANDIDATE-016B: PDF de OC y envío simulado con reintentos — TASK-016 (parte 2) · FEATURE-021..022 · RULE-021 · TEST-028/029 · API-020/021

## RM-009: Recepción y cierre (TASK-017, P0, 2 pts)

- WI-CANDIDATE-017: Pestaña Recepción y cierre — TASK-017 · FEATURE-023/024 · RULE-022 · TEST-030/031 · API-022 · depende de TASK-016

## Later

## RM-010: Informes (TASK-018, P2, 2 pts)

- WI-CANDIDATE-018: Informes de requisiciones (4 variantes, CSV) — TASK-018 · FEATURE-030 · TEST-042

## RM-011: Pruebas, demo y cierre técnico (TASK-019..022)

- WI-CANDIDATE-019: Botón Actualizar, autoguardado y mensajes guía entre etapas — TASK-019 (P1) · TEST-045 · sin atajos ni comandos (D-009)
- WI-CANDIDATE-020: Specs Vitest completos y guion de demo multi-rol — TASK-020 (P0, QA) · 100 % TEST P0
- WI-CANDIDATE-021: README y limpieza de dependencias vestigiales — TASK-021 (P2) · confirmar con líder antes de retirar `@tanstack/angular-hotkeys`
- TASK-022 — `ShellNavigationService` (P2). **Bloqueada por Q-032** (modifica el shell); se mantiene como candidato de roadmap, sin Work Item hasta decisión.

## RM-012: Replanteamiento del flujo de compras (D-011)

Reemplaza la máquina de 20 estados por 5 (Pendiente, En Revisión, Cotización, Enviado, Recibido) y alinea roles y transiciones al proceso real del área. Detalle del flujo y los estados en `knowledge/business/business.md`.

| WI | Alcance |
|---|---|
| WI-015 | Modelo: 5 estados, transiciones, marca de cancelación, roles nuevos y migración de los datos de demo |
| WI-016 | Pendiente: creación, edición antes de la primera firma, firmas electrónicas (sin devolver ni rechazar), cancelación por el Servicio y notificación a Compras |
| WI-017 | En Revisión: validación de existencias/homólogo (Auxiliar + Coord.), confirmación del servicio y las tres salidas |
| WI-018 | Cotización: RFQ, ofertas, soportes, revisión con Coord./servicio/Especialista, comparativo/sobrecosto y creación de código |
| WI-019 | Enviado y Recibido: OC, seguimiento, ingreso a Bodega, informes y cierre |
| WI-020 | Cierre: specs, guion de demo, README y trazabilidad |

## RM-013: Cambio funcional y UX (D-014)

Siete estados (Solicitado, Aprobado, Verificado, Cotizado, Producto Creado, Orden de Compra, Recibido) y rediseño de Crear solicitud, bandeja, aprobación y Expediente según `cambioFuncional.md`.

| WI | Alcance |
|---|---|
| WI-021 | Modelo: siete estados, cadena de cuatro firmas (Especialista, Jefe del Servicio, Gerencia, Analista Junior de Calidad), etapa Verificado y migración |
| WI-022 | Solicitud multi-ítem: grid de insumos solicitados (formato R-DCS 101-01) |
| WI-023 | Quitar la pestaña y la etapa «Validación técnica» del flujo de cotización (los soportes sanitarios se conservan al crear el código) |
| WI-024 | Multi-ítem aguas abajo: RFQ, ofertas, OC con varias líneas, catalogación por insumo y recepción por línea (hecho en la rama feat/wi-024-multi-item-aguas-abajo) |
| WI-025 | Selector de proveedores con búsqueda en RFQ y autofiltro en Ofertas |
| WI-026 | Bandejas: ajuste de opciones del menú, columna de prioridad, orden por encabezado y filtro por tipo de producto |
| WI-027 | Confirmación en el sistema: se elimina la confirmación por WhatsApp, aviso manual por correo al solicitante y contactos del Jefe del Servicio y del solicitante en Crear solicitud |
| WI-028 | Expediente con etapas y badge de estado siempre visibles (absorbido por WI-035, RM-014) |
| WI-029 | Formularios sin desplazamientos (reservado; absorbido por el rediseño de RM-014) |

## RM-014: Rediseño de Suministros (D-015)

Nueve estados, tres firmas y nuevas pantallas según los tableros de `knowledge/delivery/ui-rediseno-suministros` y el plan de implementación. Un WI a la vez, en este orden; el menú «Insumos» (WI-036) se hace después del bloque Requerimientos para no dejar pantallas transitorias.

| WI | Alcance | Estado |
|---|---|---|
| WI-030 | Modelo: nueve estados, tres firmas, roles nuevos (Jefe de Compras, Tablas Básicas), sin tipo de compra ni sobrecosto, ID numérico | Hecho (fusionado en main) |
| WI-031 | Componentes compartidos de grilla: selección múltiple, orden por encabezado, acción por fila, chip de estado, tiempo en etapa, paginación | Hecho (fusionado en main) |
| WI-032 | Requerimientos › Consultar | Hecho (fusionado en main) |
| WI-033 | Pestaña «Requerimiento» (crear/editar) y modal «Listado de atenciones» | Hecho (fusionado en main) |
| WI-034 | Aprobación en lote, modal de firma y rechazo | Hecho (fusionado en main) |
| WI-035 | Expediente (panel lateral) con validación de Planeación | Hecho (fusionado en main) |
| WI-036 | Menú y registro de pantallas: sección «Insumos» | Hecho (fusionado en main) |
| WI-037 | Asignación del Jefe de Compras | Hecho (fusionado en main) |
| WI-038 | Cotizaciones: lista y espacio por requerimiento | Hecho (fusionado en main) |
| WI-039 | Solicitudes de código (Tablas Básicas) | Hecho (fusionado en main) |
| WI-040 | Orden de compra asistida y duplicidad bloqueante | Hecho (fusionado en main) |
| WI-041 | Recepción en bodega y cierre | Hecho (fusionado en main) |
| WI-042 | Cierre: datos demo, guion, verificación visual y documentación | Hecho (fusionado en main) |
| WI-043 | Correcciones de la verificación visual del rediseño | Hecho (fusionado en main) |
| WI-044 | Diferencias menores detectadas en la verificación (PR #45) | Hecho (fusionado en main) |
| WI-045 | Formulario: ubicación y nombre del ítem (PR #46) | Hecho (fusionado en main) |
| WI-046 | Retiro del precio estimado y ajuste de columnas (PR #47, cambio incompatible) | Hecho (fusionado en main) |
| WI-047 | PDF con formato institucional (PR #48) | Hecho (fusionado en main) |
| WI-048 | Ajustes de UI y funcionales: expediente en Cotización, OC editable con ubicación, etapa En Aprobación (PR #52) | Hecho (PR #52) |

WI-024 (multi-ítem aguas abajo) se entregó aparte del rediseño (RM-013), porque WI-038/WI-040 quedaron de una sola línea; WI-028 (expediente con etapas visibles) por WI-035; WI-029 queda absorbido por el rediseño (D-015).

## Dependencias entre candidatos
014A → 014B → 014C → 015 → 016A → 016B → 017 → 018 → 020; 019 depende de las pantallas 007–018; 021 independiente.

## Discrepancias detectadas respecto al backlog original
Ver `knowledge/delivery/transition-report.md` (sección Roadmap).
