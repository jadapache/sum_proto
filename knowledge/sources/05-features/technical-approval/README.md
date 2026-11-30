# FEATURE-008 — Validación de insumo nuevo

## Objetivo
Validación de insumo nuevo dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-004) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-004
## Actores
ACT-08
## Precondiciones
Cierre de ofertas
## Flujo principal
Determina esNuevo si el ítem no tiene producto con código activo
## Flujos alternos
—
## Excepciones
—
## Reglas de negocio
RULE-007
## Datos de entrada
item
## Datos de salida
esNuevo
## Estados
ruta
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-08 → **nuevo** `CotizacionesComponent › pestaña Validación técnica` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-011; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-008.
## Casos de prueba relacionados
TEST-011,012
## Evidencias
SRC-001 M2.2; video 09:30
## Preguntas pendientes
—

---

# FEATURE-009 — Documentación sanitaria

## Objetivo
Documentación sanitaria dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-004) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-004
## Actores
ACT-06
## Precondiciones
EN_VALIDACION_TECNICA
## Flujo principal
Carga ficha técnica, INVIMA (número, vigencia, verificado), UDI si IIB/III
## Flujos alternos
—
## Excepciones
INVIMA vencido / UDI faltante en IIB-III → 422
## Reglas de negocio
RULE-008
## Datos de entrada
archivos, datos
## Datos de salida
DocumentoSanitario
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-08 → **nuevo** `CotizacionesComponent › pestaña Validación técnica` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Portal INVIMA (fuera de alcance: verificación manual registrada)
## Comportamiento esperado del prototipo
Operaciones vía API-012; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-009.
## Casos de prueba relacionados
TEST-013,014
## Evidencias
SRC-001 M2.2; video 02:00-02:30
## Preguntas pendientes
Q-017

---

# FEATURE-010 — Aval técnico

## Objetivo
Aval técnico dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-004) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-004
## Actores
ACT-01
## Precondiciones
Docs completos
## Flujo principal
Servicio solicitante otorga o niega aval con observación
## Flujos alternos
Aval negado → permanece EN_VALIDACION_TECNICA (salida PENDIENTE)
## Excepciones
Docs incompletos → 409
## Reglas de negocio
RULE-009
## Datos de entrada
decision, observacion
## Datos de salida
AvalTecnico
## Estados
EN_VALIDACION_TECNICA→EN_COMPARATIVO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-08 → **nuevo** `CotizacionesComponent › pestaña Validación técnica` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-013; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-010.
## Casos de prueba relacionados
TEST-015
## Evidencias
SRC-001
## Preguntas pendientes
Q-018
