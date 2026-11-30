# FEATURE-025 — Consulta de trazabilidad

## Objetivo
Consulta de trazabilidad dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (Todos) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
Todos
## Actores
Todos
## Precondiciones
REQ-ID existe
## Flujo principal
Muestra timeline de eventos y documentos derivados
## Flujos alternos
—
## Excepciones
404 si no existe
## Reglas de negocio
RULE-023
## Datos de entrada
REQ-ID
## Datos de salida
timeline
## Estados
n/a
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-13 → **nuevo** `ExpedienteDrawerComponent` (pestaña Línea de tiempo; ver FEATURE-026) en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-023; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-025.
## Casos de prueba relacionados
TEST-032
## Evidencias
SRC-001 §1
## Preguntas pendientes
—
