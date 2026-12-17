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
| TEST-043 | Misma bandeja por dos menús (retirado en WI-042: Requisiciones ya no es módulo) | RULE-004 | — |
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

## Rediseño de Suministros (RM-014, D-015): reglas → specs de WI-030..042

Rutas relativas a `src/modules/sum/` (capas `domain/`, `data-access/`, `feature/`, `ui/`; antes `src/app/modules/sum-mod/`) salvo `core/`. TEST-043 (misma bandeja por dos menús) se retira en WI-042 junto con la variante «Requisiciones › Aprobación».

| Regla del rediseño | WI | Specs |
|---|---|---|
| Nueve estados, etapa ↔ estado, tres firmas, roles nuevos, ID entero | WI-030 | `domain/flujo-compras.spec.ts`, `domain/etapas-requerimiento.spec.ts`, `services/requerimiento.service.spec.ts`, `services/requerimiento-migracion.spec.ts`, `services/aprobacion.service.spec.ts`, `services/usuario.service.spec.ts` |
| Grilla compartida: selección múltiple, orden, acción por fila, chip, «Requieren mi acción» | WI-031 | `shared/grilla/grilla.component.spec.ts`, `shared/grilla/grilla-logica.spec.ts`, `shared/grilla/filtro-accion.component.spec.ts` |
| Requerimientos › Consultar: acción única por rol y filtros | WI-032 | `domain/accion-fila.spec.ts`, `domain/bandeja.spec.ts`, `domain/filtros-requerimientos.spec.ts`, `pages/requerimientos/requerimientos.component.spec.ts`, `services/requerimiento-context.service.spec.ts` |
| Pestaña Requerimiento y «Listado de atenciones» | WI-033 | `pages/crear-solicitud/crear-solicitud.component.spec.ts` |
| Aprobación en lote, firma, rechazo con observación (Devuelto / Rechazado) | WI-034 | `pages/requerimientos/requerimientos.component.spec.ts`, `pages/aprobaciones/aprobaciones.spec.ts`, `services/aprobacion-flujo.service.spec.ts` |
| Validación de Planeación por insumo (Atendido sin compra / Verificado) | WI-035 | `shared/expediente/validacion-planeacion.component.spec.ts`, `services/revision.service.spec.ts`, `shared/expediente/expediente-drawer.component.spec.ts` |
| Menú Insumos, Requisiciones fuera del menú, atajos | WI-036 | `core/shell/services/slug-router.spec.ts`, `core/atajos/atajos.service.spec.ts`, `services/flujo-completo.spec.ts` |
| Asignación del Jefe de Compras | WI-037 | `pages/requerimientos/requerimientos.component.spec.ts` |
| RFQ, seguimiento, comparativo y adjudicación (justificación si no es menor valor) | WI-038 | `pages/cotizaciones/cotizaciones.component.spec.ts`, `pages/cotizaciones/ofertas/ofertas-tab.component.spec.ts`, `services/cotizacion.service.spec.ts`, `services/comparativo.service.spec.ts` |
| Solicitud de código: Pendiente / Devuelta / Creada; sin soportes ni proveedor no se crea | WI-039 | `pages/solicitudes-codigo/solicitudes-codigo.component.spec.ts`, `services/solicitud-codigo.service.spec.ts`, `services/catalogacion.service.spec.ts` |
| OC asistida, duplicidad bloqueante, envío con reintento | WI-040 | `pages/orden-compra/orden-compra.component.spec.ts`, `services/orden-compra.service.spec.ts`, `services/envio-oc.service.spec.ts` |
| Recepción total → Cerrado; OC sin saldo no bloquea | WI-041 | `services/recepcion.service.spec.ts`, `pages/requerimientos/requerimientos.component.spec.ts`, `domain/guia-etapa.spec.ts` |
| Etapa En Aprobación y textos guía; OC editable con ubicación en el PDF; botón de expediente en Cotización; campo de monto con símbolo | WI-048 | `domain/guia-etapa.spec.ts`, `services/orden-compra.service.spec.ts`, `pages/orden-compra/orden-compra.component.spec.ts`, `domain/pdf-oc.spec.ts`, `pages/cotizaciones/cotizaciones.component.spec.ts`, `shared/ui/input-moneda/input-moneda.directive.spec.ts` |
| Casos de demo de los tableros y «Restablecer datos de demo» | WI-042 | `services/casos-demo.spec.ts`, `services/demo.service.spec.ts` |
