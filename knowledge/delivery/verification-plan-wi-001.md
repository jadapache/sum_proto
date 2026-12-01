---
type: verification-plan
work_item: WI-001
status: draft
created_at: 2026-11-30
---

# Plan de verificación — WI-001 (verificación visual de TASK-006..013)

> Plan para revisión. No se ha ejecutado ninguna verificación. Rama de trabajo: `chore/wi-001-visual-verification`.

## 1. Objetivo y límites

Verificar en navegador que las pantallas de TASK-006..013 funcionan como indican sus Acceptance Criteria, y registrar cada hallazgo.

- **Alcance exclusivamente visual.** Cualquier corrección se limita a los 14 globs del `code:` de WI-001 (pantallas, selector de rol y componentes `shared/` nombrados).
- **Fuera de alcance:** lógica, servicios, modelos, `data/` y `core/shell/**`. Un defecto de lógica se documenta y se abre como WI de corrección; no se corrige aquí.
- **Sin funcionalidad nueva** y sin reabrir decisiones de alcance (solo se reportan).
- **Sin commits, push ni merge** sin confirmación.

## 2. Preparación

| Paso | Comando / acción | Resultado esperado |
|---|---|---|
| 1 | `npm test` (`ng test`) | Todos los tests en verde; anotar el número |
| 2 | `npm run build` (`ng build`) | Build sin errores; anotar advertencias (hay 2 de CSS preexistentes) |
| 3 | `npm start` (`ng serve`) y abrir la URL indicada | Aplicación cargada |
| 4 | Abrir DevTools > Consola | Sin errores durante todo el recorrido; registrar cualquiera que aparezca |
| 5 | Pulsar **Restablecer demo** en la barra del shell | Estado limpio (borra requerimientos, expediente, rol y niveles) |

**Importante:** el demo no trae requerimientos precargados; hay que crearlos durante la prueba. El estado vive en `localStorage` e IndexedDB del navegador: usar una ventana nueva o **Restablecer demo** entre bloques.

### Datos semilla útiles

| Dato | Valores |
|---|---|
| Roles (usuario → actor) | `solicitante` ACT-01 (ubicación Cirugía) · `bodega` ACT-02 · `cda` ACT-03 · `gerencia` ACT-04 · `compras` ACT-05 · `codigos` ACT-06 · `direccion` ACT-09 |
| Insumo con stock alto | Guantes de nitrilo talla M (INS-0001, existencia 500) |
| Insumo con stock bajo / cero | Jeringa 10 ml (40, mínimo 60) · Catéter venoso central 7 Fr (0) |
| Insumo fuera de alcance (RULE-024) | Paracetamol 500 mg (MED-0001, tipo 1): **no debe poder seleccionarse** |
| Niveles de aprobación activos | Nivel 1 Visto bueno CDA (ACT-03) y nivel 2 Gerencia (ACT-04). Los niveles 3..6 de Requisiciones están inactivos por defecto |

La ruta entre despacho y aprobación depende de comparar la cantidad pedida con la existencia (TR-03/04). Confirmarla en la primera ejecución con Guantes (stock alto) y Catéter (sin stock) y anotarla.

### Opciones de menú

| Módulo | Opción | Id | Cubre |
|---|---|---|---|
| Suministros | Crear solicitud | `mnu_sum_proc_soli_soli` | TASK-008 |
| Suministros | Solicitudes | `mnu_sum_proc_soli_cons_soli` | TASK-009 |
| Suministros | Visto bueno solicitudes | `mnu_sum_proc_soli_vsol` | TASK-011 |
| Suministros | Aprobar solicitud | `mnu_sum_proc_soli_asol` | TASK-011 |
| Suministros | Transacciones de inventario | `mnu_sum_proc_inve_tran` | TASK-010 |
| Requisiciones | Crear Solicitudes / Mis Solicitudes | `mnu_req_proc_csl` / `mnu_req_inic_msl` | TASK-008/009 |
| Requisiciones | Visto Bueno / Aprobacion | `mnu_req_proc_vob` / `mnu_req_proc_apr` | TASK-011 |
| Requisiciones | Actualizar Solicitudes Devueltas | `mnu_req_proc_dev` | TASK-012 |
| Requisiciones | Tipo de Compra | `mnu_req_proc_tic` | TASK-013 |

