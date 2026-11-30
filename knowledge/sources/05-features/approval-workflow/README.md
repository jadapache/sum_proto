# FEATURE-005 — Workflow de aprobación

## Objetivo
Workflow de aprobación dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-003) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-003
## Actores
ACT-03, ACT-04
## Precondiciones
PENDIENTE_APROBACION
## Flujo principal
1) Se crean aprobaciones nivel 1 Prof. Junior CDA (Visto bueno: mnu_sum_proc_soli_vsol / mnu_req_proc_vob) y nivel 2 Gerencia (Aprobar solicitud: mnu_sum_proc_soli_asol / mnu_req_proc_apr) — D-005 — más niveles adicionales activos (FEATURE-027) 2) Cada nivel aprueba en orden 3) Última aprobación → APROBADO
## Flujos alternos
Devolver → BORRADOR
## Excepciones
Rechazar → RECHAZADO; usuario sin rol → 403
## Reglas de negocio
RULE-004, RULE-023
## Datos de entrada
decision, observacion
## Datos de salida
Aprobacion
## Estados
PENDIENTE_APROBACION→APROBADO/RECHAZADO/BORRADOR
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-05 → **nuevo** `AprobacionesComponent (mnu_sum_proc_soli_vsol nivel 1 / mnu_sum_proc_soli_asol nivel 2 y sobrecosto)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Firma digital (simulada: registro usuario+fecha)
## Comportamiento esperado del prototipo
Operaciones vía API-007,008; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-005.
## Casos de prueba relacionados
TEST-006,007,008
## Evidencias
SRC-001 M1.4
## Preguntas pendientes
Q-027 (niveles adicionales)
