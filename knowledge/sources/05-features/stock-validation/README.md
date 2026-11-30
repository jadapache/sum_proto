# FEATURE-002 — Validación de stock

## Objetivo
Validación de stock dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-002) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-002
## Actores
ACT-08
## Precondiciones
Requerimiento enviado
## Flujo principal
1) Consulta existencias del producto en bodegas de la sede 2) Compara con cantidad 3) Determina ruta
## Flujos alternos
Insumo no codificado → existencia 0
## Excepciones
Servicio de stock no disponible → mantener ENVIADO y permitir reintento
## Reglas de negocio
RULE-002, RULE-003
## Datos de entrada
productoId, sede
## Datos de salida
existencias por bodega, ruta
## Estados
ENVIADO→EN_DESPACHO | PENDIENTE_APROBACION
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-03 → **nuevo** `StockPanelComponent embebido en CrearSolicitud/ConsultaSolicitudes` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Inventario (mock, semillas desde invBodegaProducto)
## Comportamiento esperado del prototipo
Operaciones vía API-005; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-002.
## Casos de prueba relacionados
TEST-003,004,005
## Evidencias
SRC-001 M1.3; DB14
## Preguntas pendientes
Q-014, Q-021

---

# FEATURE-003 — Consulta de antecedentes

## Objetivo
Consulta de antecedentes dentro del proceso de Requerimiento de Insumos Médicos, conservando el REQ-ID.
## Contexto
Ver `01-process/process-to-be.md` (PROC-002) y brechas en `01-process/process-gap-analysis.md`.
## Proceso asociado
PROC-002
## Actores
ACT-01, ACT-05
## Precondiciones
Producto codificado
## Flujo principal
Lista últimas compras (fecha, proveedor, valor unitario, OC)
## Flujos alternos
Sin antecedentes → empty state
## Excepciones
—
## Reglas de negocio
RULE-002
## Datos de entrada
productoId
## Datos de salida
lista
## Estados
n/a
## Validaciones
Según reglas listadas; servidor es la fuente de verdad, cliente replica para UX.
## Dependencias
Ver `09-implementation/implementation-roadmap.md`.
## Pantallas Angular asociadas
UI-L-03 → **nuevo** `StockPanelComponent embebido en CrearSolicitud/ConsultaSolicitudes` en `modules/sum-mod` (no existe en el mockup; ver A21/A23)
## Integraciones
Mock (semillas desde comOrdenDet)
## Comportamiento esperado del prototipo
Operaciones vía API-005; toda transición genera EventoTrazabilidad.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md` § FEATURE-003.
## Casos de prueba relacionados
TEST-034
## Evidencias
SRC-001 M1.3; DB04
## Preguntas pendientes
—
