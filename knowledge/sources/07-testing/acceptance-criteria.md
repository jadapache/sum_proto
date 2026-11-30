# A28 — Criterios de aceptación

## Globales
- AC-G1: Toda transición de A17 genera EventoTrazabilidad con actor y fecha (RULE-023, TEST-032).
- AC-G2: Ninguna operación escribe en la BD legado (A25).
- AC-G3: Toda regla bloqueante se valida en servidor y devuelve el `code` de A24.
- AC-G4: Las pantallas viven en `modules/sum-mod`/`req-mod`, se abren desde su id de menú real (A23) en el área de trabajo de `sum_proto`, conservan su estado al salir y volver (servicios root), tienen botón Actualizar y abren el expediente como panel lateral; no se modifica el shell ni `menu-data.ts` (salvo aprobación de Q-032).
- AC-G5: Exclusiones del §2 del plan no aparecen como opciones (TEST-033).

## Por funcionalidad
| Feature | Criterios | Tests |
|---|---|---|
| 001 | Dado formulario completo, al enviar se genera REQ-ID único y estado ENVIADO; faltantes → 422 sin cambio de estado; solo productos tipo Insumos | 001, 002, 033 |
| 002/003/004 | Con existencia suficiente no se crean aprobaciones ni RFQ; sin existencia se crean 2 aprobaciones ordenadas; antecedentes visibles | 003–005, 034 |
| 005 | Solo el rol del nivel vigente decide; devolución exige observación | 006–008 |
| 006/007 | RFQ solo en APROBADO; ofertas solo de proveedores invitados | 009–012 |
| 008–010 | Insumo nuevo no avanza sin ficha, INVIMA vigente, UDI (IIB/III) y aval | 011, 013–015 |
| 011–014 | Sugerencia = menor total; otra selección exige justificación y aprobación de Gerencia | 016–019 |
| 015–017 | Creación atómica con sedes y proveedor; duplicado rechazado | 020–023 |
| 018–022 | OC hereda datos; duplicidad bloquea sin opción de continuar; parametrización obligatoria; reintento y reenvío | 024–029 |
| 023/024 | Parcial → RECEPCION_PARCIAL; total → CERRADO automático | 030, 031 |
| 025 | Consulta por REQ-ID devuelve el ciclo completo | 032 |
| 026 | Cualquier actor interno abre el expediente en cualquier estado; ve estado, etapa, actor pendiente, tiempo, timeline y documentos con versiones; no existe borrado; cada transición agrega su documento; solo se aceptan PDF ≤ 10 MB | 035–038, 044 |
| 027–030 | Niveles adicionales configurables; tipo de compra obligatorio antes de RFQ; devueltas corregibles y reenviables; informes con export | 039–043 |
