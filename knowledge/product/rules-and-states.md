---
type: product-rules
project_state: pre-ai
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/02-rules/business-rules.md
  - knowledge/sources/02-rules/state-machine.md
  - knowledge/sources/02-rules/workflow-transitions.md
---

> Índice consolidado. **La fuente de verdad sigue siendo `knowledge/sources/02-rules/`**; este archivo no duplica el detalle (condición, resultado, evidencia, TEST asociado). Estado: `C`=Confirmada, `D`=Documentada, `O`=Observada, `P`=Propuesta, `Pen`=Pendiente.

# Reglas de negocio (RULE-001..031)

| ID | Regla | Estado | Pruebas |
|---|---|---|---|
| RULE-001 | Datos obligatorios del requerimiento | D | TEST-001/002 |
| RULE-002 | Validación de stock en bodegas de la sede | D | TEST-003/004 |
| RULE-003 | Ruta por existencia (despacho vs aprobación; parcial = insuficiente, Q-021) | D/parcial | TEST-003/004/005 |
| RULE-004 | Workflow de firmas: nivel 1 CDA → nivel 2 Gerencia (+ adicionales activos) | **C** (niveles 1–2) | TEST-006/007/008 |
| RULE-005 | RFQ solo con requerimiento aprobado | D | TEST-009 |
| RULE-006 | RFQ multi-proveedor (mínimo exacto Q-015) | D | TEST-010 |
| RULE-007 | Clasificación de insumo nuevo | D | TEST-011/012 |
| RULE-008 | Documentación sanitaria (ficha, INVIMA vigente, UDI si IIB/III; IIA/I = Q-017) | D | TEST-013/014 |
| RULE-009 | Aval técnico del servicio | D | TEST-015 |
| RULE-010 | Sugerencia de menor valor (total con IVA; Q-016 cerrada, D-018) | D | TEST-016 |
| RULE-011 | Justificación obligatoria de sobrecosto | D | TEST-017/018 |
| RULE-012 | Aprobación de sobrecosto por Gerencia | D | TEST-019 |
| RULE-013 | Precondiciones de creación de código | D | TEST-020 |
| RULE-014 | Unicidad de código y código de barras | O | TEST-021 |
| RULE-015 | Activación multisede + asociación de proveedor atómica | D | TEST-022/023 |
| RULE-016 | OC requiere código activo y proveedor asociado | D | TEST-024 |
| RULE-017 | Herencia de datos a la OC | D | TEST-025 |
| RULE-018 | Reservado | — | — |
| RULE-019 | Bloqueo por duplicidad de OC abierta (Q-007 cerrada, D-017: OC emitida con saldo del mismo producto) | D | TEST-026 |
| RULE-020 | Sede/dirección y modalidad de pago obligatorias | D | TEST-027 |
| RULE-021 | Envío asíncrono con reintento (3 intentos PROPUESTO) | D | TEST-028/029 |
| RULE-022 | Cierre por recepción (parcial = Q-020) | D | TEST-030/031 |
| RULE-023 | Trazabilidad por REQ-ID (evento por transición) | D | TEST-032 |
| RULE-024 | Alcance exclusivo: solo insumos tipo 3 | **C** | TEST-033 |
| RULE-025 | Visibilidad del expediente para actores internos (alcance: Q-028) | **C** | TEST-035/036 |
| RULE-026 | Documentos inmutables con versión n+1 | P | TEST-037 |
| RULE-027 | Generación automática de documentos en el expediente | P | TEST-038 |
| RULE-028 | Actor pendiente y tiempo en etapa | P | TEST-036 |
| RULE-029 | Niveles adicionales de aprobación configurables (inactivos por defecto) | Pen | TEST-039 |
| RULE-030 | Tipo de compra antes de RFQ (catálogo provisional, Q-031) | Pen | TEST-040 |
| RULE-031 | Adjuntos: solo PDF, ≤ 10 MB (extensión + MIME + firma `%PDF-`) | **C** (D-008) | TEST-044 |

# Máquina de estados (STATE-001..020, propuesta del prototipo)

