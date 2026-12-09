| (sin tablero) |undefined| Bodega/Almacén | requerimiento 4 | No revisada (sin tablero) || Menu |undefined| Cualquiera | — | Sección Insumos coincide. Defecto D-01 || OrdenCompra |undefined| Ana María Ríos | 16 contra OC 12 | **No verificable con los datos demo**: ningún requerimiento está listo para OC (D-18). La pantalla abre con «No hay requerimientos pendientes de orden de compra.» || Codigo |undefined| Tablas Básicas | 21, 20, 18 | **Coincide**: card sobre la grilla, campos bloqueados con candado, soportes, multisede, mensaje rojo y botones || Cotizacion / CotizacionProveedores |undefined| Ana María Ríos | requerimiento 16 | Seguimiento coincide (salvo H-04). Defectos D-16, D-17. Modal «Agregar proveedores» no revisado || CotizacionLista |undefined| Ana María Ríos | 16, 17, 9, 19 | Coincide en filtros, «Mis asignadas 4», columnas y estados de RFQ. Defectos D-14, D-15 || Detalle / DetalleExistencias / DetalleHomologo |undefined| Coord. Planeación | requerimiento 3 | **No coincide.** Defecto D-13 (el expediente conserva la estructura anterior). Modales de existencias y homólogos no revisados || NuevaSolicitud / NuevaSolicitudModal |undefined| Servicio solicitante | formulario vacío | **No coincide.** Defectos D-09, D-10, D-11, D-12. Modal «Listado de atenciones» no revisado || Asignación |undefined| Jefe de Compras | 8, 18, 22; auxiliares 6/9/4 | Barra y modal coinciden en texto (salvo H-01). Defectos D-05, D-07, D-08 || Aprobar / Firma |undefined| Gerencia | 5, 11, 12 | «Requieren mi acción 3», barra y modal coinciden en texto. Defectos D-05, D-06 || Main (Solicitudes) |undefined| Varios (Servicio solicitante, Gerencia, Jefe de Compras) | 12 casos de Main | Coincide en título, miga, pestañas, filtros, columnas, chips y acciones por rol. Defectos D-01, D-02, D-03, D-04 |---
type: verification-results
work_item: WI-042
status: done
created_at: 2026-12-07
---

# Resultados de verificación — WI-042

> **Verificación visual realizada el 2026-12-09** en Chrome (Claude in Chrome) sobre `ng serve` (puerto 4300), con los datos demo sembrados y cambiando de rol desde el selector de la demo. Cada pantalla se comparó contra la copia local del tablero (`knowledge/delivery/ui-rediseno-suministros/*.dc.html`): textos, columnas, orden, acciones y datos, más una captura para el aspecto. Los defectos encontrados están en la sección 4. La ventana tenía 1280 × 503 px de área visible, menor que la de los tableros.

## 1. Puerta automática

| Comprobación | Resultado |
|---|---|
| `ng test` | 56 archivos, **442 tests pasan** |
| `ng build` | Correcto. Advertencias ya conocidas: presupuesto inicial y CSS (`division-politica`, `crear-solicitud`, `app-shell`) y `DecimalPipe` sin usar en `ExpedienteDrawerComponent` |
| Carga en navegador (`ng serve`, Chrome) | La app abre; `localStorage` tiene `sum.demo.casos.v1 = true` y 29 requerimientos con los estados de la sección 6 |

## 2. Pantallas contra tableros

