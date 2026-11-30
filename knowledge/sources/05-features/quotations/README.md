# FEATURE-007 — Registro de cotizaciones

## Objetivo
Registro de cotizaciones dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-004) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-004
## Actores
ACT-05
## Precondiciones
EN_COTIZACION
## Flujo principal
1) Registra oferta por proveedor invitado 2) Cierra recepción
## Flujos alternos
Proveedor no invitado → 422
## Excepciones
Validez vencida → 422
## Reglas de negocio
RULE-006, RULE-007
## Datos de entrada
A19 Cotizacion
## Datos de salida
Cotizacion
## Estados
EN_COTIZACION→EN_VALIDACION_TECNICA | EN_COMPARATIVO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-07 → **nuevo** `CotizacionesComponent › pestaña Ofertas` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-010,011; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-007.
## Casos de prueba relacionados
TEST-011,012
## Evidencias
SRC-001 M2; DB04
## Preguntas pendientes
—
