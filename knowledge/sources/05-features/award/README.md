# FEATURE-012 — Adjudicación

## Objetivo
Adjudicación dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-005) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-005
## Actores
ACT-05
## Precondiciones
EN_COMPARATIVO
## Flujo principal
Selecciona sugerida y adjudica
## Flujos alternos
Selección ≠ menor → FEATURE-013
## Excepciones
—
## Reglas de negocio
RULE-010, RULE-011
## Datos de entrada
cotizacionId
## Datos de salida
adjudicación
## Estados
EN_COMPARATIVO→ADJUDICADO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-09 → **nuevo** `CotizacionesComponent › pestaña Comparativo` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-015; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-012.
## Casos de prueba relacionados
TEST-016
## Evidencias
SRC-001 M3.1
## Preguntas pendientes
—

---

# FEATURE-013 — Justificación de sobrecosto

## Objetivo
Justificación de sobrecosto dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-005) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-005
## Actores
ACT-05
## Precondiciones
Selección ≠ menor
## Flujo principal
Ingresa justificación y solicita aprobación
## Flujos alternos
—
## Excepciones
Justificación vacía → 422
## Reglas de negocio
RULE-011
## Datos de entrada
justificacion
## Datos de salida
Sobrecosto
## Estados
EN_COMPARATIVO→PENDIENTE_APROB_SOBRECOSTO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-09 → **nuevo** `CotizacionesComponent › pestaña Comparativo` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-015; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-013.
## Casos de prueba relacionados
TEST-017,018
## Evidencias
SRC-001 M2.4
## Preguntas pendientes
—

---

# FEATURE-014 — Aprobación de sobrecosto

## Objetivo
Aprobación de sobrecosto dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-005) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-005
## Actores
ACT-04
## Precondiciones
PENDIENTE_APROB_SOBRECOSTO
## Flujo principal
Gerencia aprueba (→ADJUDICADO) o rechaza (→EN_COMPARATIVO)
## Flujos alternos
—
## Excepciones
Mismo usuario que justificó → 403 (PROPUESTO)
## Reglas de negocio
RULE-012
## Datos de entrada
decision
## Datos de salida
Aprobacion(SOBRECOSTO)
## Estados
ver A17 TR-16/17
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-05 → **nuevo** `AprobacionesComponent (mnu_sum_proc_soli_vsol nivel 1 / mnu_sum_proc_soli_asol nivel 2 y sobrecosto)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-008; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-014.
## Casos de prueba relacionados
TEST-019
## Evidencias
SRC-001
## Preguntas pendientes
Q-013