| Tablero | Pantalla del prototipo | Rol | Datos | Resultado |
|---|---|---|---|---|
| Main (Solicitudes) | Requerimientos › Consultar | Varios (Servicio solicitante, Gerencia, Jefe de Compras) | 12 casos de Main | Coincide en título, miga, pestañas, filtros, columnas, chips y acciones por rol. Defectos D-01, D-02, D-03, D-04 |
| Aprobar / Firma | Consultar + barra masiva + modal «Firmar aprobación» | Gerencia | 5, 11, 12 | «Requieren mi acción 3», barra y modal coinciden en texto. Defectos D-05, D-06 |
| Asignación | Consultar + modal «Asignar requerimientos» | Jefe de Compras | 8, 18, 22; auxiliares 6/9/4 | Barra y modal coinciden en texto (salvo H-01). Defectos D-05, D-07, D-08 |
| NuevaSolicitud / NuevaSolicitudModal | Pestaña Requerimiento + «Listado de atenciones» | Servicio solicitante | formulario vacío | **No coincide.** Defectos D-09, D-10, D-11, D-12. Modal «Listado de atenciones» no revisado |
| Detalle / DetalleExistencias / DetalleHomologo | Expediente del 3 | Coord. Planeación | requerimiento 3 | **No coincide.** Defecto D-13 (el expediente conserva la estructura anterior). Modales de existencias y homólogos no revisados |
| CotizacionLista | Cotizaciones | Ana María Ríos | 16, 17, 9, 19 | Coincide en filtros, «Mis asignadas 4», columnas y estados de RFQ. Defectos D-14, D-15 |
| Cotizacion / CotizacionProveedores | Espacio del 16 + «Agregar proveedores» | Ana María Ríos | requerimiento 16 | Seguimiento coincide (salvo H-04). Defectos D-16, D-17. Modal «Agregar proveedores» no revisado |
| Codigo | Solicitudes de código | Tablas Básicas | 21, 20, 18 | **Coincide**: card sobre la grilla, campos bloqueados con candado, soportes, multisede, mensaje rojo y botones |
| OrdenCompra | Orden de compra (duplicidad) | Ana María Ríos | 16 contra OC 12 | **No verificable con los datos demo** (D-18): la pantalla abre con «No hay requerimientos pendientes de orden de compra.» |
| Menu | Menú Suministros › Insumos | Cualquiera | — | Sección Insumos coincide. Defecto D-01 |
| (sin tablero) | Recepción en bodega | Bodega/Almacén | requerimiento 4 | No revisada (sin tablero) |

## 3. Diferencias conocidas por datos (a confirmar en la verificación)

| Id | Diferencia | Causa |
|---|---|---|
| H-01 | Asignación: «Requieren mi acción 3» (8, 18, 22) en vez de 4 (16–19) | Los tableros Asignación y Cotizaciones muestran instantes distintos: 16, 17 y 19 se sembraron asignados y en cotización |
| H-02 | Requerimiento 16 con 1 insumo (catéter × 10), el tablero Asignación dice 3 | La cotización solo admite un insumo (WI-024 absorbido) y la OC del 16 es de un solo insumo |
| H-03 | Total de Main 29 resultados, el tablero dice 47 | El 47 es ilustrativo |
| H-04 | Espacio del 16: MedEquip y Distribuciones Hospitalarias tienen el mismo estado (un solo vencimiento por RFQ); los tres «Por enviar» no se siembran (viven en memoria) | Modelo de WI-038 |
| H-05 | «Última cotización» del modal de proveedores muestra «—» para Medicorp, MediTech y Medical Import | No hay cotizaciones previas sembradas de esos proveedores |
| H-06 | Modal de existencias: consignación por bodega (`CSH-CONS`, `ICV-CONS`) sin nombre del proveedor; antecedentes sin cantidad | El modelo de stock y antecedentes no tiene esos campos |
| H-07 | La búsqueda `Cat*7` devuelve 6 productos (también los homólogos del catéter); el tablero muestra 3 | Los homólogos del tablero DetalleHomologo también contienen «Cat…7» |
| H-08 | Servicio «UCI» se muestra como «UCI Adultos» | Ubicación existente del catálogo |
| H-09 | 16, 17 y 19 (etapa EN_COTIZACION) se mostraban con estado «Cotizado»; el plan 3.1 reserva Cotizado para el proveedor adjudicado | Corregido: EN_COTIZACION y EN_COMPARATIVO se muestran Verificado; Cotizado empieza en la adjudicación |

## 4. Defectos encontrados en la verificación visual (2026-12-09)

