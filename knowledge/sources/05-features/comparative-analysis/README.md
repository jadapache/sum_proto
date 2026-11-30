# FEATURE-011 — Comparativo de cotizaciones

## Objetivo
Comparativo de cotizaciones dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-005) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-005
## Actores
ACT-08, ACT-05
## Precondiciones
EN_COMPARATIVO
## Flujo principal
Calcula total por oferta y sugiere menor valor
## Flujos alternos
Empate → la de menor tiempo de entrega (PROPUESTO, validar)
## Excepciones
Sin ofertas → 409
## Reglas de negocio
RULE-010
## Datos de entrada
cotizaciones
## Datos de salida
Comparativo
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-09 → **nuevo** `CotizacionesComponent › pestaña Comparativo` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-014; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-011.
## Casos de prueba relacionados
TEST-016
## Evidencias
SRC-001 M2.3
## Preguntas pendientes
Q-016