`BORRADOR → ENVIADO → (EN_DESPACHO → ATENDIDO) | PENDIENTE_APROBACION → APROBADO → EN_COTIZACION → [EN_VALIDACION_TECNICA] → EN_COMPARATIVO → [PENDIENTE_APROB_SOBRECOSTO] → ADJUDICADO → [EN_CATALOGACION] → EN_ORDEN_COMPRA → OC_EMITIDA → OC_ENVIADA | ERROR_ENVIO → [RECEPCION_PARCIAL] → CERRADO`

Terminales: ATENDIDO, RECHAZADO, CERRADO, CANCELADO. Atributo `devuelto` en BORRADOR (alimenta "Solicitudes Devueltas"). Cancelación posterior a APROBADO: **PENDIENTE** (no especificada). Diagrama, acciones permitidas/prohibidas y actor por estado: `sources/02-rules/state-machine.md`; transiciones TR-01..26: `sources/02-rules/workflow-transitions.md`.

La implementación vigente (D-013): el estado oficial son los cinco de `flujo-compras.ts`; los pasos internos (etapas) y sus transiciones están en `etapas-requerimiento.ts` (`EtapasRequerimiento`, 26 transiciones) y `migracion-estados.ts` relaciona ambos. Los 20 estados de esta tabla ya no existen como estados: son etapas dentro de los cinco.

# Modelo vigente del rediseño (D-015, RM-014)

> Manda sobre lo dicho arriba y en D-011..D-014 donde haya conflicto. Detalle en el plan de implementación del rediseño (secciones 3.1–3.3) y en `knowledge/delivery/work-items/` (WI-030..042).

**Estados (9)** de `Requerimiento.estado` y su etapa en el expediente (6 etapas desde WI-048): Devuelto y Rechazado (Solicitado) · Pendiente (En Aprobación: exige las tres firmas para pasar a En Revisión) · Aprobado y Atendido sin compra (En Revisión) · Verificado y Cotizado (Gestión de Compra) · Orden de Compra (OC Enviada) · Cerrado (Recibido). «Producto Creado» desaparece: la creación del código es interna y el requerimiento sigue en Cotizado.

| Regla vigente | Dónde |
|---|---|
| Tres firmas en orden: Especialista → Jefe del Servicio → Gerencia; cada una guarda usuario, fecha y hora; Gerencia aprueba en lote con modal de firma (RULE-004 ajustada; Calidad no firma) | WI-030, WI-034 |
| Rechazo con observación obligatoria: Especialista o Jefe → Devuelto («Corregir y reenviar» vuelve a Pendiente desde el nivel 1); Gerencia → Rechazado | WI-030, WI-034 |
| Planeación valida por insumo (homólogo, existencias CSH/HIC/ICV, consignación aparte, antecedentes, «¿Cubre la necesidad?»); cubre → Atendido sin compra; no cubre → Verificado | WI-035 |
| El Jefe de Compras asigna Verificados a un Auxiliar (responsable y fecha); el estado no cambia | WI-037 |
| RFQ solo con el requerimiento Verificado y ≥ 1 proveedor; vencimiento = envío + 5 días (supuesto); sin tipo de compra (RULE-030 retirada) | WI-038 |
| Adjudicar → Cotizado; justificación obligatoria solo si no es el menor valor; el sobrecosto no exige aprobación adicional (RULE-011/012 ajustadas) | WI-038 |
| Sin código activo: «Solicitar código»; Tablas Básicas crea y activa en las 4 sedes solo con proveedor adjudicado y soportes completos; solicitud Pendiente / Devuelta / Creada | WI-039 |
| OC duplicada (otra OC abierta del mismo producto) **bloquea**; solo «Ver orden existente» (RULE-019) | WI-040 |
| Recepción total → Cerrado; la OC con saldo 0 deja de bloquear (RULE-022) | WI-041 |
| Identificadores nuevos (requerimiento, OC, código creado por Tablas Básicas) son enteros autoincrementales; los códigos de catálogo existentes (p. ej. `INS-004412`) se mantienen | WI-030, WI-039, WI-040 |
