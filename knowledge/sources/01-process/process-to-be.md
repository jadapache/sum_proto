# A12 — Proceso TO-BE (prototipo)
Fuente: SRC-001 (DOCUMENTADO) + decisiones PROPUESTAS marcadas. **El ID de requerimiento (REQ-ID) se conserva en todas las entidades derivadas** (RFQ, cotización, comparativo, solicitud de código, OC, recepción).

```mermaid
flowchart TD
  subgraph C1[Carril 1 · Requerimiento]
    S0[Necesidad / alerta rotación] --> S1[Formulario web nativo]
    S1 --> S2[Validación stock + antecedentes]
    S2 --> D1{¿Existencia?}
    D1 -- Sí --> S3[Despacho / traslado interno] --> FIN1((Atendido))
    D1 -- No --> S4[Workflow firmas CDA → Gerencia]
  end
  subgraph C2[Carril 2 · Cotización y aval]
    S4 --> S5[RFQ electrónica a proveedores]
    S5 --> D2{¿Insumo nuevo?}
    D2 -- Sí --> S6[Ficha técnica + INVIMA + UDI si IIB/III] --> S7[Aval técnico servicio] --> S8
    D2 -- No --> S8[Comparativo automático]
    S8 --> D3{¿Seleccionada = menor valor?}
    D3 -- Sí --> S9[Adjudicación]
    D3 -- No --> S10[Justificación] --> S11[Aprobación sobrecosto Gerencia] --> S9
  end
  subgraph C3[Carril 3 · Códigos]
    S9 --> D4{¿Requiere código nuevo?}
    D4 -- Sí --> S12[Creación única en catálogo] --> S13[Homologación/activación multisede] --> S14[Asociación producto-proveedor] --> S15
    D4 -- No --> S15
  end
  subgraph C4[Carril 4 · OC y cierre]
    S15[OC asistida] --> D5{¿OC abierta duplicada?}
    D5 -- Sí --> B1[Bloqueo con detalle OC previa y saldos]
    D5 -- No --> S16[Sede de entrega + modalidad de pago] --> S17[Envío asíncrono PDF con reintento] --> S18[Recepción en bodega] --> FIN2((Cerrado))
  end
```

| PROC | Etapa | Automatización | Validación / bloqueo | Feature |
|---|---|---|---|---|
| PROC-001 | Registro | Formulario nativo con modalidad (constante/puntual), cantidad, justificación, impacto clínico | Campos obligatorios (RULE-001) | FEATURE-001 |
| PROC-002 | Stock y antecedentes | Consulta en línea bodegas sede | Ruta automática (RULE-002/003) | FEATURE-002/003/004 |
| PROC-003 | Aprobación | Workflow digital | RFQ solo con firmas (RULE-005) | FEATURE-005 |
| PROC-004 | Cotización y aval | RFQ, registro de ofertas, documentos | Docs y aval obligatorios para nuevo (RULE-007/008/009) | FEATURE-006..010 |
| PROC-005 | Comparativo y adjudicación | Sugerencia de menor valor | Sobrecosto exige justificación + aprobación (RULE-010/011/012) | FEATURE-011..014 |
| PROC-006 | Catalogación | Creación única + multisede + proveedor | No crear código sin adjudicación/soportes (RULE-013) | FEATURE-015..017 |
| PROC-007 | OC | Generación con herencia de datos | Duplicidad bloqueante; código activo (RULE-016/017) | FEATURE-018..022 |
| PROC-008 | Recepción y cierre | Registro de ingreso | Cierre automático (RULE-021) | FEATURE-023..025 |

Estados: ver `02-rules/state-machine.md`.

## Incorporación del módulo Requisiciones (D-004) y gestión documental (D-006)
Las etapas del módulo web Requisiciones se integran **al mismo requerimiento** (mismo REQ-ID); sus opciones de menú son puertas de entrada alternativas a las mismas bandejas:

| Etapa Requisiciones | Equivalente TO-BE | Estado / feature | Estado de la decisión |
|---|---|---|---|
| Crear Solicitudes | Registro (formulario único de Suministros) | BORRADOR · FEATURE-001 | D-003 |
| Visto Bueno | Firma nivel 1 Prof. Junior CDA | PENDIENTE_APROBACION · FEATURE-005 | D-005 |
| Aprobación | Firma nivel 2 Gerencia (+ sobrecosto) | PENDIENTE_APROBACION · FEATURE-005/014 | D-005 |
| PreAprobación, V.B Dirección/Gerencia, Aprobación Presidencia, V.B Costos y Presupuesto | Niveles adicionales configurables (desactivados por defecto) | FEATURE-027 | Q-027 |
| Actualizar Solicitudes Devueltas | Corrección tras "Devolver" | BORRADOR (devuelto) · FEATURE-029 | PROPUESTO |
| Tipo de Compra | Clasificación por Compras antes de la RFQ | APROBADO · FEATURE-028 | Q-031 |
| Tabulaciones | Cuadro comparativo | EN_COMPARATIVO · FEATURE-011 | PROPUESTO |
| Mis Solicitudes | Expediente documental | todos · FEATURE-026 | D-006 |
| Informes | Consolidados y listados | FEATURE-030 | PROPUESTO |

**Expediente documental (D-006):** cada requerimiento tiene un expediente que cualquier actor puede abrir en cualquier momento (botón Expediente en cualquier pantalla del proceso o búsqueda por REQ-ID en Mis Solicitudes y Consultas › Solicitudes; se muestra como panel lateral). Muestra: estado actual, etapa, **actor/rol que tiene la acción pendiente** y desde cuándo, línea de tiempo de firmas y transiciones, y todos los documentos del ciclo (formulario, cotizaciones, ficha técnica, INVIMA, UDI, aval, comparativo/tabulación, justificación y aprobación de sobrecosto, OC en PDF, intentos de envío, recepciones), con versión, autor y fecha.