## 3. Recorrido por Acceptance Criteria

Marcar cada fila con OK, FALLA u OBS (observación) y referenciar la captura.

### AC-1 · TASK-006 · Selector de rol
| # | Paso | Resultado esperado |
|---|---|---|
| 1.1 | Cambiar el rol desde la barra del shell por cada uno de los 7 roles | El nombre del rol activo se refleja en la barra |
| 1.2 | Con cada rol, abrir Solicitudes y Visto bueno | Las bandejas y las acciones disponibles cambian según el rol |
| 1.3 | Pulsar **Restablecer demo** | Vuelve al estado inicial, incluido el rol |

### AC-2 · TASK-007 · Expediente drawer (TEST-035..038, 044, 045)
| # | Paso | Resultado esperado |
|---|---|---|
| 2.1 | Abrir el expediente desde Crear solicitud y desde una bandeja | El drawer se abre en ambos casos |
| 2.2 | Revisar el contenido | Encabezado, línea de tiempo, documentos, versiones y visor PDF |
| 2.3 | Medir el drawer (DevTools) | `position: fixed`, ≈ 60 % del viewport, máximo 920 px; ajustar solo si se ve mal |
| 2.4 | Ver el límite de carga | "PDF ≤ 10 MB" visible |
| 2.5 | Con un actor con acción vigente subir (a) un JPG, (b) un PDF de 10,5 MB, (c) uno de 9,8 MB | (a) rechazo por tipo, (b) rechazo por tamaño, sin guardar; (c) crea una versión (TEST-044) |
| 2.6 | Subir una nueva versión de un documento | Queda la versión n+1 vigente, la anterior consultable y **sin opción de eliminar** (TEST-037) |
| 2.7 | Abrir el expediente con roles Servicio, CDA, Gerencia y Compras | Todos lo ven; las acciones de carga dependen del rol (TEST-035) |
| 2.8 | Expediente de una solicitud pendiente de nivel 2 | Muestra "Gerencia" como actor pendiente y el tiempo en etapa (TEST-036) |

### AC-3 · TASK-008/009 · Crear solicitud y consultas
| # | Paso | Resultado esperado |
|---|---|---|
| 3.1 | Rol `solicitante`: crear una solicitud con Guantes y guardar borrador | Queda en BORRADOR con REQ-ID |
| 3.2 | Buscar Paracetamol en el selector | No aparece (RULE-024) |
| 3.3 | Dejar el formulario a medias, ir a otra opción y volver | El borrador se restaura (TEST-045) |
| 3.4 | Enviar, y también cancelar otra solicitud | Pasa a ENVIADO y a CANCELADO respectivamente |
| 3.5 | Corregir una solicitud devuelta (ver AC-5) | El formulario entra en modo corrección con el motivo visible |
| 3.6 | En Solicitudes y Mis Solicitudes aplicar el filtro "pendientes de mi acción" | Lista solo lo pendiente del rol; los filtros se restauran al volver (TEST-045) |
| 3.7 | Abrir el expediente desde la bandeja | Se abre el drawer de esa solicitud |
| 3.8 | Pulsar **Actualizar** | Recarga la lista sin error |

### AC-4 · TASK-010 · Despacho
| # | Paso | Resultado esperado |
|---|---|---|
| 4.1 | Solicitud con stock suficiente (Guantes), rol `bodega`, Transacciones de inventario | Aparece en la pestaña Despacho con insumo y servicio |
| 4.2 | Despachar | La solicitud pasa a ATENDIDO y baja la existencia (movimiento simulado) |

