# FEATURE-006 — Generación de RFQ

## Objetivo
Generación de RFQ dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-004) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-004
## Actores
ACT-05
## Precondiciones
APROBADO
## Flujo principal
1) Selecciona proveedores 2) Sistema arma RFQ con especificación y cantidad 3) Envía (mock correo)
## Flujos alternos
—
## Excepciones
Estado ≠ APROBADO → 409
## Reglas de negocio
RULE-005, RULE-006
## Datos de entrada
proveedorIds
## Datos de salida
RFQ
## Estados
APROBADO→EN_COTIZACION
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-06 → **nuevo** `CotizacionesComponent › pestaña RFQ (mnu_sum_proc_comp_coti)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Correo (mock)
## Comportamiento esperado del prototipo
Operaciones vía API-009; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-006.
## Casos de prueba relacionados
TEST-009,010
## Evidencias
SRC-001 M2.1
## Preguntas pendientes
Q-015
