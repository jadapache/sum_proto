# A07 — Inventario de objetos MSSQL (dbo, SAHISwOne)

| ID | Tipo | Esquema | Objeto | Relación con proceso | Evidencia | Confianza |
|---|---|---|---|---|---|---|
| OBJ-01 | Tabla | dbo | comSolicitud | Cabecera del requerimiento (ID único IdSolicitud) | DB01, DB07 | Alta |
| OBJ-02 | Tabla | dbo | comSolicitudDet | Ítems, cantidades por etapa de aprobación, IdOrden | DB04, DB08 | Alta |
| OBJ-03 | Tabla | dbo | comSolicitudTipo | Configura comportamiento (aprobación, visto bueno, stock) | DB05 | Alta |
| OBJ-04 | Tabla | dbo | comPrioridad | Prioridad | DB06 | Alta |
| OBJ-05 | Tabla | dbo | comUbiRecSol | Ubicación receptora por tipo | DB01 | Media |
| OBJ-06 | Tabla | dbo | comSolTipoUbic / comSolTipoUsu | Habilitación por ubicación/usuario (permisos) | DB03 | Media (estructura no leída) |
| OBJ-07 | Tabla | dbo | comSolicitudRechazo | Rechazos por ítem con motivo | DB04 | Media |
| OBJ-08 | Tabla | dbo | ComSolicitudCotizacion | Cotizaciones por solicitud/producto, indFavorito, justificación | DB04, DB13 | Alta |
| OBJ-09 | Tabla | dbo | comCotizacion | Cabecera de cotización/convenio | DB04 | Baja (relación no declarada) |
| OBJ-10 | Tabla | dbo | comOrden / comOrdenDet / comOrdenEntDet | Orden de compra, ítems, entregas programadas | DB02, DB04, DB12 | Alta |
| OBJ-11 | Tabla | dbo | proProducto, proProductoPres, genPresentacion | Catálogo de producto | DB02, DB04 | Alta |
| OBJ-12 | Tabla | dbo | productoInvima | Registro sanitario | DB14 | Alta |
| OBJ-13 | Tabla | dbo | invBodegaProducto, invRotacionPro | Parámetros de stock y rotación | DB04, DB14 | Alta |
| OBJ-14 | Tabla | dbo | genUbicacion, genBodega, CNT_CCOS, GEN_ESOR | Servicio, bodega, centro de costo, entidad | DB02 | Alta |
| OBJ-15 | Tabla | dbo | genTercero | Proveedor | DB02 | Alta |
| OBJ-16 | Tabla | dbo | invMovimiento / invMovimientoDet | Despachos y entradas (recepción) | DB15 | Media |
| OBJ-17 | Tabla | dbo | invControlRecepcion | Recepción | DB03 | Baja (no leída) |
| OBJ-18 | Vista | dbo | SumVwSolicitudDetalle | Medicamentos formulados — **fuera de alcance** | DB15 | Alta |
| OBJ-19 | Vista | dbo | SumVwOtrasSolicitudes, SumVwEntregasPendientes | Pendientes de entrega | DB03 | Baja (no leídas) |
| OBJ-20 | Proc | dbo | SumSpCambiarEstadoSolicitudMedIns | Vencimiento automático tipos 4/17 | DB11 | Alta (no aplica a 45) |
| OBJ-21 | Trigger | dbo | trg_tabl_dato_upd/del_Prop, trgConActualizaIndPosProductos (proProducto); trg_tabl_dato_upd/del_comd (comOrden) | Auditoría | DB10 | Media |
| OBJ-23 | Tabla | dbo | comRequisicion | Hitos por etapa del módulo Requisiciones | DB16–18 | Alta |
| OBJ-24 | Tabla | dbo | comRequisicionAdjunto | Adjuntos por solicitud | DB16, DB19 | Alta |
| OBJ-22 | Tabla | dbo | admAtencion, admCliente, hceFormuOrden | Contexto paciente | SRC-005 | Baja para este proceso (Q-009) |