### AC-5 · TASK-011/012 · Aprobaciones y devueltas
| # | Paso | Resultado esperado |
|---|---|---|
| 5.1 | Solicitud sin stock (Catéter), rol `cda`, Visto bueno | Aparece como pendiente de nivel 1 |
| 5.2 | Rechazar o devolver sin observación | Se bloquea: la observación es obligatoria |
| 5.3 | Devolver con observación; revisar en Actualizar Solicitudes Devueltas | Aparece en BORRADOR con motivo, quién devolvió, nivel y fecha |
| 5.4 | **Corregir** y **Reenviar** con el rol `solicitante` | Corregir abre el formulario en la misma pantalla; Reenviar la envía de nuevo |
| 5.5 | Con otro rol abrir Devueltas | Solo lectura |
| 5.6 | Aprobar nivel 1 y luego nivel 2 con `gerencia` | Pasa por PENDIENTE_APROBACION y termina APROBADO |
| 5.7 | Misma solicitud en Suministros › Visto bueno y en Requisiciones › Visto Bueno | Los mismos pendientes; aprobar en uno la retira del otro (TEST-043) |
| 5.8 | Nivel 2: pestaña Sobrecosto | Existe; el detalle provisional indica que el comparativo llegará con Cotizaciones (esperado hasta WI-004) |

### AC-6 · TASK-013 · Tipo de compra
| # | Paso | Resultado esperado |
|---|---|---|
| 6.1 | Rol `compras`, Tipo de Compra | Lista solo solicitudes APROBADO sin tipo |
| 6.2 | Asignar un tipo | Se guarda y la solicitud sale de la lista |
| 6.3 | Probar con otro rol | No puede asignar (solo Compras) |
| 6.4 | Observar el aviso del catálogo | Indica que es provisional (Q-031) |

### Comprobaciones transversales
- Cada transición queda en la bitácora (RULE-023) y los documentos generados quedan en el expediente (RULE-027).
- Ninguna pantalla abre otra automáticamente (D-009: sin MDI, comandos ni atajos).
- Layout correcto en un ancho de ventana reducido y sin desbordes horizontales visibles.
- Sin errores ni avisos nuevos en la consola.

## 4. Evidencia

- Una captura por pantalla y rol relevante, nombrada `AC<n>-<paso>-<rol>.png`, guardada **fuera del repositorio** hasta decidir dónde versionarla.
- Resultado de `ng test` y `ng build` (resumen).
- Tabla de resultados de la sección 3 completada.

## 5. Registro de hallazgos

| ID | Pantalla | Paso | Severidad (bloqueante / menor / cosmético) | Tipo | Descripción | Tratamiento |
|---|---|---|---|---|---|---|
| H-01 | | | | Visual / Lógica | | Corregir aquí (dentro del `code:`) / WI aparte |

**Regla de tratamiento:** un ajuste visual dentro de los 14 globs se corrige en esta rama; un defecto de lógica, servicio, modelo, datos o shell se documenta y se propone como WI de corrección. Cada hallazgo debe quedar también en `implementation-progress.md` o como WI.

## 6. Criterios de cierre de WI-001

- [ ] `ng test` y `ng build` en verde.
- [ ] AC-1..AC-6 verificados con evidencia, sin filas FALLA abiertas o con su WI de corrección creado.
- [ ] Hallazgos registrados.
- [ ] `kaddo guard` sin avisos relevantes sobre los archivos tocados.
- [ ] Sección Learning de WI-001 completada.
- [ ] El cierre (`completed`) lo decide el usuario.

## 7. Riesgos y supuestos

- La ruta despacho/aprobación según stock (TR-03/04) está inferida del seed; confirmarla en la primera ejecución.
- El verificador no tiene un navegador automatizado en esta sesión: el recorrido es manual salvo que se decida automatizarlo (Playwright está fuera de la base, pendiente de decisión).
- El estado persiste en el navegador; un estado sucio puede falsear resultados. Restablecer entre bloques.
- Las pantallas de WI-002 en adelante no existen todavía, de modo que no se verifican aquí.
