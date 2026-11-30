# FEATURE-018 — Generación de Orden de Compra

## Objetivo
Generación de Orden de Compra dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-007) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-007
## Actores
ACT-05
## Precondiciones
EN_ORDEN_COMPRA
## Flujo principal
Pre-llena OC con datos heredados
## Flujos alternos
—
## Excepciones
Sin código activo en sede / sin asociación → 409
## Reglas de negocio
RULE-016, RULE-017
## Datos de entrada
—
## Datos de salida
OrdenCompra borrador
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-11 → **nuevo** `OrdenCompraComponent (mnu_sum_proc_comp_orde)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-018; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-018.
## Casos de prueba relacionados
TEST-024,025
## Evidencias
SRC-001 M4.1
## Preguntas pendientes
—

---

# FEATURE-019 — Validación de duplicidad

## Objetivo
Validación de duplicidad dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-007) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-007
## Actores
ACT-08
## Precondiciones
Emitir OC
## Flujo principal
Busca OC abiertas del mismo producto (en sede) y bloquea
## Flujos alternos
—
## Excepciones
409 OC_DUPLICADA con detalle
## Reglas de negocio
RULE-019
## Datos de entrada
productoId, sede
## Datos de salida
bloqueo
## Estados
sin cambio
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-11 (modal) → **nuevo** `OrdenCompraComponent + OrdenDuplicadaModalComponent (mnu_sum_proc_comp_orde)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-019; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-019.
## Casos de prueba relacionados
TEST-026
## Evidencias
SRC-001 M4.2
## Preguntas pendientes
Q-007

---

# FEATURE-020 — Parametrización de entrega

## Objetivo
Parametrización de entrega dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-007) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-007
## Actores
ACT-05
## Precondiciones
OC borrador
## Flujo principal
Selecciona sede/dirección; horario se toma de la sede; modalidad de pago y plazo
## Flujos alternos
—
## Excepciones
Campos vacíos → 422
## Reglas de negocio
RULE-020
## Datos de entrada
sede, direccion, modalidadPago
## Datos de salida
OC
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-11 → **nuevo** `OrdenCompraComponent (mnu_sum_proc_comp_orde)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
—
## Comportamiento esperado del prototipo
Operaciones vía API-018; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-020.
## Casos de prueba relacionados
TEST-027
## Evidencias
SRC-001 M4.3
## Preguntas pendientes
Q-022

---

# FEATURE-021 — Generación de PDF

## Objetivo
Generación de PDF dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-007) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-007
## Actores
ACT-08
## Precondiciones
OC emitida
## Flujo principal
Genera PDF con datos, firma (imagen/registro de aprobador) y horarios
## Flujos alternos
—
## Excepciones
Falla → OC_EMITIDA con error y reintento
## Reglas de negocio
RULE-021
## Datos de entrada
OC
## Datos de salida
PDF
## Estados
—
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-11 → **nuevo** `OrdenCompraComponent (mnu_sum_proc_comp_orde)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Librería PDF local
## Comportamiento esperado del prototipo
Operaciones vía API-020; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-021.
## Casos de prueba relacionados
TEST-028
## Evidencias
SRC-001
## Preguntas pendientes
—

---

# FEATURE-022 — Envío de OC

## Objetivo
Envío de OC dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-007) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-007
## Actores
ACT-08
## Precondiciones
PDF generado
## Flujo principal
Encola envío asíncrono; reintenta hasta 3 (PROPUESTO)
## Flujos alternos
Reenvío manual desde ERROR_ENVIO
## Excepciones
Agotado → ERROR_ENVIO
## Reglas de negocio
RULE-021
## Datos de entrada
OC
## Datos de salida
EnvioOC
## Estados
OC_EMITIDA→OC_ENVIADA | ERROR_ENVIO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-11 → **nuevo** `OrdenCompraComponent (mnu_sum_proc_comp_orde)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Correo (mock con fallo inyectable)
## Comportamiento esperado del prototipo
Operaciones vía API-021; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-022.
## Casos de prueba relacionados
TEST-028,029
## Evidencias
SRC-001
## Preguntas pendientes
Q-019
