# A16 — Máquina de estados del requerimiento (PROPUESTA para el prototipo)
Estados propios del prototipo; el mapeo a IndEstado legado está en `03-domain/legacy-data-mapping.md` (INFERIDO).

```mermaid
stateDiagram-v2
  [*] --> BORRADOR
  BORRADOR --> ENVIADO: enviar (RULE-001)
  BORRADOR --> CANCELADO: cancelar
  ENVIADO --> EN_DESPACHO: stock suficiente (RULE-003)
  ENVIADO --> PENDIENTE_APROBACION: sin stock
  EN_DESPACHO --> ATENDIDO: despacho registrado
  PENDIENTE_APROBACION --> PENDIENTE_APROBACION: firma nivel n (no final)
  PENDIENTE_APROBACION --> APROBADO: firma final
  PENDIENTE_APROBACION --> RECHAZADO: rechazar
  PENDIENTE_APROBACION --> BORRADOR: devolver
  APROBADO --> EN_COTIZACION: RFQ enviada (RULE-005)
  EN_COTIZACION --> EN_VALIDACION_TECNICA: insumo nuevo (RULE-007)
  EN_VALIDACION_TECNICA --> EN_COMPARATIVO: docs + aval (RULE-008/009)
  EN_COTIZACION --> EN_COMPARATIVO: insumo existente
  EN_COMPARATIVO --> PENDIENTE_APROB_SOBRECOSTO: selección ≠ menor + justificación
  PENDIENTE_APROB_SOBRECOSTO --> EN_COMPARATIVO: rechazo
  PENDIENTE_APROB_SOBRECOSTO --> ADJUDICADO: aprobación
  EN_COMPARATIVO --> ADJUDICADO: selección = menor
  ADJUDICADO --> EN_CATALOGACION: requiere código
  EN_CATALOGACION --> EN_ORDEN_COMPRA: código activo + proveedor
  ADJUDICADO --> EN_ORDEN_COMPRA: código existente
  EN_ORDEN_COMPRA --> OC_EMITIDA: OC generada sin duplicidad
  OC_EMITIDA --> OC_ENVIADA: envío OK
  OC_EMITIDA --> ERROR_ENVIO: reintentos agotados
  ERROR_ENVIO --> OC_EMITIDA: reenviar
  OC_ENVIADA --> RECEPCION_PARCIAL: recepción parcial
  RECEPCION_PARCIAL --> CERRADO: recepción completa
  OC_ENVIADA --> CERRADO: recepción completa
  ATENDIDO --> [*]
  CERRADO --> [*]
  RECHAZADO --> [*]
  CANCELADO --> [*]
```

| ID | Estado | Descripción | Acciones permitidas | Prohibidas | Actor | Terminal |
|---|---|---|---|---|---|---|
| STATE-001 | BORRADOR | Creado, editable | Editar, enviar, cancelar | Aprobar, RFQ | ACT-01 | No |
| STATE-002 | ENVIADO | Validación de stock en curso (transitorio) | — | Editar | ACT-08 | No |
| STATE-003 | EN_DESPACHO | Atención por bodega | Registrar despacho | RFQ | ACT-02 | No |
| STATE-004 | ATENDIDO | Despachado sin compra | Consultar | Todo cambio | — | Sí |
| STATE-005 | PENDIENTE_APROBACION | Workflow de firmas | Aprobar, rechazar, devolver | Editar, RFQ | ACT-03/04 | No |
| STATE-006 | APROBADO | Habilitado para compra | Crear RFQ | Editar | ACT-05 | No |
| STATE-007 | RECHAZADO | Rechazado en firmas | Consultar | — | — | Sí |
| STATE-008 | EN_COTIZACION | RFQ enviada, recibiendo ofertas | Registrar ofertas, cerrar RFQ | Adjudicar | ACT-05 | No |
| STATE-009 | EN_VALIDACION_TECNICA | Insumo nuevo: docs + aval | Cargar docs, otorgar aval | Adjudicar | ACT-06, ACT-01 | No |
| STATE-010 | EN_COMPARATIVO | Comparativo disponible | Seleccionar, justificar, adjudicar | Crear OC | ACT-05 | No |
| STATE-011 | PENDIENTE_APROB_SOBRECOSTO | Espera Gerencia | Aprobar/rechazar | Adjudicar | ACT-04 | No |
| STATE-012 | ADJUDICADO | Proveedor definido | Crear código / pasar a OC | — | ACT-05/06 | No |
| STATE-013 | EN_CATALOGACION | Creación de código | Crear, homologar, asociar | Crear OC | ACT-06 | No |
| STATE-014 | EN_ORDEN_COMPRA | OC en preparación | Generar, parametrizar | — | ACT-05 | No |
| STATE-015 | OC_EMITIDA | OC generada, envío en cola | Reintentar | Editar OC | ACT-08 | No |
| STATE-016 | OC_ENVIADA | OC entregada al proveedor | Registrar recepción | — | ACT-02 | No |
| STATE-017 | ERROR_ENVIO | Reintentos agotados | Reenviar | — | ACT-05 | No |
| STATE-018 | RECEPCION_PARCIAL | Recibido parcialmente (Q-020) | Registrar recepción | — | ACT-02 | No |
| STATE-019 | CERRADO | Ciclo completo | Consultar | — | — | Sí |
| STATE-020 | CANCELADO | Cancelado en borrador | Consultar | — | — | Sí |

Cancelación posterior a APROBADO: **PENDIENTE** (no especificada en SRC-001).

**Notas de la revisión 3**
- BORRADOR tiene un atributo `devuelto` (con motivo y nivel que devolvió): esos requerimientos aparecen en *Actualizar Solicitudes Devueltas* (FEATURE-029).
- En PENDIENTE_APROBACION el nivel vigente puede ser 1, 2 o un nivel adicional activo (RULE-029); el estado no cambia entre niveles.
- APROBADO exige tipo de compra asignado antes de TR-10 (RULE-030).
- La columna **Actor** es la fuente del "actor pendiente" que muestra el expediente (RULE-028).