| Id | Pantalla | Diferencia con el tablero | Gravedad |
|---|---|---|---|
| D-01 | Menú lateral | Además de Insumos, Informes, Configuración y Ayuda aparecen «Procesos», «Archivo» y «Edición» | Media |
| D-02 | Requerimientos › Consultar | El encabezado Prioridad muestra ↕; el tablero marca el orden activo por defecto con ↑ | Baja |
| D-03 | Requerimientos › Consultar | El filtro Estado incluye «Cancelada» (10 opciones); el tablero define 9 estados | Baja |
| D-04 | Requerimientos › Consultar | Los requerimientos inventados 23–35 (Alto, Urgencias) se intercalan en la primera página y desplazan los casos del tablero | Baja (datos) |
| D-05 | Aprobar / Asignación | La barra de selección está dentro de la card, debajo de «Seleccionar todos», y el botón primario cae en otra línea; en el tablero la barra va sobre la card de resultados con los botones juntos a la derecha | Media |
| D-06 | Modal «Firmar aprobación» | Firmante «gerencia · Gerencia»; el tablero muestra el usuario de sesión («usuario2039 · Gerencia») | Baja |
| D-07 | Modal «Asignar requerimientos» | La lista incluye un auxiliar genérico «Auxiliar de Compras · 0 en gestión» además de los tres del tablero | Media |
| D-08 | Modal «Asignar requerimientos» | El contenido va pegado al borde izquierdo del modal (sin margen interior) y la fecha se muestra en formato del navegador (09/12/2026) en vez de 2026-12-09 | Media |
| D-09 | Pestaña Requerimiento | Prioridad lista los valores legados (Antes de 6 Horas, Crítico 1 hora, Un Día…) en vez de Crítico, Alto, Medio, Bajo | Alta |
| D-10 | Pestaña Requerimiento | Falta la card «Insumos solicitados» con «Agregar insumo» y la búsqueda tipo like; la grilla aparece sin título | Alta |
| D-11 | Pestaña Requerimiento | Panel Solicitante: el Jefe del Servicio sale igual al solicitante («Julio Florez») y no aparece «Falta información por ingresar» | Media |
| D-12 | Pestaña Requerimiento | Textos distintos: «Solicitud por:» (con dos puntos), «Nombre del Paciente», «Producto para Consumo constante», «SI», «Cant mensual»; el tablero dice «Solicitud por», «Nombre del paciente», «Producto para consumo constante», «SÍ», «Cant. mensual» | Baja |
| D-13 | Expediente (panel lateral) | Conserva la estructura anterior: carriles Requerimiento/Cotización/Códigos/Orden de compra/Recepción, «Etapa» y «Actor pendiente», pestañas Línea de tiempo/Documentos. Faltan «Ver PDF», la línea de 5 etapas con su guía, «Detalles Solicitud», las columnas completas de insumos (código, marca, paciente, presentación, facturación, consumo), el dropdown de homólogos con valor, las Firmas por nivel («Nivel 1 · Especialista…») y la Bitácora en lenguaje natural (muestra eventos técnicos «aprobar — especialista», «BORRADOR → PENDIENTE_APROBACION») | Alta |
| D-14 | Cotizaciones (lista) | Falta el botón «Actualizar» | Baja |
| D-15 | Cotizaciones (lista) | La fecha de vencimiento ya pasada del 19 (2026-12-03 15:30) no se marca en rojo | Media |
| D-16 | Espacio del requerimiento | Hay un selector «Requerimiento en cotización» y la sección «Ofertas recibidas» con formulario de registro, que el tablero no tiene (registro de ofertas: vacío de diseño 5 del plan) | Media |
| D-17 | Espacio del requerimiento | El cuadro comparativo no se muestra hasta «Cerrar ofertas» y en su lugar aparece el texto «El cuadro comparativo se habilita al cerrar la recepción de ofertas.» | Media |
| D-18 | Orden de compra | Los datos demo no dejan ningún requerimiento listo para OC (el 16 está en cotización y el 2 sin código), así que el caso del tablero y el modal de duplicidad no se pueden mostrar sin recorrer el flujo | Media (datos) |
| D-19 | Buscador del encabezado | «Requerimientos» devuelve dos resultados con el mismo nombre (la pantalla y el informe renombrado) | Baja |

