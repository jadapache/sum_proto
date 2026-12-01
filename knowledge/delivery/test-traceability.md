# Trazabilidad TEST ↔ RULE ↔ spec

> Generado en WI-011 a partir de `knowledge/sources/07-testing/test-scenarios.md` y de las etiquetas `TEST-0NN` en los archivos `*.spec.ts`. Regenerar al agregar o renombrar pruebas.

| TEST | Escenario | Regla | Spec(s) que lo cubren |
|---|---|---|---|
| TEST-001 | Registro válido | RULE-001 | `pages/crear-solicitud/crear-solicitud.component.spec.ts` |
| TEST-002 | Campos faltantes | RULE-001 | `pages/crear-solicitud/crear-solicitud.component.spec.ts` |
| TEST-003 | Stock disponible | RULE-003 | `pages/devueltas-tipocompra-despacho.spec.ts`, `services/despacho-tipocompra.service.spec.ts` |
| TEST-004 | Stock no disponible | RULE-003 | `pages/crear-solicitud/crear-solicitud.component.spec.ts` |
| TEST-005 | Stock parcial | RULE-003 | `pages/crear-solicitud/crear-solicitud.component.spec.ts` |
| TEST-006 | Requerimiento aprobado | RULE-004 | `services/aprobacion-flujo.service.spec.ts` |
| TEST-007 | Rechazado | RULE-004 | `pages/aprobaciones/aprobaciones.spec.ts`, `services/aprobacion-flujo.service.spec.ts` |
| TEST-008 | Sin aprobación / rol incorrecto | RULE-004 | `pages/aprobaciones/aprobaciones.spec.ts`, `services/aprobacion-flujo.service.spec.ts` |
| TEST-009 | RFQ sin aprobación | RULE-005 | `services/cotizacion.service.spec.ts`, `services/flujo-completo.spec.ts` |
| TEST-010 | RFQ válida | RULE-006 | `services/cotizacion.service.spec.ts`, `services/flujo-completo.spec.ts` |
| TEST-011 | Insumo nuevo | RULE-007 | `services/flujo-completo.spec.ts`, `services/validacion-tecnica.service.spec.ts` |
| TEST-012 | Insumo existente | RULE-007 | `services/flujo-completo.spec.ts` |
| TEST-013 | Documentación incompleta | RULE-008 | `services/validacion-tecnica.service.spec.ts` |
| TEST-014 | INVIMA vencido | RULE-008 | `services/validacion-tecnica.service.spec.ts` |
| TEST-015 | Aval técnico pendiente | RULE-009 | `services/validacion-tecnica.service.spec.ts` |
| TEST-016 | Oferta de menor valor | RULE-010 | `services/comparativo.service.spec.ts` |
| TEST-017 | Oferta con sobrecosto | RULE-011 | `services/comparativo.service.spec.ts`, `services/flujo-completo.spec.ts` |
| TEST-018 | Sobrecosto sin justificación | RULE-011 | `services/comparativo.service.spec.ts` |
| TEST-019 | Sobrecosto sin aprobación / rechazado | RULE-012 | `pages/aprobaciones/aprobaciones.spec.ts`, `services/aprobacion-flujo.service.spec.ts`, `services/comparativo.service.spec.ts` |
| TEST-020 | Código nuevo | RULE-013 | `services/catalogacion.service.spec.ts` |
| TEST-021 | Código existente / duplicado | RULE-014 | `services/catalogacion.service.spec.ts` |
| TEST-022 | Homologación | RULE-015 | `services/catalogacion.service.spec.ts` |
| TEST-023 | Asociación producto-proveedor | RULE-015 | `services/catalogacion.service.spec.ts` |
| TEST-024 | OC sin código activo | RULE-016 | `services/orden-compra.service.spec.ts` |
| TEST-025 | Herencia | RULE-017 | `services/orden-compra.service.spec.ts` |
| TEST-026 | OC duplicada | RULE-019 | `services/orden-compra.service.spec.ts` |
| TEST-027 | Parametrización incompleta | RULE-020 | `services/orden-compra.service.spec.ts` |
| TEST-028 | Error de envío | RULE-021 | `services/envio-oc.service.spec.ts` |
| TEST-029 | Reintento de envío | RULE-021 | `services/envio-oc.service.spec.ts` |
| TEST-030 | Recepción parcial | RULE-022 | `services/recepcion.service.spec.ts` |
| TEST-031 | Cierre | RULE-022 | `services/recepcion.service.spec.ts` |
| TEST-032 | Trazabilidad | RULE-023 | `services/flujo-completo.spec.ts` |
| TEST-033 | Fuera de alcance | RULE-024 | `pages/crear-solicitud/crear-solicitud.component.spec.ts`, `services/catalogo.service.spec.ts` |
| TEST-034 | Antecedentes vacíos | RULE-002 | `pages/crear-solicitud/crear-solicitud.component.spec.ts`, `services/inventario.service.spec.ts` |
| TEST-035 | Expediente visible para todos | RULE-025 | `services/expediente.service.spec.ts`, `shared/expediente/expediente-drawer.component.spec.ts` |
| TEST-036 | Actor pendiente | RULE-028 | `services/expediente.service.spec.ts`, `shared/expediente/expediente-drawer.component.spec.ts` |
| TEST-037 | Versionado | RULE-026 | `services/expediente.service.spec.ts`, `shared/expediente/expediente-drawer.component.spec.ts` |
| TEST-038 | Documentos automáticos | RULE-027 | `services/flujo-completo.spec.ts` |
| TEST-039 | Nivel adicional activo | RULE-029 | `services/aprobacion-flujo.service.spec.ts`, `services/aprobacion.service.spec.ts` |
| TEST-040 | RFQ sin tipo de compra | RULE-030 | `pages/devueltas-tipocompra-despacho.spec.ts`, `services/despacho-tipocompra.service.spec.ts`, `services/flujo-completo.spec.ts` |
| TEST-041 | Devolución y corrección | RULE-004 | `pages/devueltas-tipocompra-despacho.spec.ts` |
| TEST-042 | Informe consolidado | RULE-024 | `services/informes-requisiciones.service.spec.ts` |
| TEST-043 | Misma bandeja por dos menús | RULE-004 | `pages/aprobaciones/aprobaciones.spec.ts`, `services/aprobacion-flujo.service.spec.ts` |
| TEST-044 | Adjunto inválido | RULE-031 | `services/expediente.service.spec.ts`, `shared/expediente/expediente-drawer.component.spec.ts` |
| TEST-045 | Estado al cambiar de opción | — | `services/requerimiento-context.service.spec.ts` |
| TEST-046 | Deep link | — | `services/flujo-completo.spec.ts` |

