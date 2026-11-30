# A10 — Análisis de la base de datos legado

## Objetos principales
Requerimiento = `comSolicitud` (cabecera) + `comSolicitudDet` (ítems). Comportamiento parametrizado por `comSolicitudTipo` (flags IndAprobacion, IndVistoBueno, IndPresupuesto, IndStock, IndAltoCosto…). Candidato principal del proceso: **tipo 45 "Solicitud Compra de Insumos"** (DB-INFERRED, Q-004).

## Estados
- Cabecera `IndEstado` (varchar 2): SO, AP, AT, SA, SU, RE, AN (DB-OBSERVED). Semántica inferida: SO=Solicitada, AP=Aprobada, AT=Atendida, SA=Saldada/cerrada con saldo, SU=Suspendida(?), RE=Rechazada/Vencida, AN=Anulada (INFERIDO — Q-005).
- El detalle registra la progresión de aprobaciones como **cantidades por nivel**: CanSolicitud → CanVistoBueno → CanPreAprobada → CanAprobada → CanAprobadaGerencia → CanVistoBuenoPresupuesto → CanCompra → CanEntregada. Es decir, el legado aprueba **por ítem y cantidad**, no solo por documento (DB-CONFIRMED estructura; uso DB-INFERRED).
- OC `comOrden.IndEstado`: PL, PE, PC, CA, AN (INFERIDO: PL=Legalizada, PE=Pendiente, PC=Parcial, CA=Cancelada, AN=Anulada — Q-007).

## Trazabilidad
`comSolicitudDet.IdOrden` vincula ítem→OC sin FK. No existe RFQ ni comparativo formal; `ComSolicitudCotizacion` guarda cotizaciones con proveedor como **texto** (nombreProveedor), no FK a genTercero.

## Catálogo
`proProducto` (+ `proProductoPres`, `productoInvima`). No hay campos de UDI ni ficha técnica. Nivel de riesgo vía `IdNivelRiesgoInsumo`→genLista. Multisede: **una BD por UEN** (video: fcvcm, fcvidc; DB09) — la homologación ocurre entre BDs mediante Ventas Internas.

## Auditoría
FecRegistro/FecModifica/IdUsuarioR en cabeceras; triggers `trg_tabl_dato_*` en proProducto y comOrden. No hay bitácora de transición de estados del requerimiento (solo `estadoAnt`).

## Riesgos
- RISK-001: misma instancia productiva compartida con el legado (decisión de proyecto) → el prototipo no debe escribir en tablas legado sin aprobación (ver A25).
- RISK-002: semántica de estados inferida.
- RISK-003: multi-BD por UEN complica "activación multisede".
- RISK-004: relaciones críticas sin FK (Det→Orden, Det→Producto).

## Pendientes
Q-003..Q-009 (A06). Objetos no leídos: comSolTipoUbic, comSolTipoUsu, invControlRecepcion, SumVwEntregasPendientes, SumVwOtrasSolicitudes, cuerpos de triggers.