## 5. Segunda verificación tras WI-043 (2026-12-09)

Recorrido en Chrome sobre `ng serve` con los datos demo v2, con capturas.

| Pantalla | Resultado |
|---|---|
| Menú lateral | Coincide: Insumos, Informes, Configuración, Ayuda (D-01 resuelto) |
| Aprobar (Gerencia) | Barra sobre la card con los botones juntos a la derecha (D-05 resuelto) |
| Asignación (Jefe de Compras) | Modal con margen, fecha 2026-12-09 y solo Usuario Aux. Compras 1/2/3 (D-07, D-08 resueltos). Se encontró y corrigió que el modal quedaba bajo el menú lateral (N-01) |
| Expediente del 3 (Planeación) | Coincide con Detalle: cabecera, 5 etapas con guía, Detalles Solicitud, insumos, validación editable; modal de existencias con consignación por proveedor (D-13 resuelto) |
| Pestaña Requerimiento | Prioridad Crítico/Alto/Medio/Bajo, card «Insumos solicitados», búsqueda `Cat*7`, Jefe del Servicio y «Falta información por ingresar» (D-09..D-12 resueltos). Corregido el espacio en «Solicitante Julio Florez» (N-02) |
| Cotizaciones | «Actualizar» presente, vencidas en rojo (D-14, D-15 resueltos). Corregido el botón «Actualizar» partido en dos líneas (N-03) |
| Espacio del 16 | Sin selector ni «Ofertas recibidas»; comparativo visible; «Registrar oferta» por proveedor (D-16, D-17 resueltos) |
| Orden de compra | Formulario «Sin solicitud» desde el menú; OC del 15 igual al tablero; modal de duplicidad con solo «Ver orden existente» (D-18 resuelto) |

Diferencias que quedan (menores):

- N-04: en la grilla de insumos del formulario algunos encabezados se parten («Consum o», «Cant. mensua l») por el ancho de las columnas.
- N-05: Cotizaciones abre con Período «Todo el historial»; el tablero muestra «Últimos 30 días». Se conserva para que los casos demo no desaparezcan con el paso de los días.
- N-06: en el comparativo del 16, Soportes muestra «1 de 1»; el tablero dice «3 de 3» (las ofertas sembradas tienen un solo soporte).
- D-19 sigue abierto (dos «Requerimientos» en el buscador).
- Modales «Listado de atenciones», «Agregar proveedores» y homólogos no se capturaron en esta pasada.

## 6. Diferencias menores (WI-044, 2026-12-09)

| Ref. | Resultado |
| --- | --- |
| D-19 | Informes renombrados a «Informe de requerimientos» y «Informe de requerimientos ampliado»; el buscador ya no repite «Requerimientos» |
| N-04 | Los títulos de la grilla de insumos no parten palabras y «Cantidad»/«Presentación» no se enciman |
| N-05 | Cotizaciones abre con «Últimos 30 días» |
| N-06 | Se mantiene «1 de 1» (decisión del usuario: cada oferta tiene un soporte) |
| Listado de atenciones | Coincide con el tablero; se agregaron las atenciones del tablero a la demo |
| Homólogos | La lista se dibuja sobre la tabla, abre hacia el espacio libre y se cierra al desplazar; solo ofrece homólogos registrados |
| Agregar proveedores | Coincide con el tablero; categorías y fechas de última cotización alineadas |
| Separación de cards | Requerimientos y Solicitudes de código vuelven a tener 16 px entre cards (selector `:host`) |
| Selector de rol | Un solo «Usuario Aux. Compras 1»; los auxiliares 2 y 3 solo aparecen en el modal de asignación. «Tablas Básicas» se mantiene (rol del plan) |

Fuera de alcance: la aprobación de OC por SMMLV queda sin efecto (decisión del usuario).
