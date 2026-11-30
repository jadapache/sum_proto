# A08 — Relaciones

| ID | Tabla origen | Campo origen | Tabla destino | Campo destino | Tipo | Evidencia |
|---|---|---|---|---|---|---|
| REL-01 | comSolicitud | IdSolicitudTipo | comSolicitudTipo | IdSolicitudTipo | FK declarada | DB02 |
| REL-02 | comSolicitud | IdPrioridad | comPrioridad | IdPrioridad | FK | DB02 |
| REL-03 | comSolicitud | CodigoEntidad+CodigoEsor | GEN_ESOR | cod_enti+cod_esor | FK compuesta | DB02 |
| REL-04 | comSolicitud | IdMotivoDevolucion | genLista | IdLista | FK | DB02 |
| REL-05 | comSolicitudDet | IdSolicitud | comSolicitud | IdSolicitud | FK | DB02 |
| REL-06 | comSolicitudDet | IdPresentacion | genPresentacion | IdPresentacion | FK | DB02 |
| REL-07 | comSolicitudDet | IdTercero | genTercero | IdTercero | FK | DB02 |
| REL-08 | comSolicitudDet | IdEstado / IdEstadoProducto | hceLista / genLista | IdLista | FK | DB02 (IdEstado NULL en tipo 45, DB08) |
| REL-09 | comSolicitudDet | IdOrden | comOrden | IdOrden | **Inferida** (sin FK) | DB04, DB08 |
| REL-10 | comSolicitudDet | IdProducto | proProducto | IdProducto | Inferida (sin FK) | DB04 |
| REL-11 | comSolicitud | IdUbicacion / IdUbicacionR | genUbicacion | IdUbicacion | Inferida (sin FK) | DB01 |
| REL-12 | genUbicacion | IdBodega | genBodega | IdBodega | FK | DB02 |
| REL-13 | invBodegaProducto | IdProducto / IdBodega | proProducto / genBodega | — | FK | DB02 |
| REL-14 | proProductoPres | IdProducto / IdPresentacion | proProducto / genPresentacion | — | FK | DB02 |
| REL-15 | proProducto | IdTercero | genTercero | IdTercero | FK (proveedor por defecto — INFERIDO) | DB02 |
| REL-16 | proProducto | IdNivelRiesgoInsumo | genLista | IdLista | FK | DB02 |
| REL-17 | comOrden | IdTercero / IdTerceroAFacturar | genTercero | IdTercero | FK | DB02 |
| REL-18 | comOrden | IdUbicacion | genUbicacion | IdUbicacion | FK | DB02 |
| REL-19 | comOrden | IdOrdenTipo | comOrdenTipo | IdOrdenTipo | FK (duplicada) | DB02 |
| REL-20 | ComSolicitudCotizacion | idSolicitud / idProducto | comSolicitud / proProducto | — | Inferida (sin FK) | DB04 |
| REL-21 | productoInvima | idProducto | proProducto | IdProducto | Inferida | DB14 |
| REL-23 | comRequisicion | IdSolicitud (+IdProducto) | comSolicitud / comSolicitudDet | IdSolicitud | Inferida (sin FK) | DB16, DB17 |
| REL-24 | comRequisicionAdjunto | IdSolicitud | comSolicitud | IdSolicitud | Inferida (sin FK) | DB16 |
| REL-22 | comSolicitudRechazo | IdSolicitud | comSolicitud | IdSolicitud | Inferida | DB04 |
