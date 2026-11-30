# A22 — Especificación funcional de UI (por pantalla lógica)
Las pantallas se **construyen nuevas** en `src/app/modules/sum-mod/` y `modules/req-mod/` dentro del shell de `sum_proto` (A21, D-009). Convenciones obligatorias:
- Componente standalone con signals; plantilla `page-container › page-header (title + breadcrumbs "Suministros / …" o "Requisiciones / …") › content-body › content-card` copiada de `NumeracionComponent` (UI-007).
- **Una pantalla a la vez:** el estado de trabajo (filtros, borradores, REQ-ID seleccionado) vive en servicios root (`RequerimientoContextService`, servicios de dominio); al volver a la opción se restaura.
- Formularios con cambios sin guardar: guardar borrador automático en el servicio al cambiar cualquier campo (el shell no avisa al cambiar de opción).
- Botón **"Actualizar"** visible en cada bandeja (reemplaza F5).
- Modales: patrón `numeracion-modal` (botones Cancelar/Confirmar, sin atajos).
- Variantes por subclase delgada (el outlet no pasa inputs).
- Acceso a datos solo vía servicios de `sum-mod/services`, SSR-safe.
- Registro en `SUM_MOD_FORMS`/`REQ_MOD_FORMS` con el id de menú de A23 (`width/height` se llenan por compatibilidad pero no tienen efecto).

Estados UI comunes a todas: *loading* (skeleton/spinner al cargar), *empty* ("No hay registros" + CTA si aplica), *error* (mensaje del API con `code`), *read-only* cuando el estado del requerimiento no permite la acción, *success* (toast + refresco).

## UI-L-02 Formulario de requerimiento — FEATURE-001
- Actor: ACT-01. Datos: sede/ubicación (precargado del usuario), prioridad, origen, insumo (buscador sobre catálogo tipo 3, o casilla "insumo no codificado" → descripción), presentación, cantidad, modalidad, justificación, impacto clínico.
- Acciones: Guardar borrador, Enviar, Cancelar.
- Validaciones: RULE-001, RULE-024 en cliente y servidor.
- Comportamiento: al Enviar → API-003 → muestra resultado de stock (UI-L-03) y estado resultante.
- Criterios: AC-F001-1..4 (A28).

## UI-L-03 Panel de stock y antecedentes — FEATURE-002/003
Tabla bodega | existencia | mínimo; antecedentes: últimas 5 compras (fecha, proveedor, valor, OC). Read-only.

## UI-L-05 Bandeja de aprobaciones — FEATURE-005/014
Lista de pendientes para el rol del usuario; detalle con requerimiento, stock y (para sobrecosto) comparativo + justificación. Acciones Aprobar / Rechazar (motivo obligatorio) / Devolver (observación obligatoria). Confirmación modal.

## UI-L-07/09 Cotizaciones y comparativo — FEATURE-007/011/012/013
Grilla de ofertas; columna "Total" calculada; fila sugerida resaltada (menor valor). Al seleccionar otra fila: campo justificación obligatorio y botón cambia a "Solicitar aprobación de sobrecosto".

## UI-L-08 Validación técnica — FEATURE-008/009/010
Checklist: Ficha técnica (archivo), INVIMA (número, vigencia, verificado), UDI (obligatorio si IIB/III), Aval técnico (solo rol servicio). Botón "Continuar" deshabilitado hasta completar.

## UI-L-10 Catalogación — FEATURE-015/016/017
Formulario de producto basado en UI-L05 legado (campos * obligatorios), sin duplicar Cod Legal/IAC manualmente (prellenado PROPUESTO). Sedes como checkboxes (todas marcadas por defecto). Proveedor adjudicado precargado, no editable.

## UI-L-11 Orden de compra — FEATURE-018..022
Datos heredados read-only; sede de entrega, dirección, horario (de la sede), modalidad de pago editables. Al emitir, si API responde `409 OC_DUPLICADA` → **modal bloqueante** con OC previa, proveedor, cantidad pendiente; sin botón "continuar". Estado de envío con indicador y botón "Reenviar" en ERROR_ENVIO.

## UI-L-12 Recepción — FEATURE-023/024
Cantidad recibida (≤ pendiente), lote, vencimiento. Resultado: RECEPCION_PARCIAL o CERRADO.

## UI-L-13 Trazabilidad — FEATURE-025
Timeline de EventoTrazabilidad + documentos vinculados (RFQ, cotizaciones, OC, recepciones) por REQ-ID.

## UI-L-13 Expediente documental — FEATURE-026 (D-006)
- Apertura: botón/enlace "Expediente" en cada fila o registro de cualquier pantalla del proceso, o campo "Buscar REQ-ID" en Consulta de solicitudes y Mis Solicitudes. Se muestra como **drawer lateral** (≈ 60 % del ancho del área de trabajo, scroll propio) sobre la pantalla actual; uno a la vez; botón Cerrar devuelve a la pantalla intacta.
- Encabezado: REQ-ID, insumo, sede/servicio, **estado** (chip por color), **etapa**, **actor pendiente** (rol y usuario) y **tiempo en la etapa**, barra de progreso por carriles (Requerimiento → Cotización → Códigos → OC → Recepción).
- Pestaña *Línea de tiempo*: EventoTrazabilidad (fecha, actor, evento, observación), firmas por nivel con resultado.
- Pestaña *Documentos*: tabla por tipo (A19 DocumentoExpediente) con versión vigente, autor, fecha, origen (manual/sistema); acciones Ver (visor PDF/imagen en la ventana), Descargar, Historial de versiones; **Cargar nueva versión** (solo PDF ≤ 10 MB, RULE-031; mensaje del límite visible junto al botón) solo si el rol tiene la acción vigente (p.ej. Analista de códigos en validación técnica). Nunca botón Eliminar (RULE-026).
- Pestaña *Documentos relacionados*: RFQ, cotizaciones, OC, recepciones con enlace a su pantalla.
- Estados UI: loading, empty ("Aún no hay documentos"), read-only total en estados terminales, error de almacenamiento ("Espacio local insuficiente" — RISK-009).
- Criterios: AC-F026 (A28).

## Requisiciones (D-004)
- **Mis Solicitudes:** filtros estado/fecha/"pendientes de mi acción"; columnas REQ-ID, insumo, estado, actor pendiente, días en etapa; abre Expediente.
- **Aprobaciones (todas las variantes):** mismo componente que UI-L-05 con título según el menú.
- **Solicitudes devueltas:** columnas REQ-ID, devuelto por, motivo, fecha; acción Corregir (abre CrearSolicitud con datos y motivo visible) y Reenviar.
- **Tipo de compra:** lista APROBADO sin tipo; selector del catálogo provisional; Guardar.
- **Informes:** filtros fecha/sede/ubicación/estado; tabla y exportar CSV.
