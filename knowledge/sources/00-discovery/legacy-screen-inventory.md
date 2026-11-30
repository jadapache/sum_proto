# A03 — Inventario de pantallas legado

| ID | Nombre | Módulo / Sistema | Propósito | Campos y controles | Validaciones / mensajes | Resultado | Evidencia |
|---|---|---|---|---|---|---|---|
| UI-L01 | Bandeja Zimbra "Códigos Dispositivos" | Correo (externo) | Recibir solicitudes de código, cotización, ficha, RSF | Correo + adjuntos PDF | — | Inicio manual del trabajo | 00:00–00:45, 09:15 |
| UI-L02 | Google Sheet "Listado de Nuevos Códigos creados Ventas Internas" | Externo | Registro maestro paralelo de códigos | Código, Referencia, Descripción, Valor, IVA, Proveedor, Comprador, F. recibido, F. creación, Unidad, Clase riesgo, Registro INVIMA; pestañas por familia | Ninguna | Fila nueva | 00:30–03:45 |
| UI-L03 | Consulta de registros INVIMA | Web externa (consultaregistro.invima.gov.co) | Verificar vigencia del registro sanitario | Grupo (Médico quirúrgicos), criterio (registro/nombre/principio/expediente), captcha | Captcha | Expediente, estado, vencimiento | 02:15–02:30 |
| UI-L04 | Login Ventas Internas | Ventas Internas (Java/JSF, www.fcv.org/Enlace) | Autenticación por UEN | Usuario, Contraseña, UEN | "Es necesario seleccionar la UEN" | Sesión | 04:15–04:30 |
| UI-L05 | Creación de Productos (creaproducto.jsp) | Ventas Internas | Crear código en una o varias BDs | Bases de datos (checkbox: Comercializadora UEN, FCV Hospital Internacional, Instituto Cardiovascular, Productos Hospitalarios, Seleccionar todos); *Nombre, *Código, *Tipo producto, Id Fabricante, *Id Clasificación, Id tasa compra/venta (No aplica, IVA 5/7/10/16/19/35%), *Id Grupo, *Nivel de riesgo, *Clasificación RIPS general/descrip., *Valor T. Lista, Cod Legal, *Cod IAC, *Cons Lotes, Activo, POS, Devolutivo; Id Insumo, Genérico, Unidad consumo, Unidad despacho; Alto costo, Registro activo, Se incluye en venta; grid Presentación (Id, Nombre, Factor, H, P); Agregar/Eliminar/Atrás/Guardar | Obligatorios (*). "El código de barras (Codbar) coincide con … otro producto" | Producto en BDs seleccionadas | 04:45–06:30 |
| UI-L06 | Homologación de productos – Buscar/Crear (homologaproductos.jsp) | Ventas Internas | Vincular código entre BD origen y destino | BD origen, código origen, BD destino, código destino, Estado; Atrás/Crear/Buscar/Aceptar/Limpiar | "El producto ya se encuentra homologado en la base de datos destino" | Registro de homologación | 04:00, 06:45–07:15 |
| UI-L07 | Configuración de Precios de Ventas (precioventa.jsp) | Ventas Internas | Precio de venta interna entre UENs | Base despacha, Base solicita (buscador UEN), Producto, Vr unitario, IVA, Tipo (Costo), % utilidad, Bodega; Crear/Buscar/Actualizar | "Los datos se guardaron de forma correcta" | Precio interno | 07:30–08:15 |
| UI-L08 | Consulta existencia actual | SAHI Suministros v1.29.2 (VB6) | Consultar existencias | Bodega / Ubicación / Todas; Tipo producto; Producto; Grupo | — | Existencias | 08:30 |
| UI-L09 | Actualización de productos – Lista de productos | SAHI Suministros | Buscar/editar producto | Grid Id, Código, Nombre, Rotación, Clasificación, TipoProducto; filtro campo + "Que contenga" + valor; Modo Edición | — | Verificación de existencia del código | 08:45–10:14 |

Pantallas **no observadas** (sin evidencia de video): registro de solicitud (comSolicitud), aprobación, cotización, OC, recepción → PENDIENTE (Q-002).

## Módulo web Requisiciones (DOCUMENTADO por el menú del mockup — `core/shell/menu-data.ts` de sum_proto; antes `source_base/menu.json`; no observado en video)
Aplicativo JSF (`/faces/publico/paginas/*.jsp`). Hitos persistidos en `comRequisicion` (EVIDENCE-DB16).

| ID | Opción (id menú) | Página legado | Orden | Hito en BD (INFERIDO) |
|---|---|---|---|---|
| UI-L10 | Mis Solicitudes (mnu_req_inic_msl) | estado.jsp | 01_01 | EstSolicitud |
| UI-L11 | Crear Solicitudes (mnu_req_proc_csl) | solicitud.jsp | 02_01 | FecRegistro (comSolicitud) |
| UI-L12 | PreAprobación (mnu_req_proc_pap) | prerevision.jsp | 02_02 | FecPreRevision |
| UI-L13 | Visto Bueno (mnu_req_proc_vob) | revision.jsp | 02_03 | FecVoBoJefe |
| UI-L14 | V.B Dirección/Gerencia (mnu_req_proc_vod) | revisiondirejecutivo.jsp | 02_04 | FecVoBoDir |
| UI-L15 | Aprobación (mnu_req_proc_apr) | aprobacion.jsp | 02_05 | FecAprDir / IndAprobado |
| UI-L16 | Aprobación Presidencia (mnu_req_proc_apd) | aprobaciondirejecutivo.jsp | 02_06 | FecAprComer (?) |
| UI-L17 | Actualizar Solicitudes Devueltas (mnu_req_proc_dev) | actualizarsolicitud.jsp | 02_07 | indDevuelto, IdMotivoDevolucion |
| UI-L18 | Tipo de Compra (mnu_req_proc_tic) | tipocompra.jsp | 02_08 | FecTipoCompra |
| UI-L19 | Tabulaciones (mnu_req_proc_tab) | solicitudesTab.jsp | 02_09 | FecTabulacion (+ FecAdjCoti) |
| UI-L20 | Visto Bueno Costos y Presupuesto (mnu_req_proc_vibo) | revisionpresupuesto.jsp | 02_10 | FecVistoBuenoPresupuesto |
| UI-L21 | Informes: Consolidado por Producto / por Ubicación / Requisiciones / Ampliado (mnu_req_info_*) | informe_*.jsp | 03_xx | — |
| — | Actualizar contraseña, Salir | — | — | Fuera de alcance (autenticación) |
