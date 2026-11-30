# A23 — Mapeo UI ↔ proceso
Todas las pantallas son **NUEVAS** dentro del shell de `sum_proto` (D-001, D-009): una pantalla visible a la vez en el área de trabajo. Dos módulos: `modules/sum-mod` y `modules/req-mod`, con `SUM_MOD_FORMS` y `REQ_MOD_FORMS` agregados a `APP_FORMS`. Como el outlet no pasa inputs, las variantes se registran como **subclases delgadas** (p.ej. `AprobacionesNivel1Component extends AprobacionesBaseComponent { override nivel = 1 }`). Un mismo componente puede registrarse bajo dos ids (sum y req). Se registran bajo el id de menú legado para que aparezcan en el menú, el buscador global y la URL por slug sin tocar `menu-data.ts`.

| Proceso | Pantalla lógica | Id de menú (registro) | Componente a crear (`modules/sum-mod/pages/…`) | Patrón base | Acción | Estados |
|---|---|---|---|---|---|---|
| PROC-001 | UI-L-02 Formulario de requerimiento | mnu_sum_proc_soli_soli | `crear-solicitud/CrearSolicitudComponent` | UI-008 (formulario + servicio) | Crear, editar, enviar, cancelar | BORRADOR |
| PROC-001/Todos | UI-L-01 Bandeja de solicitudes | mnu_sum_proc_soli_cons_soli | `consulta-solicitudes/ConsultaSolicitudesComponent` (clic en REQ-ID → drawer del expediente) | UI-007 | Listar, filtrar | todos |
| Todos | **UI-L-13 Expediente documental** | **panel lateral (drawer) superpuesto** dentro de la pantalla actual, abierto con el botón "Expediente" de cualquier fila/registro o con el campo "Buscar REQ-ID" de las bandejas; al cerrarlo se vuelve a la misma pantalla sin perder filtros | `shared/expediente/ExpedienteDrawerComponent` (`sum-mod`, importado por todas las pantallas de sum y req) | UI-007 (modal) + UI-008 | Ver estado, actor pendiente, timeline, documentos/versiones; cargar PDF si el rol lo permite | todos |
| PROC-002 | UI-L-03 Panel stock y antecedentes | (embebido en UI-L-02 y en detalle) | `shared/stock-panel/StockPanelComponent` | — | Consultar | ENVIADO+ |
| PROC-002 | UI-L-04 Despacho | mnu_sum_proc_inve_tran | `despacho-recepcion/DespachoRecepcionComponent` (pestaña Despacho) | UI-007 | Despachar | EN_DESPACHO |
| PROC-003 | UI-L-05 Aprobaciones nivel 1 (CDA, D-005) | mnu_sum_proc_soli_vsol y mnu_req_proc_vob | `aprobaciones/AprobacionesComponent` (input `nivel=1`) | UI-007 + modal | Aprobar/rechazar/devolver | PENDIENTE_APROBACION |
| PROC-003/005 | UI-L-05 Aprobaciones nivel 2 (Gerencia, D-005) y sobrecosto | mnu_sum_proc_soli_asol y mnu_req_proc_apr | mismo componente (`nivel=2`, pestaña Sobrecosto) | ídem | ídem | PENDIENTE_APROBACION, PENDIENTE_APROB_SOBRECOSTO |
| PROC-004/005 | UI-L-06/07/08/09 RFQ, cotizaciones, validación técnica, comparativo | mnu_sum_proc_comp_coti | `cotizaciones/CotizacionesComponent` con pestañas RFQ · Ofertas · Validación técnica · Comparativo | UI-007 + UI-008 | Enviar RFQ, registrar ofertas, documentos, aval, adjudicar, justificar | APROBADO…ADJUDICADO |
| PROC-006 | UI-L-10 Catalogación | mnu_sum_conf_actp | `actualiza-productos/ActualizaProductosComponent` | UI-008; campos de UI-L05 legado (A03) | Crear código, sedes, proveedor | EN_CATALOGACION |
| PROC-007 | UI-L-11 OC + modal duplicidad | mnu_sum_proc_comp_orde | `orden-compra/OrdenCompraComponent` + `orden-duplicada-modal/…` | UI-008 + modal de UI-007 | Generar, parametrizar, emitir, reenviar, PDF | EN_ORDEN_COMPRA…ERROR_ENVIO |
| PROC-008 | UI-L-12 Recepción | mnu_sum_proc_inve_tran | `DespachoRecepcionComponent` (pestaña Recepción) | ídem | Recibir | OC_ENVIADA, RECEPCION_PARCIAL |

### Módulo Requisiciones (`modules/req-mod`, D-004)
| Id menú | Opción | Componente | Comportamiento |
|---|---|---|---|
| mnu_req_inic_msl | Mis Solicitudes | `mis-solicitudes/MisSolicitudesComponent` | Requerimientos del usuario (como solicitante o firmante) con estado y actor pendiente; abre Expediente |
| mnu_req_proc_csl | Crear Solicitudes | **mismo** `CrearSolicitudComponent` de sum-mod (D-003) | Un solo formulario |
| mnu_req_proc_vob | Visto Bueno | `AprobacionesComponent` nivel 1 | = vsol |
| mnu_req_proc_apr | Aprobación | `AprobacionesComponent` nivel 2 | = asol |
| mnu_req_proc_pap, _vod, _apd, _vibo (y _apde, _vode sin URL en legado) | PreAprobación, V.B Dirección/Gerencia, Aprobación Presidencia, V.B Costos y Presupuesto | `AprobacionesComponent` nivel adicional | Si el nivel está inactivo (por defecto, Q-027) muestra estado vacío "Nivel no activo para insumos médicos" |
| mnu_req_proc_dev | Actualizar Solicitudes Devueltas | `solicitudes-devueltas/SolicitudesDevueltasComponent` | Lista BORRADOR con `devuelto`; abre CrearSolicitud en modo corrección |
| mnu_req_proc_tic | Tipo de Compra | `tipo-compra/TipoCompraComponent` | Requerimientos APROBADO sin tipo; asignar (Q-031) |
| mnu_req_proc_tab | Tabulaciones | `CotizacionesComponent` abierto en pestaña Comparativo | = comparativo |
| mnu_req_info_cop, _cou, _req, _ret | Informes | `informes-requisiciones/InformesRequisicionesComponent` (input tipo) | Consolidado por producto, por ubicación, listado y ampliado; export CSV en cliente |
| mnu_req_inic_act/actu, mnu_req_sali | Contraseña / Salir | — (genérico) | Fuera de alcance |

**Navegación entre pantallas.** La base no permite que una pantalla abra otra. Regla para el prototipo: cada pantalla es autosuficiente (acciones dentro de la propia pantalla, modales y el drawer del expediente) y el usuario cambia de etapa desde el menú. Donde sería útil un salto directo (p.ej. "Ir a Orden de compra" tras catalogar) se muestra un **mensaje guía** con la ruta de menú y el REQ-ID queda preseleccionado en `RequerimientoContextService` (root), que la pantalla destino lee al iniciar. Habilitar saltos reales requiere un servicio de navegación en el shell (Q-032).

**Atajos de teclado:** no se implementan (la base los retiró, D-009).
