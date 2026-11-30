# FEATURE-001 — Registro de requerimiento

## Objetivo
Registro de requerimiento dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-001) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-001
## Actores
ACT-01
## Precondiciones
Usuario con ubicación asignada
## Flujo principal
1) Abre formulario 2) Busca insumo tipo 3 o marca no codificado 3) Diligencia cantidad, presentación, modalidad, justificación, impacto, prioridad 4) Guarda borrador o Envía
## Flujos alternos
Insumo no codificado → esNuevo=true
## Excepciones
Validación fallida → 422 con campos
## Reglas de negocio
RULE-001, RULE-023, RULE-024
## Datos de entrada
Ver A19 Requerimiento/Item
## Datos de salida
REQ-ID, estado BORRADOR/ENVIADO
## Estados
BORRADOR→ENVIADO / CANCELADO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-02 → **nuevo** `CrearSolicitudComponent (mnu_sum_proc_soli_soli)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Ninguna
## Comportamiento esperado del prototipo
Operaciones vía API-001,002,003,004; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-001.
## Casos de prueba relacionados
TEST-001,002,033
## Evidencias
SRC-001 M1.1-2; DB01
## Preguntas pendientes
Q-004, Q-009

---

# FEATURE-004 — Despacho / atención interna

## Objetivo
Despacho / atención interna dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-002) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-002
## Actores
ACT-02
## Precondiciones
Estado EN_DESPACHO
## Flujo principal
Bodega registra despacho de la cantidad solicitada
## Flujos alternos
—
## Excepciones
Cantidad > existencia mock → 422
## Reglas de negocio
RULE-003
## Datos de entrada
cantidad, bodega
## Datos de salida
Despacho
## Estados
EN_DESPACHO→ATENDIDO
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-04 → **nuevo** `DespachoRecepcionComponent (mnu_sum_proc_inve_tran)` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Inventario (mock)
## Comportamiento esperado del prototipo
Operaciones vía API-006; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-004.
## Casos de prueba relacionados
TEST-003
## Evidencias
SRC-001 M1.4
## Preguntas pendientes
Q-021
