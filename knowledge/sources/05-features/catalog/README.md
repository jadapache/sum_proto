# FEATURE-015 — Creación de código

## Objetivo
Creación de código dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-006) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-006
## Actores
ACT-06
## Precondiciones
EN_CATALOGACION
## Flujo principal
Diligencia producto (campos de UI-L05 legado), valida unicidad, crea
## Flujos alternos
—
## Excepciones
Código/codbar duplicado → 409 con producto existente; precondiciones RULE-013 → 409
## Reglas de negocio
RULE-013, RULE-014
## Datos de entrada
A19 Producto
## Datos de salida
Producto
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-10 → **nuevo** `ActualizaProductosComponent (mnu_sum_conf_actp)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Catálogo legado: **no se escribe** (persistencia propia)
## Comportamiento esperado del prototipo
Operaciones vía API-016; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-015.
## Casos de prueba relacionados
TEST-020,021
## Evidencias
SRC-001 M3.2; video 04:45-06:30
## Preguntas pendientes
Q-010, Q-011

---

# FEATURE-016 — Homologación y activación multisede

## Objetivo
Homologación y activación multisede dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-006) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-006
## Actores
ACT-06
## Precondiciones
Producto creado
## Flujo principal
Activa en sedes seleccionadas (por defecto las 4) en la misma transacción
## Flujos alternos
—
## Excepciones
Falla parcial → rollback total
## Reglas de negocio
RULE-015
## Datos de entrada
sedes
## Datos de salida
ProductoSede
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-10 → **nuevo** `ActualizaProductosComponent (mnu_sum_conf_actp)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Multi-BD legado (simulado)
## Comportamiento esperado del prototipo
Operaciones vía API-016; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-016.
## Casos de prueba relacionados
TEST-022
## Evidencias
SRC-001; video 06:45-07:15
## Preguntas pendientes
Q-003, Q-012

---

# FEATURE-017 — Asociación producto-proveedor

## Objetivo
Asociación producto-proveedor dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-006) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-006
## Actores
ACT-06, ACT-08
## Precondiciones
Adjudicación
## Flujo principal
Asocia proveedor adjudicado al producto (nuevo o existente) → EN_ORDEN_COMPRA
## Flujos alternos
Ya asociado → idempotente
## Excepciones
—
## Reglas de negocio
RULE-015, RULE-016
## Datos de entrada
proveedorId
## Datos de salida
ProductoProveedor
## Estados
EN_CATALOGACION→EN_ORDEN_COMPRA
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-10 → **nuevo** `ActualizaProductosComponent (mnu_sum_conf_actp)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-016,017; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-017.
## Casos de prueba relacionados
TEST-023
## Evidencias
SRC-001; video 09:15
## Preguntas pendientes
Q-008
