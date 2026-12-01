---
type: verification-results
work_item: WI-001
status: draft
created_at: 2026-11-30
---

# Resultados de verificación — WI-001

> Ejecución automatizada con Playwright (Chrome, 1440×900) sobre `ng serve`, siguiendo `verification-plan-wi-001.md`. Rama `chore/wi-001-visual-verification`. **No se modificó código de la aplicación.**

## 1. Puerta automática

| Comprobación | Resultado |
|---|---|
| `ng test` | 15 archivos, **146 tests pasan** |
| `ng build` | Correcto. 2 advertencias de presupuesto CSS ya conocidas (`division-politica.component.css`, `app-shell.component.css`) |
| Consola del navegador durante todo el recorrido | **0 errores** |

## 2. Recorrido por criterios

| Criterio | Resultado | Notas |
|---|---|---|
| **AC-1 · TASK-006** Selector de rol | OK | 7 roles; cambiar de rol cambia las acciones (Visto bueno: solo lectura para Servicio, activo para CDA) |
| **AC-2 · TASK-007** Expediente drawer | OK con 1 defecto (H-01) | Abre desde Crear solicitud y bandejas; `position: fixed`, 864 px (60 % de 1440, máx. 920); línea de tiempo, firmas, documentos y visor PDF; "Solo PDF, máximo 10 MB" visible |
| TEST-044 adjuntos | OK | JPG → "Solo se permiten archivos PDF"; PDF 10,5 MB → "excede el máximo de 10 MB"; PDF 9,8 MB → documento creado |
| TEST-037 versionado | OK | Nueva versión → v2 vigente, Historial (2), sin opción de eliminar |
| TEST-035 visibilidad | OK | Servicio, Gerencia y Compras ven el expediente; ninguno ve la carga sin acción vigente |
| TEST-036 actor pendiente | OK | "Actor pendiente: Gerencia" y tiempo en etapa en nivel 2 |
| **AC-3 · TASK-008/009** Crear y consultas | OK | Paracetamol no aparece (RULE-024); borrador y campos restaurados al cambiar de opción (TEST-045); Guantes → EN_DESPACHO; Catéter → PENDIENTE_APROBACION; cancelar → "REQ-… cancelado"; filtro "pendientes de mi acción" y Actualizar |
| **AC-4 · TASK-010** Despacho | OK | Bodega ve la solicitud, la selecciona y despacha → ATENDIDO |
| **AC-5 · TASK-011/012** Aprobaciones y devueltas | OK | Devolver sin observación se bloquea; con observación pasa a Devueltas con motivo, nivel y fecha; Corregir abre el modo corrección con aviso; Reenviar → PENDIENTE_APROBACION; Devueltas es solo lectura para Compras; nivel 1 → nivel 2 → APROBADO |
| TEST-043 misma bandeja | OK | Suministros y Requisiciones muestran los mismos pendientes; aprobar en uno la retira del otro |
| **AC-6 · TASK-013** Tipo de compra | OK | Compras ve el APROBADO sin tipo, asigna y sale de la lista; Servicio no puede; aviso provisional visible (Q-031) |
| Layout a 1024 px | OK | Sin desborde horizontal |

Ruta despacho/aprobación inferida del seed: **confirmada** (Guantes 10 con existencia 500 → despacho; Catéter con existencia 0 → aprobación).

## 3. Hallazgos

| ID | Pantalla | Severidad | Tipo | Descripción | Tratamiento propuesto |
|---|---|---|---|---|---|
| **H-01** (resuelto) | Expediente drawer | Media | Visual | El botón **Cerrar** queda a y = 16 px, bajo la barra superior del shell (54 px). No se ve ni recibe clics; el elemento en ese punto es `user-hospital-text`. El usuario no puede cerrar el drawer con el ratón. La automatización solo pudo cerrarlo disparando el evento por código | **Corregido** en `expediente-drawer.component.css`: el velo y el drawer suben a z-index 1200/1201, por encima de la barra superior (1100). Verificado con clic real: Cerrar visible y clicable, el velo también cierra, ancho 864 px (60 %). Tests 146/146 y build correctos |
| OBS-01 | Crear solicitud | Baja | Observación | Tras enviar, el formulario conserva los datos enviados y "Enviar" sigue activo; "Nueva solicitud" está en el panel lateral. Es posible que sea intencional | Confirmar con el usuario; no se corrige sin decisión |
| OBS-02 | Aprobar solicitud › Sobrecosto | Info | Limitación | No se pudo ejercitar el detalle provisional del sobrecosto: ningún requerimiento llega a PENDIENTE_APROB_SOBRECOSTO hasta WI-004. La pestaña existe | Cubierto por TEST-019 (UI) en `aprobaciones.spec.ts`; verificar al implementar WI-004 |

## 4. Limitaciones

- La automatización no sustituye una revisión humana del aspecto visual; se revisaron capturas de las pantallas clave (despacho, Crear solicitud, drawer, cancelación) y el resto se validó por comportamiento.
- Los rótulos de pantalla se localizaron con `data-testid` y texto; el rol se cambió por el selector del shell.
- Playwright se instaló **fuera del repositorio** (carpeta temporal) con el Chrome del sistema; no se modificó `package.json`. Las 63 capturas quedaron en `C:\Users\danielpacheco\AppData\Local\Temp\pw-wi001\evidence\` y no están versionadas.

## 5. Cierre de WI-001

- [x] `ng test` y `ng build` en verde.
- [x] AC-1..AC-6 verificados con evidencia.
- [x] H-01 corregido y verificado en navegador (sin commitear).
- [ ] Hallazgos registrados como WI de corrección donde aplique (no hay defectos de lógica).
- [x] `kaddo guard`: el archivo tocado coincide con el ownership de WI-001. Aviso informativo de drift hasta que WI-001 se actualice (ver Learning).
- [ ] Sección Learning de WI-001.
- [ ] Cierre (`completed`) a decisión del usuario.
