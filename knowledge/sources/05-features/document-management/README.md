# FEATURE-026 — Expediente documental del requerimiento (gestión documental)

## Objetivo
Que cualquier actor pueda ver, en cualquier momento, el estado del requerimiento y todos sus documentos, con su historia (D-006).
## Contexto
Hoy los soportes viajan por correo y carpetas (MAN-01..04) y el legado solo guarda rutas de adjuntos sin tipo ni versión (EVIDENCE-DB19).
## Proceso asociado
Todos (PROC-001..008)
## Actores
Todos los internos (ACT-01..06, ACT-09); ACT-08 genera documentos automáticos.
## Precondiciones
Requerimiento creado (el expediente nace con él, incluso en BORRADOR).
## Flujo principal
1) El actor abre el expediente (botón Expediente en cualquier pantalla del proceso, o búsqueda por REQ-ID en Consulta de solicitudes / Mis Solicitudes). 2) Ve estado, etapa, actor pendiente y tiempo en etapa. 3) Revisa línea de tiempo y documentos. 4) Abre o descarga una versión.
## Flujos alternos
- Carga manual: si su rol tiene la acción vigente, carga un documento o nueva versión con comentario.
- Generación automática: cada transición que produce un documento lo agrega (RULE-027): formulario enviado (snapshot), aprobaciones, RFQ, cotizaciones, comparativo, justificación/aprobación de sobrecosto, OC PDF, intentos de envío, recepción.
## Excepciones
REQ-ID inexistente → mensaje "No existe el requerimiento". Archivo que no es PDF → 422 ARCHIVO_NO_PERMITIDO; PDF > 10 MB → 422 ARCHIVO_EXCEDE_TAMANO (RULE-031, D-008). El selector de archivo filtra `accept="application/pdf"` y muestra el límite antes de cargar. Almacenamiento lleno → error claro, sin pérdida de metadatos (RISK-009).
## Reglas de negocio
RULE-023, RULE-025, RULE-026, RULE-027, RULE-028, RULE-031
## Datos de entrada
REQ-ID; para carga: tipo, archivo, comentario.
## Datos de salida
Expediente (encabezado de estado, eventos, documentos y versiones).
## Estados
No cambia el estado del requerimiento; lo refleja.
## Validaciones
Lectura para participantes (alcance de datos Q-028); escritura solo para el actor con acción vigente; sin borrado.
## Dependencias
TASK-003 (máquina de estados y bitácora), TASK-004 (servicios), almacenamiento IndexedDB para binarios.
## Pantallas Angular asociadas
UI-L-13 → **nuevo** `ExpedienteDrawerComponent` (`modules/sum-mod/shared/expediente`), panel lateral importado por todas las pantallas de sum y req (D-009: sin ventanas MDI).
## Integraciones
Ninguna externa. Binarios en IndexedDB del navegador; metadatos en el servicio local.
## Comportamiento esperado del prototipo
`ExpedienteService.obtener(numero)`, `.cargarDocumento(...)`, `.versiones(documentoId)`, `.descargar(versionId)` (A24 API-024..026).
## Criterios de aceptación
AC-F026 en `07-testing/acceptance-criteria.md`.
## Casos de prueba relacionados
TEST-035, TEST-036, TEST-037, TEST-038, TEST-044
## Evidencias
D-006; EVIDENCE-DB16, DB19; MAN-01..04
## Preguntas pendientes
Q-028
