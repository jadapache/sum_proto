# FEATURE-023 — Recepción

## Objetivo
Recepción dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-008) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-008
## Actores
ACT-02
## Precondiciones
OC_ENVIADA / RECEPCION_PARCIAL
## Flujo principal
Registra cantidad, lote, vencimiento
## Flujos alternos
—
## Excepciones
Cantidad > pendiente → 422
## Reglas de negocio
RULE-022
## Datos de entrada
A19 Recepcion
## Datos de salida
Recepcion
## Estados
→RECEPCION_PARCIAL | CERRADO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-12 → **nuevo** `DespachoRecepcionComponent › pestaña Recepción (mnu_sum_proc_inve_tran)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Inventario (mock)
## Comportamiento esperado del prototipo
Operaciones vía API-022; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-023.
## Casos de prueba relacionados
TEST-030
## Evidencias
SRC-001 M4.4
## Preguntas pendientes
Q-020

---

# FEATURE-024 — Cierre

## Objetivo
Cierre dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-008) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-008
## Actores
ACT-08
## Precondiciones
Recepción completa
## Flujo principal
Cierra requerimiento automáticamente y registra evento
## Flujos alternos
—
## Excepciones
—
## Reglas de negocio
RULE-022, RULE-023
## Datos de entrada
—
## Datos de salida
—
## Estados
→CERRADO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-12 → **nuevo** `DespachoRecepcionComponent › pestaña Recepción (mnu_sum_proc_inve_tran)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-022; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-024.
## Casos de prueba relacionados
TEST-031
## Evidencias
SRC-001
## Preguntas pendientes
Q-020