## Resumen

- Escenarios: 46; con al menos un spec: 46.

## Divergencias entre el escenario y la implementación

Los escenarios están cubiertos, pero estos cuatro difieren del texto del escenario y conviene que el equipo funcional los confirme:

| TEST | Escenario dice | Implementado |
|---|---|---|
| TEST-009 | `409 RFQ_NO_HABILITADA` | `ESTADO_INVALIDO`: la RFQ solo se envía con el requerimiento en APROBADO. |
| TEST-013 | Continuar sin UDI (riesgo IIB) → `409 DOCUMENTACION_INCOMPLETA` | Cargar documentación sin UDI en IIB/III da `UDI_REQUERIDO`; otorgar el aval con documentación incompleta da `DOCUMENTACION_INCOMPLETA`. |
| TEST-015 | Adjudicar sin aval → 409 | El aval es la puerta de EN_VALIDACION_TECNICA a EN_COMPARATIVO; seleccionar/adjudicar fuera de EN_COMPARATIVO da `ESTADO_INVALIDO`. |
| TEST-038 | El expediente contiene "envíos" | El PDF de la OC sí queda en el expediente; el correo del envío vive en el outbox simulado y no genera documento. |

Además, el documento `FORMULARIO_REQUERIMIENTO` lo registra la pantalla Crear solicitud (llama a `registrarFormulario` tras enviar), no `RequerimientoService.enviar`; el spec `flujo-completo.spec.ts` lo reproduce igual que la pantalla.
