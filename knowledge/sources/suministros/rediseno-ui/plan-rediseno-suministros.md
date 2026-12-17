# Plan de implementación — Rediseño de Suministros (Piloto SUM)

- **Destinatario:** agente de código que trabaja en `C:\Dev\SumPrototype` (Angular 22, standalone + signals, sin backend).
- **Fecha:** 2026-12-04.
- **Fuente visual:** lienzo «Rediseño Suministros — Panel de solicitudes y flujo unificado» (https://claude.ai/artifact/6RCia1X5ca8MvSmmYkz51L, versión 1796419884-0c8d). Cada tablero es un archivo `project/*.dc.html` (HTML estático con estilos en línea; se leen con `read_file` o se abren en el lienzo).
- **Tableros en el repo:** `knowledge/sources/suministros/rediseno-ui/*.dc.html` (copia de la versión indicada; ábrelos en el navegador, son HTML estático con estilos en línea; `support.js` no está y no hace falta). Índice en el `README.md` de esa carpeta. `OrdenCompraBitacora` no se copió (obsoleto).
- **Alcance:** llevar al prototipo las interfaces rediseñadas y el flujo unificado, sin reconstruir la UI desde cero.

---

## 1. Cómo usar este plan

1. **Los tableros son la fuente de verdad**: lo que muestra cada interfaz (columnas, etiquetas, orden, colores, textos, datos de ejemplo, acciones por estado) es lo que se implementa. Este plan se redactó leyendo el contenido de cada tablero, no solo sus descripciones. Si dos tableros se contradicen, vale el de la pantalla específica (p. ej. `OrdenCompra` sobre el texto de `Flujo`); la sección 7 dice cuáles diferencias existen y cuál se toma. El Anexo C relaciona cada paso del flujo con su pantalla.
2. **Este plan manda sobre el repo** en lo funcional. Reemplaza lo dicho en D-011..D-014 y WI-021..WI-027 donde haya conflicto. Se propone registrarlo como **D-015** en `knowledge/tech/decisions/decisions-log.md`.
3. **No inventar.** Si algo no está en un tablero ni en este plan, está en la sección 8 (vacíos). Conserva el comportamiento actual y pregunta al usuario antes de diseñarlo.
4. **No reconstruir.** Reutiliza y ajusta: `app-panel-filtros`, `app-tarjeta-resultados`, `app-multiselect-dropdown`, `app-campo-fecha`, `app-expediente-drawer`, `app-items-solicitud`, `stock-panel`, `bandeja-base`, `vista-lista`, `estilos/pantalla.css`. Sigue siendo un prototipo: datos en `localStorage`/IndexedDB, nada contra la base legada.
5. **No agregar textos de ayuda ni etiquetas descriptivas** que el tablero no tenga. Validaciones en texto rojo. Los textos de la UI son los de los tableros, tal cual.
6. **Un Work Item a la vez**, en el orden de la sección 5. Al cerrar cada uno: `ng test` y `ng build` en verde, comparación lado a lado con el tablero (captura del navegador) y el WI documentado en `knowledge/delivery/work-items/` con el formato de `WI-021` (frontmatter Kaddo).
7. **Git.** Kaddo no ejecuta git sin confirmación explícita del usuario: propón los commits y espera el visto bueno. Formato obligatorio (`CLAUDE.md`, validado por commitlint/husky): `<tipo>(<scope opcional>): <descripción>`; tipos `feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert`; descripción en imperativo, minúscula inicial, sin punto final, ≤100 caracteres; **el scope solo puede ser el identificador de la task o review** (`wi-030`, `review-003`), nunca una capa o módulo (`frontend`, `shell`, `expediente`… están prohibidos); un commit = un cambio lógico; sin `--no-verify`. Ejemplos: `feat(wi-033): add multi-select to the requirements grid`, `test(wi-035): cover bulk approval signing`.
8. **No modificar** `knowledge/sources/`.
9. Reconcilia el roadmap: el `roadmap.md` reserva WI-024, WI-028 y WI-029 sin archivo. Este plan abre **RM-014** con WI-030 en adelante; WI-028 (expediente con etapas visibles) queda absorbido por WI-036 y WI-024 (multi-ítem aguas abajo) por WI-038/WI-040. Confirma con el usuario antes de renumerar.

---

## 2. Qué cambia respecto al repo actual

| Tema | Hoy en el repo | Rediseño |
|---|---|---|
| Módulos | Suministros y Requisiciones, con las mismas pantallas en dos menús | Un solo módulo Suministros; sección nueva **«Insumos»**. Requisiciones sale del menú |
| Panel | Consulta de solicitudes, Mis Solicitudes, Aprobar solicitud, Solicitudes en revisión como pantallas separadas | Una sola pantalla **«Requerimientos»** con pestañas **Requerimiento** (crear) y **Consultar** (grilla; es la que abre por defecto) |
| Nomenclatura | Solicitud(es), «Crear solicitud» | **Requerimiento(s)**, «Nuevo requerimiento». «Solicitudes de código» no se renombra |
| ID | `REQ-2026-00701`, `OC-AAAA-NNNNN` | Número entero autoincremental, columna «Id / Req.» (y de la OC) |
| Estados | 7 (Solicitado, Aprobado, Verificado, Cotizado, Producto Creado, Orden de Compra, Recibido) | **9**: Pendiente, Devuelto, Rechazado, Aprobado, Atendido sin compra, Verificado, Cotizado, Orden de Compra, Cerrado. Se quita Producto Creado |
| Expediente | 5 carriles (Requerimiento, Cotización, Códigos, Orden de compra, Recepción) | Línea de 5 etapas: Solicitado, En Revisión, Gestión de Compra, OC Enviada, Recibido |
| Firmas | 4 (con Analista Junior de Calidad), sin rechazo | **3**: Especialista → Jefe del Servicio → Gerencia. Rechazo con observación obligatoria. Gerencia aprueba en lote con modal de firma |
| Roles | Se retiran Analista Junior de Calidad (ACT-14) y Profesional Junior de Compras (ACT-10) | Se agregan **Jefe de Compras** y **Tablas Básicas**. Planeación valida dentro del expediente |
| Validación de existencias | Pantalla «Solicitudes en revisión» | Dentro del expediente (panel lateral), **por insumo** |
| Tipo de compra | Pantalla y dato obligatorio antes de la RFQ | **Se elimina.** Se decide por el código activo del producto |
| Asignación | No existe | Nueva: el Jefe de Compras reparte requerimientos a un auxiliar en un modal |
| Cotizaciones | 3 pestañas (RFQ, Ofertas, Comparativo) | Lista por requerimiento + un espacio por requerimiento (seguimiento RFQ, comparativo, selección) |
| Productos nuevos | «Actualiza productos» | **«Solicitudes de código»** (Tablas Básicas) |
| OC duplicada | Modal con botón «Entendido» | Modal que **bloquea** y ofrece «Ver orden existente» |
| Recepción | «Despacho y Recepción» | **«Recepción en bodega»**; el requerimiento pasa a Cerrado |

---

## 3. Flujo, estados y roles (referencia funcional)

### 3.1 Estados (9) y su etapa en el expediente

| Estado | Etapa | Cuándo se asigna | Actúa | Chip (fondo / texto) |
|---|---|---|---|---|
| Pendiente | Solicitado | Se registra y entra a aprobaciones | Especialista · Jefe del Servicio · Gerencia | `#fff3cd` / `#7a4b05` |
| Devuelto | Solicitado | Rechaza el Especialista o el Jefe, con observación obligatoria | Servicio solicitante | `#ffe2c7` / `#9a3412` |
| Rechazado | Solicitado | Rechaza Gerencia; se cierra con el motivo | Solo consulta | `#f8d7da` / `#b91c1c` |
| Aprobado | En Revisión | Tres aprobaciones registradas | Planeación | `#d4edda` / `#166534` |
| Atendido sin compra | En Revisión | Hay homólogo o existencia que cubre; se despacha o traslada y termina | Solo consulta | `#dff3ef` / `#0f5f52` |
| Verificado | Gestión de Compra | Planeación decide cotizar; Compras ya ve la solicitud | Jefe de Compras · Auxiliar | `#e6e0f8` / `#4c3a99` |
| Cotizado | Gestión de Compra | Proveedor adjudicado (con justificación si no es el menor valor); incluye la creación interna del código | Auxiliar · Tablas Básicas | `#d7e5f2` / `#094e95` |
| Orden de Compra | OC Enviada | OC emitida y enviada al proveedor | Bodega | `#cdebf2` / `#0b5568` |
| Cerrado | Recibido | Bodega registra el ingreso | Solo consulta | `#e3e8ee` / `#334155` |

Chip: `display:inline-block; padding:2px 10px; border-radius:10px; font-size:11px; font-weight:600`.

Valores sugeridos para el enum: `PENDIENTE, DEVUELTO, RECHAZADO, APROBADO, ATENDIDO_SIN_COMPRA, VERIFICADO, COTIZADO, ORDEN_COMPRA, CERRADO`. La etapa interna (`Etapa`) puede conservarse para el paso fino; solo cambia el mapeo etapa → estado y estado → etapa del expediente. «Producto Creado» desaparece: la creación del código es interna y el requerimiento sigue en Cotizado.

### 3.2 Transiciones

1. **Crear** → Pendiente (nivel 1).
2. **Especialista aprueba** → nivel 2. **Jefe del Servicio aprueba** → nivel 3. **Gerencia aprueba** → Aprobado. Cada firma guarda usuario, fecha y hora.
3. **Rechazo del Especialista o del Jefe** → Devuelto, con observación obligatoria; el solicitante usa «Corregir y reenviar» (vuelve a Pendiente). **Rechazo de Gerencia** → Rechazado (cierra con el motivo).
4. **Planeación** revisa por insumo (homólogo, existencias CSH/HIC/ICV, antecedentes) y pulsa «Confirmar validación»:
   - si hay homólogo o existencia que cubra → **Atendido sin compra** (despacho o traslado interno; fin);
   - si no cubre → decide cotizar → **Verificado**. No se habilita la compra si hay homólogo o existencia, salvo justificación registrada por Planeación.
5. **Jefe de Compras asigna** uno o varios requerimientos a un auxiliar. Quedan responsable y fecha de asignación; el estado sigue en Verificado.
6. **Auxiliar de Compras** envía la RFQ, hace seguimiento, compara solo los proveedores confirmados, selecciona proveedor y **Adjudica** → Cotizado. Justificación obligatoria solo si no elige la oferta de menor valor; el sobrecosto solo exige esa justificación (sin aprobación adicional). La revisión técnica de ofertas es por correo, fuera del sistema.
7. **Código:** si el producto ya tiene código activo → salta a la OC. Si no → «Solicitar código» (ficha técnica, INVIMA, UDI, aval técnico) y **Tablas Básicas** crea y activa el código en las 4 sedes. Sin proveedor adjudicado y soportes completos no se crea ni activa.
8. **OC asistida:** el Auxiliar emite la OC; el sistema la envía en PDF con reintento automático → **Orden de Compra**. Si ya hay otra OC abierta del mismo producto, el modal **bloquea** (no hay opción de continuar).
9. **Bodega** registra la recepción → **Cerrado**.

### 3.3 Roles y bandeja («Requieren mi acción»)

| Rol | Ve en «Requieren mi acción» | Botón único de la fila | Abre |
|---|---|---|---|
| Servicio solicitante | Requerimientos devueltos | Corregir y reenviar | Pestaña Requerimiento con los datos cargados |
| Especialista · Jefe del Servicio | Pendientes de su servicio | Aprobar | Modal de firma |
| Gerencia | Pendientes con las dos aprobaciones previas | Aprobar | Modal de firma |
| Coord. Planeación e Insumos Médicos | Aprobados por verificar | Revisar requerimiento | Expediente (panel lateral) |
| Jefe de Compras | Verificados sin responsable | Asignar auxiliar | Modal de asignación |
| Auxiliar de Compras | Asignados a mí, adjudicados, con código activo | Gestionar cotización · Solicitar código · Generar OC | Cotizaciones · Solicitudes de código · Orden de compra |
| Tablas Básicas | Solicitudes de código pendientes | Revisar | Solicitudes de código |
| Bodega | OC enviadas por recibir | Recibir mercancía | Recepción en bodega |

En cualquier otro caso, el botón es **«Ver expediente»** (estados Cerrado, Orden de Compra, Atendido sin compra, o un Pendiente donde el rol no actúa).

---

## 4. Estándar visual y componentes compartidos

Tomado de los tableros (el repo ya tiene gran parte en `estilos/pantalla.css`; ajusta, no dupliques):

- **Tipografía y color:** Poppins; azul `#226cb6`; texto `#24354e`; gris `#5e5e5e`; fondo de página `#f4f5f7`.
- **Cards:** blancas, radio 20, borde `1px #dee1e4`, sombra `0 1px 2px rgba(0,0,0,.05)`.
- **Tablas:** encabezado `#d7e5f2`, texto `#14304f`, 13px, peso 700; celdas 12.5px, separador `#dee1e4`; fila seleccionada `#e9eef4`. Encabezados de dos líneas donde el tablero los parte («Id<br>Req.», «Fecha<br>Solicitud»). Flechas ↕ de orden en las columnas ordenables (la activa ↑/↓).
- **Fechas** con hora (`2026-11-27 09:12`). Una fecha vencida se marca solo con el color rojo `#b91c1c` (sin borde ni fondo).
- **Prioridad** como texto plano (Crítico, Alto, Medio, Bajo). **Estado** como chip (3.1).
- **Acción por fila:** botón sin borde, icono azul `#226cb6` (16px) + texto gris `#5e5e5e` 13px, en la columna fija a la derecha con encabezado «Acción» (singular). Un solo botón por fila.
- **Tiempo en etapa:** «1 día y 8 horas»; menos de 24 h solo horas.
- **Pestañas** sobre el fondo gris, sin franja blanca: «Requerimiento» | «Consultar» (activa en azul `#226cb6`, peso 600, subrayado 2px).
- **Selección múltiple** (Requerimientos, Aprobación, Asignación): fila «Seleccionar todos» con checkbox sobre la tabla; primera columna con encabezado de texto «Seleccionar»; contador «N de M seleccionadas» a la derecha del título de resultados; sin botón «Quitar selección» (se quita con el checkbox). Con selección múltiple activa, **se inhabilitan los botones de acción individual** de las filas (en Aprobación y Asignación).
- **Barra de selección** (sobre la grilla, cuando hay marcadas): «N de M seleccionadas · {mensaje}» + botones. Aprobación: «se aprobarán como Gerencia (aprobación final)»; botones «Rechazar seleccionadas» y «Aprobar seleccionadas». Asignación: «se asignarán al auxiliar de compras que elijas»; botón «Asignar auxiliar».
- **Filtro «Requieren mi acción N»:** botón gris (`#f5f5f5`, texto `#6b7480`, borde `#e3e6e9`) con contador, junto a «Buscar»; reemplaza a las pestañas por bandeja. En Cotizaciones el equivalente es «Mis asignadas N».
- **Filtros (Requerimientos):** Buscar (ID o insumo), Estado, Tipo de producto, Servicio, Período («Últimos 30 días»), «Limpiar filtros», «Buscar». Orden por defecto: prioridad (Crítico → Bajo) y, a igual prioridad, la más antigua primero.
- **Botones:** primario azul `#226cb6` texto blanco, alto 37, radio 12; secundario blanco con borde `#dee1e4`. Modales: velo `rgba(13,21,32,.45)`, radio 20, pie con Cancelar + acción primaria.
- **Menú lateral:** riel azul oscuro `#04366b` (64px) + panel de 240px con el módulo activo; ítem activo `#d7e5f2` / `#094e95` peso 600.
- **Moneda** `es-CO` («$ 2.356.200»).

---

## 5. Work Items (en orden de ejecución)

Cada WI lista: tableros que lo definen, cambios y criterios de aceptación. «Archivos probables» son puntos de partida a verificar leyendo el código; no es una lista cerrada.

### WI-030 — Modelo de dominio: 9 estados, 3 aprobaciones, roles e ID numérico
- **Tablero:** Estados, Flujo (parte vigente), Validación (tabla de bandeja por rol).
- **Cambios:** `EstadoFlujo` de 9 valores y `estadoDeEtapa`/etapas de expediente según 3.1; `Requerimiento.numero` → entero autoincremental (y la OC); cadena de 3 firmas (retirar nivel Calidad y el rol ACT-14; retirar ACT-10); roles nuevos Jefe de Compras y Tablas Básicas; observación obligatoria en rechazo; asignación (`auxiliar`, `fechaAsignacion`) y validación de Planeación **por insumo** (`homologoId`, `cubre`) en el modelo; quitar `tipoCompraId` y su validación previa a la RFQ; migración o reinicio de datos demo (nuevas claves de `localStorage`).
- **Archivos probables:** `models/enums.ts`, `models/requerimiento.model.ts`, `domain/flujo-compras.ts`, `domain/etapas-requerimiento.ts`, `domain/migracion-estados.ts`, `domain/bandeja.ts`, `domain/guia-etapa.ts`, `domain/carril.ts`, `services/requerimiento.service.ts`, `services/aprobacion*.service.ts`, `services/usuario.service.ts`, `data/seed.mock.ts`, `components/selector-rol.component.ts`.
- **Aceptación:** pruebas de transición para cada flecha de 3.2; Devuelto exige observación; Gerencia es la última firma; no existe Calidad ni tipo de compra; selector de rol lista los roles de 3.3; datos demo coherentes con el Anexo A.

### WI-031 — Menú y registro de pantallas: sección «Insumos»
- **Tablero:** Menú (estructura «Propuesta»; el texto «Qué pasa con Requisiciones» está desactualizado, ver sección 7).
- **Cambios:** en Suministros, sección **Insumos** con: Requerimientos, Cotizaciones, Solicitudes de código, Orden de compra, Recepción en bodega; luego **Informes** (Consolidado por producto · por ubicación; Requisiciones · Requisiciones ampliado), **Configuración** y **Ayuda**. Retirar Requisiciones del menú y absorber sus pantallas (Mis Solicitudes → pestaña Consultar; Aprobación → Requerimientos; Tipo de Compra → eliminada; Tabulaciones → Cotizaciones; Informes → Suministros › Informes). Actualizar `SUM_MOD_FORMS`, `form-registry`, rutas por slug y atajos.
- **Archivos probables:** `core/shell/menu-data.ts` (ids `mnu_sum_*`; cuidado: es un JSON legado de ~240 KB, edita solo el árbol de Suministros), `sum-mod.registry.ts`, `req-mod.registry.ts`, `core/shell/form-registry.ts`, `core/shell/services/slug-router.ts` (+ su spec), `core/atajos/*`.
- **Aceptación:** el menú coincide con el tablero Menú (propuesta); las rutas profundas antiguas no se rompen (redirigen o se retiran con su spec); `slug-router.spec` en verde.

### WI-032 — Componentes compartidos de grilla
- **Tablero:** Main, Aprobar, Asignación, Cotización (lista) — todos comparten estructura.
- **Cambios:** extraer/ajustar un solo patrón de grilla: filtros de la sección 4, filtro «Requieren mi acción»/«Mis asignadas» con contador, selección múltiple (fila «Seleccionar todos», columna «Seleccionar», contador, barra), orden por encabezado (asc → desc → orden por defecto), columna «Acción» con icono + texto, chip de estado, tiempo en etapa, paginación («Mostrando 1–10 de 47», `10 por página`). La grilla recibe sus columnas por configuración para reutilizarla en Requerimientos, Aprobación, Asignación y Cotizaciones.
- **Archivos probables:** `shared/bandeja/*`, `shared/lista/*`, `shared/aprobaciones/*`, `shared/components/filtros/*`, `shared/estilos/pantalla.css`.
- **Aceptación:** pruebas de selección (todos, parcial, deshabilitar acciones individuales), de orden y del formato de tiempo en etapa («1 día y 8 horas»; solo horas si < 24 h).

### WI-033 — Pantalla «Requerimientos» (pestaña Consultar)
- **Tablero:** Main.
- **Cambios:** título «Requerimientos», miga «Suministros / Insumos / Requerimientos», botón «Actualizar». Pestañas «Requerimiento» | «Consultar» (Consultar por defecto). Grilla: Seleccionar · Id / Req. · Prioridad · Servicio · Fecha / Solicitud · Estado · Acción. Una fila por requerimiento (sin insumo, cantidad, tipo, «pendiente de» ni días). Botón de acción por estado y rol (3.3). «Requieren mi acción» filtra la bandeja del rol. Clic en el Id abre el expediente (WI-036).
- **Archivos probables:** `pages/consulta-solicitudes/*`, `pages/mis-solicitudes/*` (se fusionan), `shared/bandeja/*`, `sum-mod.registry.ts`.
- **Aceptación:** con el rol Gerencia, «Requieren mi acción» cuenta los pendientes de firma; el orden por defecto es prioridad y antigüedad; cada estado muestra la acción de 3.3; la fila de un estado sin acción para el rol muestra «Ver expediente».

### WI-034 — Pestaña «Requerimiento» (crear/editar) y modal «Listado de atenciones»
- **Tablero:** NuevaSolicitud (formulario vigente) y el modal «Listado de atenciones» de NuevaSolicitudModal.
- **Cambios:** el formulario vive en la pestaña «Requerimiento» (sin pantalla aparte ni botón «Nuevo requerimiento»). Primera card sin título ni icono: Servicio / ubicación, Prioridad, Tipo de producto (Insumo, Medicamento, Bien devolutivo, Reactivo), Solicitud por (Nuevo/Baja). Panel colapsado «Solicitante» con el nombre del solicitante y del Jefe del Servicio; si faltan datos de contacto, texto rojo «Falta información por ingresar» (al desplegarlo se completan celular y mail; los datos del solicitante se guardan solo si se modifican). Card «Insumos solicitados»: «Agregar insumo» con búsqueda tipo like («Cat*7») y lista de resultados; grilla con las columnas reales: # · Nombre del producto requerido (chip «No codificado») · Marca y especificaciones del equipo solicitado · Precio estimado · Nombre del paciente · Cantidad · Presentación · Forma de facturación (Venta a paciente / Consumo) · Producto para consumo constante (SÍ/NO + Cant. mensual) · quitar. Debajo, separado por línea: **Justificación** (contador 0/500; único campo de texto) y el panel **Atención** que se despliega al detectar «Cirugía» (o parte de la palabra): «Buscar por» Id de atención o Cliente (nombre o documento) + «Buscar»; muestra Cliente, Tipo de atención, Atención Nº, Fecha de ingreso, médico y Diagnóstico principal. Si busca por cliente abre el modal **«Listado de atenciones»** (Cliente · Tipo de atención · Fecha de ingreso · Médico · Estado, «Total registros encontrados: N», Cancelar / Seleccionar). Pie: **Cancelar / Guardar** (sin «Guardar borrador»). «Corregir y reenviar» abre esta pestaña con los datos del requerimiento devuelto.
- **Archivos probables:** `pages/crear-solicitud/*`, `models/form-solicitud.ts`, `domain/cirugia.ts`, `services/requerimiento.service.ts`.
- **Aceptación:** validaciones en rojo; la búsqueda «Cat*7» lista catéteres de 7 Fr; el panel de atención aparece al escribir «ciru…»; Guardar crea el requerimiento en Pendiente con ID numérico y vuelve a Consultar; Cancelar descarta.

### WI-035 — Aprobación en lote, modal de firma y rechazo
- **Tablero:** Aprobar, Firma.
- **Cambios:** con el rol Gerencia (o Especialista/Jefe en su nivel), la grilla de Requerimientos muestra «Aprobar» por fila y la barra masiva «N de M seleccionadas · se aprobarán como Gerencia (aprobación final)» con «Rechazar seleccionadas» y «Aprobar seleccionadas». «Aprobar»/«Aprobar seleccionadas» abre el **modal «Firmar aprobación»** (640 px): mini-tabla de los requerimientos (Id / Req., Prioridad, Servicio, Fecha / Solicitud), «Firmante» (solo lectura: `usuario · rol`) y «Contraseña»; Cancelar / «Firmar y aprobar». Cada firma se revalida por separado e informa «X de N aprobadas» con las que fallaron. El rechazo exige observación obligatoria (ver sección 8).
- **Archivos probables:** `shared/aprobaciones/*`, `pages/aprobaciones/*`, `services/aprobacion-flujo.service.ts`, `services/aprobacion.service.ts`.
- **Aceptación:** una firma con observación vacía en rechazo se bloquea en rojo; tras 3 aprobaciones el estado es Aprobado; el rechazo del Especialista/Jefe deja Devuelto y el de Gerencia deja Rechazado; con selección múltiple las acciones individuales quedan inhabilitadas.

### WI-036 — Expediente (panel lateral) con validación de Planeación
- **Tablero:** Detalle, DetalleExistencias, DetalleHomologo (solo el panel y los modales; ver sección 7).
- **Cambios:** panel lateral: cabecera «Solicitud Nro. N», chip de estado y «1 día y 8 horas en esta etapa», acciones «Ver PDF» y «Cerrar». Línea de 5 etapas (Solicitado, En Revisión, Gestión de Compra, OC Enviada, Recibido) con el texto guía de la etapa. Sección «Detalles Solicitud» (recuadro con título sobre el borde: servicio/sede, registrada, impacto clínico, tipo de producto, prioridad; solicitante y Jefe del Servicio con extensión y correo al final). «Insumos solicitados» con columnas reales sin precio estimado y **por insumo**: Existencia (total de todas las bodegas + lupa que abre el modal de existencias), Producto homólogo (dropdown con filtro; lista «Homólogos de X · n de m» con disponibilidad, «Sin existencia» y «Sin homólogo») y «¿Cubre la necesidad?» Sí/No. Resumen «Validación de Planeación: n de m insumos validados · Sí cubre · No cubre · Sin validar» y botón **«Confirmar validación»**. Modal **«Existencias y antecedentes de compra»**: existencias por bodega (CSH/HIC/ICV), bodega de consignación **separada** (proveedor · bodega · disponible) y antecedentes de compra (fecha · OC · proveedor · cantidad · valor unitario). Secciones **Firmas** (nivel 1 Especialista, 2 Jefe del Servicio, 3 Gerencia, con usuario y fecha-hora) y **Bitácora** (creación y cada modificación, más recientes primero). Sin badge de prioridad junto al estado.
- **Archivos probables:** `shared/expediente/*`, `shared/items-solicitud/*`, `shared/stock-panel/*`, `domain/guia-etapa.ts`, `domain/carril.ts`, `pages/revision-solicitudes/*` (se retira), `services/revision.service.ts`, `services/expediente.service.ts`.
- **Aceptación:** Planeación valida por insumo; todos cubiertos → Atendido sin compra; si no cubre → Verificado; el modal de existencias muestra la consignación aparte; el dropdown de homólogos filtra al escribir; las demás etapas del expediente son de solo lectura para otros roles.

### WI-037 — Asignación del Jefe de Compras
- **Tablero:** Asignación.
- **Cambios:** misma grilla de Requerimientos con los Verificados sin responsable y acción «Asignar auxiliar». Modal **«Asignar requerimientos»**: tabla (Id / Req., Prioridad, Servicio, Fecha / Solicitud, Estado, Insumos), lista de «Auxiliar de Compras» con «N en gestión», «Fecha de asignación» (hoy por defecto), pie «N requerimientos · Cancelar · Asignar».
- **Archivos probables:** `shared/bandeja/*`, nuevo servicio de asignación (o extender `requerimiento.service.ts`).
- **Aceptación:** tras asignar quedan responsable y fecha; el requerimiento aparece en «Mis asignadas» del auxiliar y su contador «en gestión» sube.

### WI-038 — Cotizaciones: lista y espacio por requerimiento
- **Tablero:** CotizacionLista, Cotizacion, CotizacionProveedores (solo el modal).
- **Cambios:** **Lista:** título «Cotizaciones», filtros (Buscar ID o insumo, Estado, Prioridad, Tipo de producto, Servicio, Período), «Mis asignadas N»; grilla «Requerimientos por cotizar — N resultado(s)»: Id / Req. · Prioridad · Servicio · Fecha / Asignada · Fecha / Vencimiento · Estado (RFQ: «2 de 4 recibidas», «RFQ sin enviar») · Acción «Gestionar cotización». Sin insumo ni cantidad. **Espacio del requerimiento** (miga «Suministros / Insumos / Cotizaciones / Requerimiento {Id}», «Volver a cotizaciones», sin resumen superior del requerimiento): «Seguimiento de solicitudes de cotización» con «Agregar proveedor» y «Enviar RFQ», tabla Proveedor · RFQ enviada · Vence · Estado (Respondió / Sin respuesta · vence en N días / Vencida sin respuesta / Por enviar) · Acción (Enviar recordatorio / Quitar); «Cuadro comparativo — N proveedor(es) confirmado(s)» con selección, chip «Menor valor», Valor total con IVA, Entrega (días), Pago, Garantía y Soportes («3 de 3»); «Selección del proveedor» con aviso «No es la oferta de menor valor. Supera en $ X (Y %) a …; requiere justificación.» y campo Justificación (solo entonces); Cancelar / **Adjudicar**. Modal **«Agregar proveedores»** (búsqueda, Categoría, Ciudad, «Limpiar filtros»; tabla con checkbox, Proveedor, NIT, Categoría, Ciudad, Última cotización o «Ya agregado»; pie «N proveedores seleccionados · Cancelar · Agregar»). Se retiran las pestañas RFQ/Ofertas/Comparativo, la revisión técnica y el estado «Pendiente de revisión técnica».
- **Archivos probables:** `pages/cotizaciones/*` (rfq, ofertas, comparativo), `services/cotizacion.service.ts`, `services/comparativo.service.ts`, `services/revision-oferta.service.ts` (se retira), `models/cotizacion.model.ts`, `models/comparativo.model.ts`.
- **Aceptación:** el comparativo solo incluye proveedores confirmados; elegir una oferta que no es la de menor valor exige justificación y calcula la diferencia en $ y %; adjudicar deja el estado Cotizado.

### WI-039 — Solicitudes de código (Tablas Básicas)
- **Tablero:** Codigo.
- **Cambios:** pantalla «Solicitudes de código» (miga «Suministros / Insumos / Solicitudes de código»). Grilla «Solicitudes de creación de código — N resultado(s)»: ID · Producto nuevo · Tipo · Proveedor adjudicado · Solicitado por · Fecha · Soportes (chip «3 de 4», verde si 4 de 4, rojo si faltan) · Acción «Revisar». **Comportamiento de la acción** (igual al de Datos dinámicos del sistema actual, observado en `appqas.fcv.org/entorno/datos-dinamicos`): la card **«Revisar solicitud de código»** aparece **encima de la grilla** (en el tablero se muestra abierta), la fila queda resaltada en gris y se hace scroll a la card; Cancelar la cierra y vuelve a la grilla. Contenido: «Datos del código» (Nombre del producto, Tipo de producto y Proveedor asociado **bloqueados** en gris con candado y la nota «No editable: heredado de la solicitud»; editables Clasificación de riesgo, Presentación, Unidad de medida), «Soportes técnicos y sanitarios» (Ficha técnica, Registro INVIMA, Código UDI, Aval técnico del servicio solicitante: icono de check o X, nombre del archivo o «Falta el soporte», botón «Ver» o «Solicitar al auxiliar»), «Activación multisede» (HIC, ICV, IMAP, Comercializadora). Pie: mensaje rojo «Faltan soportes: no se puede crear ni activar el código» mientras falte alguno, y botones Cancelar · Devolver al auxiliar · **Crear y activar código** (deshabilitado hasta tener los 4 soportes). En Cotizaciones/Requerimientos, el Auxiliar llega aquí con «Solicitar código» cuando el producto no tiene código activo.
- **Archivos probables:** `pages/actualiza-productos/*` (se reemplaza), `services/catalogacion.service.ts`, `services/documentacion-sanitaria.service.ts`, `models/catalogacion.model.ts`, `models/documentacion-sanitaria.model.ts`.
- **Aceptación:** sin los 4 soportes no se habilita «Crear y activar código»; crear activa el código en las sedes marcadas; el requerimiento sigue en Cotizado y habilita «Generar OC».

### WI-040 — Orden de compra asistida y duplicidad bloqueante
- **Tablero:** OrdenCompra (vigente, actualizado el 2026-12-04). **No usar** OrdenCompraBitacora.
- **Cambios:** pantalla «Orden de compra» (miga «Suministros / Insumos / Orden de compra», «Volver al panel»), card «Orden de compra asistida»: Solicitud, Código (con «Activo en las 4 sedes»), Proveedor («Selección aprobada») y Valor total («IVA incluido»); tabla Código · Producto · Cantidad · Valor unitario · Total; «Parametrización» (Sede de entrega, Modalidad de pago, Horario de recepción de la sede de solo lectura); «Envío al proveedor» («Se enviará al emitir: PDF con firma y horarios de la sede · reintento automático ante fallas»); Cancelar / «Emitir orden de compra». **Duplicidad:** modal con cabecera ámbar `#fff8e1`, título «Ya existe una orden de compra abierta», texto «Hay otra orden abierta para {producto}. No se puede crear una orden duplicada.», tabla OC previa · Proveedor · Fecha · Pedida · Saldo y **un único botón «Ver orden existente»** que lleva a esa OC. No hay «Continuar» ni registro de advertencia omitida en la bitácora.
- **Archivos probables:** `pages/orden-compra/*` (`orden-duplicada-modal`, `envio`), `services/orden-compra.service.ts`, `services/envio-oc.service.ts`, `models/orden-compra.model.ts`, `domain/pdf-oc.ts`.
- **Aceptación:** emitir con otra OC abierta del mismo producto muestra el modal y no permite continuar; «Ver orden existente» navega a esa OC; emitir sin duplicidad deja la OC enviada y el estado Orden de Compra.

### WI-041 — Recepción en bodega y cierre
- **Tablero:** ninguno (la etapa 6 quedó «recepción sin pantalla aún»).
- **Cambios mínimos:** renombrar la opción a «Recepción en bodega» y conservar la pantalla actual (`recepcion-tab`); al registrar la recepción el requerimiento pasa a **Cerrado**; para Bodega, la acción de la fila es «Recibir mercancía». No rediseñar la UI hasta que exista tablero (sección 8).
- **Archivos probables:** `pages/despacho-recepcion/*`, `services/recepcion.service.ts`.
- **Aceptación:** recepción total → Cerrado; el Panel muestra «Ver expediente» para Cerrado.

### WI-042 — Cierre: datos demo, guion, verificación visual y documentación
- **Cambios:** semillas con los casos del Anexo A (para comparar contra los tableros), guion de demo multi-rol actualizado, `README.md` (ya describe 7 estados y 4 firmas), `knowledge/product/rules-and-states.md`, `knowledge/business/business.md`, roadmap (RM-014), decisión D-015 y matriz `test-traceability.md`.
- **Verificación visual:** una captura por tablero contra el prototipo (mismo rol y mismos datos), registrada en `knowledge/delivery/` como se hizo en `verification-results-wi-001.md`.
- **Aceptación:** `ng test` y `ng build` en verde; todas las pantallas de la sección 5 comparadas con su tablero; sin referencias vivas a Requisiciones, Calidad, tipo de compra ni «Producto Creado».

### Candidato — no iniciar sin confirmación: aprobación por valor de la OC
Existe una propuesta (niveles por SMMLV: ≤1 Jefaturas Corporativas de Compras; >1 a 10 Directores Corporativos; >10 a 1000 Gerencias de Unidades Estratégicas; >1000 o no presupuestado, Presidente de la FCV; límites inclusivos; valor sin IVA; dato «Presupuestado» en la OC). **No está diseñada en ningún tablero** y el usuario aún no la confirmó. No implementar.

---

## 6. Datos demo

Los tableros usan estos casos; replícalos en las semillas para poder comparar (`data/seed.mock.ts`):

- **Requerimientos (Id · prioridad · servicio · fecha · estado):** 2 Crítico Cirugía 2026-11-27 09:12 Cotizado · 3 Crítico Cirugía 2026-12-01 08:47 Aprobado · 5 Crítico Cirugía 2026-12-02 09:12 Pendiente · 22 Alto Urgencias 2026-11-27 15:10 Verificado · 8 Alto Laboratorio clínico 2026-11-29 10:30 Verificado · 9 Medio UCI 2026-11-25 08:05 Verificado · 6 Medio Cirugía 2026-12-03 14:05 Devuelto · 1 Bajo Admisiones 2026-11-20 08:47 Cerrado · 4 Bajo Urgencias 2026-11-22 11:20 Orden de Compra · 10 Bajo Laboratorio clínico 2026-11-26 10:45 Atendido sin compra · 11 Alto Hospitalización 2026-12-03 14:40 Pendiente · 12 Medio Urgencias 2026-12-03 08:05 Pendiente. Total mostrado: 47.
- **Asignación (Verificados):** 16 Crítico Cirugía 2026-12-01 11:20 (3 insumos) · 17 Alto Cirugía 2026-11-30 10:45 (1) · 18 Medio Hospitalización 2026-11-30 08:05 · 19 Alto UCI 2026-11-29 16:30. Auxiliares: Ana María Ríos (6 en gestión), Carlos Mendoza (9), Laura Vélez (4).
- **Expediente del requerimiento 3** (Cirugía HIC, Insumo, Crítico, impacto ALTO): ítems «Catéter venoso central 7 Fr» (INS-004412, cant. 3, paciente Marta L. Quintero, consumo constante sí, 20 al mes) y «Sutura Vicryl 3-0» (INS-002108, cant. 12). Existencias del catéter: CSH 0, HIC 0, ICV 2 (total 2); consignación: BioSuministros Colombia Ltda. HIC 3, Insumos Médicos Andinos S.A.S. ICV 1; antecedentes: 2026-08-14 OC 112 Insumos Médicos Andinos 10 × $ 238.000; 2026-05-20 OC 64 BioSuministros 20 × $ 229.500; 2026-02-03 OC 19 MedEquip del Pacífico 10 × $ 241.000. Homólogos de «Catéter venoso central 7 Fr»: Catéter venoso 7 Fr (otra marca) INS-004530 (5 disp.), bilumen INS-004611 (sin existencia), trilumen INS-004655 (12 disp.). Firmas: Especialista 2026-12-01 09:12, Jefe del Servicio 2026-12-01 14:40, Gerencia 2026-12-02 08:05.
- **Cotizaciones (Mis asignadas):** 16 (2 de 4 recibidas, vence 2026-12-06 17:00), 17 (4 de 4), 9 (RFQ sin enviar), 19 (1 de 3, vence 2026-12-03 15:30).
- **Requerimiento 16 en cotización:** BioSuministros Colombia Ltda. ($ 2.356.200, 8 días, Crédito 30 días, 12 meses, 3 de 3, menor valor), Insumos Médicos Andinos S.A.S. ($ 2.570.400, 5 días; supera en $ 214.200 / 9,1 %), MedEquip del Pacífico S.A., Distribuciones Hospitalarias Ltda. (vencida), y por enviar: Medicorp Colombia S.A.S., MediTech Suministros Ltda., Medical Import S.A.
- **OC del 16:** INS-004412 Catéter venoso central 7 Fr × 10 a $ 257.040 = $ 2.570.400; sede HIC; Crédito 30 días; horario Lun–Vie 7:00 a.m. – 4:00 p.m. OC previa 12 · MedEquip del Pacífico S.A. · 2026-11-28 · pedida 20 · saldo 10.
- **Vista de Main:** muestra acciones de varios roles a la vez (Solicitar código, Revisar requerimiento, Gestionar cotización, Asignar auxiliar, Corregir y reenviar) porque el tablero ilustra todas; «Requieren mi acción 6» cuenta las filas con acción distinta de «Ver expediente». En el prototipo, cada rol ve solo las suyas (3.3).
- **Nuevo requerimiento:** búsqueda «Cat*7» → Catéter venoso central 7 Fr (INS-004412), Catéter Foley 2 vías 7 Fr (INS-001873), Catéter periférico 18G x 7 cm (INS-003320). Atenciones del modal (Cliente · Tipo de atención · Fecha de ingreso · Médico · Estado): Paciente 100166 · Hospitalización por urgencias · 14/03/2026 6:11 p.m. · NARANJO GOMEZ AMANDA LILIANA; Paciente 101707 · Hospitalización por urgencias · 26/02/2026 9:01 p.m. · FREIRE CARLIER IVAN DARIO; Paciente 102947 · Hospitalización por urgencias · 17/03/2026 10:12 a.m. · RINCON JUAN CAMILO; Paciente 103662 · Observación de urgencias · 19/03/2026 10:44 a.m. · MUÑOZ DIAZ INGHAR JANETH (todas «Activado» y «Habilitado»; total 50).
- **Modal «Agregar proveedores»** (búsqueda «med», Categoría «Dispositivos médicos», Ciudad «Todas»): Medicorp Colombia S.A.S. 901.223.884-1 Bogotá, última cotización 2026-10-18 · MediTech Suministros Ltda. 800.557.102-9 Medellín 2026-09-30 · Medical Import S.A. 830.114.690-3 Bogotá 2026-11-05 · Medisur Distribuciones S.A.S. 900.781.245-6 Cali (sin cotización previa, «—») · MedEquip del Pacífico S.A. 900.412.337-5 Cali (Ya agregado) · Insumos Médicos Andinos S.A.S. 901.045.918-2 Bogotá (Ya agregado). Con tres marcados: «3 proveedores seleccionados».
- **Cotizaciones, columna Fecha / Asignada y Vencimiento:** 16 · 2026-12-02 09:12 · 2026-12-06 17:00; 17 · 2026-12-02 14:30 · 2026-12-05 12:00; 9 · 2026-11-26 08:05 · —; 19 · 2026-11-25 11:45 · 2026-12-03 15:30.
- **Solicitudes de código:** 21 Cánula nasal de alto flujo pediátrica (Insumo médico, BioSuministros Colombia Ltda., Ana María Ríos, 2026-12-03, 3 de 4, falta UDI) · 20 Stent coronario liberador de fármaco (MedEquip del Pacífico S.A., Carlos Mendoza, 2026-12-02, 4 de 4) · 18 Monitor de signos vitales (Bien devolutivo, Insumos Médicos Andinos S.A.S., Laura Vélez, 2026-12-01, 4 de 4).

---

## 7. Cómo leer cada tablero

Todos los tableros se implementan según su contenido. Cuando una parte conserva texto o fondo previos al refinamiento, la columna «Se toma» indica qué leer.

| Tablero | Contenido que se toma | Parte que no se toma (anterior al refinamiento) |
|---|---|---|
| Main (Solicitudes), Aprobar, Firma, Asignación | Íntegro: menú, pestañas, filtros, grilla, barra de selección, modales | — |
| NuevaSolicitud («Nuevo requerimiento») | Íntegro: formulario en la pestaña Requerimiento, con Cancelar / Guardar | — |
| NuevaSolicitudModal | El modal «Listado de atenciones» (Cliente · Tipo de atención · Fecha de ingreso · Médico · Estado · «Total registros encontrados: 50») | La pantalla de fondo: es el formulario como pantalla aparte (miga con «Nuevo requerimiento», «Volver al panel», «Enviar solicitud»); vale el formulario de NuevaSolicitud |
| Detalle, DetalleExistencias, DetalleHomologo | El panel lateral completo: cabecera, línea de 5 etapas con su guía, «Detalles Solicitud», insumos con Existencia / Producto homólogo / ¿Cubre la necesidad?, «Validación de Planeación», Firmas (3 niveles), Bitácora; el modal de existencias y antecedentes; el desplegable de homólogos | La grilla y el menú de fondo (columnas Tipo de producto/Insumo, Actor pendiente, Días, Siguiente paso; menú «Procesos/Compras/Inventarios»; actores «Prof. Junior» y «Analista Junior de Calidad»): valen los de Main y Menu |
| Cotizacion, CotizacionLista, CotizacionProveedores | Íntegro. CotizacionProveedores = espacio del requerimiento + modal «Agregar proveedores» (con tres proveedores «Por enviar») | — |
| Codigo | Íntegro (card sobre la grilla, patrón de Datos dinámicos) | — |
| OrdenCompra | Íntegro: duplicidad **bloqueante** con un solo botón «Ver orden existente» | — |
| Estados | Íntegro (9 estados, etapa, quién actúa, pantalla) | — |
| Menu | La estructura «Propuesta» (sección Insumos) y el mapeo de pantallas | En «Qué pasa con Requisiciones»: «Solicitudes», «Nueva solicitud», pestañas «Mis solicitudes»/«Todas» y atajo Ctrl+S; se leen como Requerimientos, pestaña «Requerimiento», pestaña «Consultar» y filtro «Requieren mi acción» |
| Flujo, Validación | Los 22 pasos, carriles, pantallas y puntos de control 1–4; la tabla de veredictos por pantalla; la bandeja por rol; las decisiones confirmadas (Calidad no firma, revisión técnica por correo, sobrecosto solo con justificación, tipos de producto) | La duplicidad de OC con «Continuar» y bitácora (paso 19, punto de control 5, fila «Orden de compra»): vale OrdenCompra (bloquea). «Nueva solicitud» y «pestaña Todas» se leen como en Menu |
| OrdenCompraBitacora | Nada: es el camino de la advertencia omitida, que ya no existe. No se copió al repo | Todo |


---

## 8. Vacíos de diseño, supuestos y decisiones por confirmar

No inventes estas piezas: conserva el comportamiento actual o pregunta al usuario.

1. **Modal de rechazo** (individual y en lote) con observación obligatoria: no hay tablero. Propuesta pendiente de confirmar: reutilizar la estructura del modal «Firmar aprobación», con campo de observación.
2. **Firma por contraseña:** el modal muestra «Firmante» y «Contraseña»; se asume simulada en el prototipo (cualquier valor no vacío). Confirmar.
3. **Mensaje de la barra masiva** para Especialista y Jefe: solo existe el de Gerencia («se aprobarán como Gerencia (aprobación final)»). Propuesta: «se aprobarán como {rol}» y «(aprobación final)» solo en Gerencia.
4. **Caso mixto de Planeación** (algunos insumos cubiertos, otros no): no definido. Tampoco el campo de justificación cuando Planeación decide cotizar existiendo homólogo o existencia.
5. **Registro de ofertas** (valor, entrega, pago, garantía, soportes) y cómo un proveedor pasa a «confirmado»: no hay tablero. Provisional: conservar la lógica de `ofertas-tab`, y mostrar en el comparativo los proveedores que respondieron con oferta registrada.
6. **«Vencida» en el Panel:** criterio no definido (solo se sabe que se marca con la fecha en rojo). En Cotizaciones sí existe «Fecha / Vencimiento» de la RFQ.
7. **Cancelación por el Servicio:** sin tablero; conservar la marca actual sin exponer UI nueva.
8. **Recepción en bodega e Informes:** sin rediseño; solo cambia el nombre y la ubicación en el menú.
9. **Solicitudes de código:** el estado de la solicitud (pendiente / devuelta / creada) y la semántica de «Devolver al auxiliar» no están diseñados. «Tipo de producto» bloqueado es un supuesto. La nota «No editable: heredado de la solicitud» es la única excepción a la regla de no usar textos de ayuda (copiada del sistema real).
10. **Atajos de teclado (WI-013):** Ctrl+D («Solicitudes pendientes») y Ctrl+S («Crear solicitud») deben reapuntar a Requerimientos con «Requieren mi acción» y a la pestaña «Requerimiento». Supuesto, confirmar.
11. **«Mis Solicitudes»** ya no tiene pantalla propia: se asume que «Consultar» muestra a cada rol lo que su visibilidad permite (el Servicio solo su ubicación). Confirmar.
12. **Aprobación por valor de la OC (SMMLV):** ver «Candidato» en la sección 5. No implementar.
13. **Retiro del Profesional Junior de Compras (ACT-10):** es una inferencia (ningún tablero vigente lo usa; los fondos antiguos de Detalle sí lo muestran). El retiro de Calidad (ACT-14) sí es decisión explícita. Confirmar el primero.
14. **«Corregir y reenviar» de un requerimiento Devuelto:** se asume que vuelve a Pendiente y reinicia la cadena desde el nivel 1 (Especialista). No está definido en los tableros.
15. **Texto guía de la etapa en el expediente:** el tablero solo trae el de En Revisión («Para pasar a Gestión de Compra: homólogo y existencias verificados; decisión de cotizar documentada y requerimiento asignado con responsable y fecha.»). Para las demás etapas conserva `guia-etapa.ts` ajustado a la nomenclatura nueva y confirma los textos con el usuario.
16. **Panel «Atención» del formulario:** el tablero muestra el resultado (cliente, tipo, Atención Nº, ingreso, médico, diagnóstico) pero no los estados vacío ni «sin resultados». Conserva el comportamiento actual de `domain/cirugia.ts`.

---

## 9. Verificación y criterios globales

- `ng test` (Vitest) y `ng build` en verde en cada WI; specs nuevas o ajustadas por regla (transiciones, selección múltiple, firma, validación por insumo, duplicidad de OC bloqueante).
- Cada pantalla se compara con su tablero en el navegador, con el mismo rol y los datos del punto 6. Diferencias de texto, orden de columnas, colores o acciones se tratan como defectos.
- Sin textos de ayuda nuevos; validaciones en rojo; nomenclatura «Requerimiento(s)» en menú, títulos, migas y resultados («Solicitudes de código» se conserva).
- Sin referencias vivas a: Requisiciones como módulo, Analista Junior de Calidad, Profesional Junior de Compras, tipo de compra, «Producto Creado», «Continuar» en la duplicidad de OC.
- Commits según la sección 1 (scope solo `wi-0NN`/`review-0NN`).

---

## Anexo A — Especificación por tablero (resumen para trabajar sin abrir el lienzo)

**Main (Requerimientos › Consultar).** Menú lateral: Suministros › Insumos (Requerimientos activo, Cotizaciones, Solicitudes de código, Orden de compra, Recepción en bodega), Informes, Configuración, Ayuda. Título «Requerimientos», miga «Suministros / Insumos / Requerimientos», botón «Actualizar». Pestañas Requerimiento | Consultar. Filtros: Buscar (ID o insumo), Estado, Tipo de producto, Servicio, Período (Últimos 30 días), Limpiar filtros, Buscar, y el botón «Requieren mi acción 6». Resultados: «Requerimientos — 47 resultado(s)», «0 de 47 seleccionadas», fila «Seleccionar todos», columnas Seleccionar · Id / Req. ↕ · Prioridad ↑ · Servicio ↕ · Fecha / Solicitud ↕ · Estado ↕ · Acción. Pie «Mostrando 1–10 de 47», paginación, «10 por página».

**Aprobar / Firma.** Igual que Main con «Requieren mi acción 3»; barra «2 de 3 seleccionadas · se aprobarán como Gerencia (aprobación final)» con «Rechazar seleccionadas» y «Aprobar seleccionadas»; estado Pendiente, acción «Aprobar». Modal «Firmar aprobación»: mini-tabla (Id / Req., Prioridad, Servicio, Fecha / Solicitud), Firmante `usuario2039 · Gerencia`, Contraseña, Cancelar / «Firmar y aprobar».

**Asignación.** «Requieren mi acción 4»; barra «2 de 4 seleccionadas · se asignarán al auxiliar de compras que elijas» y «Asignar auxiliar»; estado Verificado, acción «Asignar auxiliar». Modal «Asignar requerimientos»: tabla (Id / Req., Prioridad, Servicio, Fecha / Solicitud, Estado, Insumos), Auxiliar de Compras (lista con «N en gestión»), Fecha de asignación, «2 requerimientos», Cancelar / Asignar.

**NuevaSolicitud (pestaña Requerimiento).** Ver WI-034. Ejemplo: Servicio Cirugía (HIC), Prioridad Crítico, Tipo Insumo, Solicitud por Nuevo; Solicitante Julio Florez, Jefe del Servicio Dr. Carlos Mejía, «Falta información por ingresar»; insumos 1 «Jeringa desechable 10 ml» (No codificado, cant. 5, Caja x 50, cant. mensual 20) y 2 «Sutura Vicryl 3-0» (No codificado, paciente Marta L. Quintero, cant. 12, Unidad); Justificación «Requerido para cirugía» (22/500); Atención: Marta L. Quintero, CC 1.113.•••.•••, Cirugía programada, Atención Nº 1048223, ingreso 03/12/2026 8:15 a.m., SILVA SIEGER FEDERICO ARTURO, K80.2 · Colelitiasis (cálculo de la vesícula biliar con otra colecistitis). Modal «Listado de atenciones»: ejemplos «Paciente 100166 / Pruebas 100166 · Hospitalización por urgencias · 14/03/2026 6:11 p.m. · NARANJO GOMEZ AMANDA LILIANA · Activado/Habilitado»; «Total registros encontrados: 50».

**Detalle (panel lateral).** Breadcrumb «Requerimientos / Solicitud»; «Solicitud Nro. 3» + chip «Aprobado» + «1 día y 8 horas en esta etapa»; «Ver PDF», «Cerrar»; línea Solicitado · En Revisión · Gestión de Compra · OC Enviada · Recibido; guía «Para pasar a Gestión de Compra: homólogo y existencias verificados; decisión de cotizar documentada y requerimiento asignado con responsable y fecha.»; «Detalles Solicitud»; «Insumos solicitados» (# · Nombre del producto requerido · Marca y especificaciones · Nombre del paciente · Cantidad · Presentación · Forma de facturación · Consumo constante (Sí/No, Cant. mensual) · Existencia · Producto homólogo · ¿Cubre la necesidad? Sí/No); «Validación de Planeación — 1 de 2 insumos validados · Sí cubre 0 · No cubre 1 · Sin validar 1» + «Confirmar validación»; «Firmas»; «Bitácora» (2026-12-02 08:05 Gerencia firmó el nivel 3 — pasa a Aprobado; 2026-12-01 14:40 Jefe del Servicio firmó el nivel 2; 09:12 Especialista firmó el nivel 1; 08:55 se modificó la cantidad del ítem 1 (de 2 a 3 unidades); 08:47 se creó la solicitud).

**Cotización (lista y espacio).** Ver WI-038. Estado de proveedor: «Respondió», «Sin respuesta · vence en 2 días» + «Enviar recordatorio», «Vencida sin respuesta» + «Enviar recordatorio», «Por enviar» + «Quitar».

**Codigo.** Ver WI-039.

**OrdenCompra.** Ver WI-040.

**Estados.** Ver 3.1. **Flujo** (6 carriles, 22 pasos; puntos de control 1–5) y **Validación** (13 pantallas del prototipo y su destino) son contexto; respeta la sección 7.

---

## Anexo B — Mapa de brechas: pantalla actual del repo → destino

| Hoy | Destino |
|---|---|
| `pages/consulta-solicitudes` + `pages/mis-solicitudes` + `shared/bandeja` | Requerimientos › Consultar (WI-032/033) |
| `pages/aprobaciones` + `shared/aprobaciones` | Aprobación en lote dentro de Requerimientos + modal de firma (WI-035) |
| `pages/crear-solicitud` | Pestaña «Requerimiento» (WI-034) |
| `pages/revision-solicitudes` | Se retira; pasa al expediente (WI-036) |
| `shared/expediente/*` | Panel lateral rediseñado (WI-036) |
| `pages/tipo-compra` | Se elimina (WI-030) |
| (no existe) | Asignación del Jefe de Compras (WI-037) |
| `pages/cotizaciones/(rfq\|ofertas\|comparativo)` | Lista + espacio por requerimiento (WI-038) |
| `pages/actualiza-productos` | Solicitudes de código (WI-039) |
| `pages/orden-compra` | Orden de compra asistida + duplicidad bloqueante (WI-040) |
| `pages/despacho-recepcion` | Recepción en bodega (WI-041) |
| `modules/req-mod/*` | Se retira del menú; sus informes pasan a Suministros › Informes (WI-031) |
| `pages/informes-requisiciones/*` | Sin cambios de UI; nueva ubicación en el menú |

---

## Anexo C — Flujo de 22 pasos del tablero Flujo: pantalla y WI de cada paso

Fuente: tableros Flujo y Validación (contenido), ajustado donde otro tablero más específico manda (sección 7).

| Paso | Carril · quién | Qué ocurre | Pantalla del tablero | WI |
|---|---|---|---|---|
| 1 | Servicio solicitante | Registra la necesidad | Pestaña «Requerimiento» (Nuevo requerimiento) | 034 |
| 2 · 3 · 4 | Especialista · Jefe del Servicio · Gerencia | Aprueban en orden; Gerencia en lote | Requerimientos › Aprobar (masivo) + modal «Firmar aprobación» | 035 |
| 5 | Planeación | Recibe el requerimiento aprobado | Requerimientos › Requieren mi acción | 033 |
| 6 | Planeación | Verifica homólogo, existencias (CSH / HIC / ICV) y antecedentes | Expediente › grilla por insumo + modales | 036 |
| 7 | Planeación | ¿Homólogo o existencia cubre? Sí → Atendido sin compra; No → Verificado | Expediente › decisión (Confirmar validación) | 036 |
| 8 | Jefe de Compras | Recibe el requerimiento con su ID único | Requerimientos › Requieren mi acción | 033 · 037 |
| 9 | Jefe de Compras | Asigna a un Auxiliar de Compras (responsable y fecha) | Requerimientos › Asignar auxiliar + modal «Asignar requerimientos» | 037 |
| 10 · 11 | Auxiliar de Compras | Envía la RFQ; seguimiento de respuestas, plazos y recordatorios | Cotizaciones › espacio del requerimiento › Seguimiento (+ «Agregar proveedores») | 038 |
| 12 | Auxiliar de Compras | Cuadro comparativo de proveedores confirmados | Cotizaciones › Comparativo | 038 |
| 13 | Auxiliar de Compras | Selecciona proveedor; justificación si no es el menor valor | Cotizaciones › Selección → Adjudicar (estado Cotizado) | 038 |
| 14 | Automático | ¿El producto ya tuvo compra? (código activo) | Sin pantalla; define si «Solicitar código» o «Generar OC» | 030 · 039 |
| 15 | Auxiliar de Compras | Solicita el código con ficha técnica, INVIMA, UDI y aval técnico | Requerimientos › Solicitar código | 039 |
| 16 | Tablas Básicas | Crea y activa el código en las 4 sedes | Solicitudes de código › Revisar solicitud de código | 039 |
| 17 | Automático | Asocia producto y proveedor (mismo registro) | Sin pantalla | 039 |
| 18 | Auxiliar de Compras | Genera la OC asistida con el ID único | Orden de compra | 040 |
| 19 | Auxiliar de Compras | ¿Hay otra OC abierta del mismo producto? | Modal «Ya existe una orden de compra abierta» (**bloquea**, «Ver orden existente») | 040 |
| 20 | Auxiliar de Compras | Define sede de entrega y modalidad de pago | Orden de compra › Parametrización | 040 |
| 21 | Automático | Envío en PDF, con reintento | Orden de compra › Envío al proveedor | 040 |
| 22 | Bodega | Recibe y cierra el ciclo | Recepción en bodega (sin tablero) | 041 |

**Puntos de control del tablero Flujo y su criterio de aceptación**

| Punto | Regla | Dónde se prueba |
|---|---|---|
| 1 | Solo avanza a Planeación con las tres aprobaciones digitales (usuario, fecha y hora) | WI-030 · WI-035 |
| 2 | No se habilita la compra si hay homólogo o existencia, salvo justificación registrada por Planeación (el campo de justificación no tiene tablero: sección 8, punto 4) | WI-036 |
| 3 | No se adjudica sin cuadro comparativo completo ni, si no es la oferta de menor valor, sin justificación | WI-038 |
| 4 | No se crea ni activa un código sin proveedor adjudicado y soportes completos | WI-039 |
| 5 | La OC duplicada **bloquea** (tablero OrdenCompra; el texto del tablero Flujo con «Continuar» es anterior); el ciclo cierra solo con la recepción registrada | WI-040 · WI-041 |

Salidas laterales del tablero: Devuelto (rechazo del Especialista o del Jefe, con observación obligatoria), Rechazado (rechazo de Gerencia, se cierra con el motivo) y Atendido sin compra (paso 7, fin del flujo).

