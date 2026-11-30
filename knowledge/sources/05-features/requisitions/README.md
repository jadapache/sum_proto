# FEATURE-027 — Niveles de aprobación del módulo Requisiciones

## Objetivo
Niveles de aprobación del módulo Requisiciones, incorporado desde el módulo web Requisiciones (D-004) y aplicado al requerimiento de insumos médicos.
## Contexto
Ver `01-process/process-to-be.md` § Incorporación del módulo Requisiciones.
## Proceso asociado
PROC-003
## Actores
ACT-09
## Precondiciones
Requerimiento en PENDIENTE_APROBACION con nivel adicional activo
## Flujo principal
El firmante del nivel aprueba/rechaza/devuelve desde su opción de menú (PreAprobación, V.B Dirección/Gerencia, Aprobación Presidencia, V.B Costos y Presupuesto)
## Flujos alternos
Nivel inactivo → la pantalla muestra estado vacío explicativo
## Excepciones
Rol incorrecto → 403
## Reglas de negocio
RULE-004, RULE-029
## Datos de entrada
decisión, observación
## Datos de salida
Aprobacion
## Estados
PENDIENTE_APROBACION (avanza nivel)
## Validaciones
Según reglas; servicio local es la fuente de verdad.
## Dependencias
Ver `09-implementation/implementation-tasks.md`.
## Pantallas Angular asociadas
**nuevo** `AprobacionesComponent` con nivel adicional (mnu_req_proc_pap/_vod/_apd/_vibo) en `modules/req-mod`
## Integraciones
Ninguna.
## Comportamiento esperado del prototipo
Vía API-007, API-008, API-027; toda acción registra evento y actualiza el expediente.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md`.
## Casos de prueba relacionados
TEST-039
## Evidencias
Menú req; EVIDENCE-DB16, DB18; D-004
## Preguntas pendientes
Q-027

---

# FEATURE-028 — Tipo de compra

## Objetivo
Tipo de compra, incorporado desde el módulo web Requisiciones (D-004) y aplicado al requerimiento de insumos médicos.
## Contexto
Ver `01-process/process-to-be.md` § Incorporación del módulo Requisiciones.
## Proceso asociado
PROC-003→004
## Actores
ACT-05
## Precondiciones
APROBADO sin tipo de compra
## Flujo principal
Compras asigna el tipo desde la lista
## Flujos alternos
—
## Excepciones
Sin tipo → RFQ bloqueada (409 TIPO_COMPRA_REQUERIDO)
## Reglas de negocio
RULE-030
## Datos de entrada
tipoCompraId
## Datos de salida
Requerimiento.tipoCompraId
## Estados
APROBADO (sin cambio)
## Validaciones
Según reglas; servicio local es la fuente de verdad.
## Dependencias
Ver `09-implementation/implementation-tasks.md`.
## Pantallas Angular asociadas
**nuevo** `TipoCompraComponent` (mnu_req_proc_tic) en `modules/req-mod`
## Integraciones
Ninguna.
## Comportamiento esperado del prototipo
Vía API-028; toda acción registra evento y actualiza el expediente.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md`.
## Casos de prueba relacionados
TEST-040
## Evidencias
Menú req 02_08; EVIDENCE-DB18
## Preguntas pendientes
Q-031

---

# FEATURE-029 — Actualizar solicitudes devueltas

## Objetivo
Actualizar solicitudes devueltas, incorporado desde el módulo web Requisiciones (D-004) y aplicado al requerimiento de insumos médicos.
## Contexto
Ver `01-process/process-to-be.md` § Incorporación del módulo Requisiciones.
## Proceso asociado
PROC-001/003
## Actores
ACT-01
## Precondiciones
BORRADOR con devuelto=true
## Flujo principal
El solicitante ve motivo y nivel, corrige y reenvía
## Flujos alternos
—
## Excepciones
Reenvío sin cambios: permitido (PROPUESTO)
## Reglas de negocio
RULE-001, RULE-004
## Datos de entrada
Campos del requerimiento
## Datos de salida
Requerimiento
## Estados
BORRADOR→ENVIADO
## Validaciones
Según reglas; servicio local es la fuente de verdad.
## Dependencias
Ver `09-implementation/implementation-tasks.md`.
## Pantallas Angular asociadas
**nuevo** `SolicitudesDevueltasComponent` (mnu_req_proc_dev) + CrearSolicitud en modo corrección en `modules/req-mod`
## Integraciones
Ninguna.
## Comportamiento esperado del prototipo
Vía API-002, API-003; toda acción registra evento y actualiza el expediente.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md`.
## Casos de prueba relacionados
TEST-041
## Evidencias
Menú req 02_07; comSolicitud.indDevuelto
## Preguntas pendientes
—

---

# FEATURE-030 — Informes de requisiciones

## Objetivo
Informes de requisiciones, incorporado desde el módulo web Requisiciones (D-004) y aplicado al requerimiento de insumos médicos.
## Contexto
Ver `01-process/process-to-be.md` § Incorporación del módulo Requisiciones.
## Proceso asociado
Todos
## Actores
ACT-05, Gerencia
## Precondiciones
—
## Flujo principal
Consulta consolidados por producto y por ubicación, listado y listado ampliado; export CSV
## Flujos alternos
Sin datos → empty state
## Excepciones
—
## Reglas de negocio
RULE-024
## Datos de entrada
filtros
## Datos de salida
tabla/CSV
## Estados
n/a
## Validaciones
Según reglas; servicio local es la fuente de verdad.
## Dependencias
Ver `09-implementation/implementation-tasks.md`.
## Pantallas Angular asociadas
**nuevo** `InformesRequisicionesComponent` (mnu_req_info_*) en `modules/req-mod`
## Integraciones
Ninguna.
## Comportamiento esperado del prototipo
Vía API-004; toda acción registra evento y actualiza el expediente.
## Criterios de aceptación
Ver `07-testing/acceptance-criteria.md`.
## Casos de prueba relacionados
TEST-042
## Evidencias
Menú req 03_xx
## Preguntas pendientes
Columnas exactas de los informes legado: PENDIENTE
