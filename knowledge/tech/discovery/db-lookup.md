# Contexto de la BD legada (MSSQL) para la integración de Suministros

Base de contexto recolectada para cuando se integre el prototipo con la BD legada. No es un diseño de esquema.

- **Origen:** consultas de solo lectura vía DBHub (SQL Server) el 2026-12-11. No se escribió nada en la BD.
- **Alcance:** las 3 secciones de `Tablas de Traza inicial suministros.md`.
- **Fuente de los datos:** `INFORMATION_SCHEMA.COLUMNS`, `sys.indexes`, `sys.foreign_keys`. Todo lo de abajo es metadatos, no datos de negocio.
- **Notación:** `NN` = NOT NULL. Las columnas están en orden ordinal.

## 1. Limitaciones conocidas

1. **Definiciones de las vistas `SumVw*` no disponibles.** `OBJECT_DEFINITION` devuelve NULL y `HAS_PERMS_BY_NAME(..., 'VIEW DEFINITION')` da 0. El usuario de DBHub no tiene `VIEW DEFINITION`. Falta obtener el script de creación (DBA o repositorio de scripts del legado).
2. **FK incompletas en `admAtencion` y `admCliente`.** Solo se leyeron algunas; casi todas apuntan a `genLista`. Para `admAtencion` se vieron `IdZona`, `IdParentescoRes` y `TipoPoblacionEspecial`; para `admCliente`, `IdSexo`. Falta el listado completo si se necesita.
3. **No se revisaron datos**, solo estructura: volúmenes, valores de `IndEstado`, contenido de `genLista` y similares siguen sin documentar.
4. **Falta el detalle de la solicitud.** Entre las 3 secciones no hay tabla de líneas de `comSolicitud`. Probablemente existe otra (por descubrir) que las vistas `SumVwSolicitudDetalle` y `SumVwOtrasSolicitudes` agregan en texto.
5. **Alcance de la correspondencia con el prototipo:** se hizo contra los modelos TypeScript de `src/app/modules/sum-mod/models/`. No se leyó `data/seed.mock.ts` ni los servicios.

## 2. A. Núcleo de solicitudes

### `comSolicitud`
PK `IdSolicitud`.

```
IdSolicitud int NN, IdSolicitudTipo smallint NN, SecSolicitud int, IdUbicacion smallint NN,
IdUbicacionR smallint, IdPrioridad smallint NN, DesJustificacion text, IdFormula int,
IdDestino int NN, IndEstado varchar(2) NN, IndAprobado bit NN, IndCompra bit NN,
IdUsuarioA smallint, FecRegistro datetime NN, FecModifica datetime, FecAprobacion datetime,
IdUsuarioR smallint NN, IndVistoBueno bit NN, FecVistoBueno datetime, inddespacho bit NN,
UsuarioD varchar(8), FecTimer datetime, IdMotivoDevolucion int, IdSubformula smallint,
CodigoEntidad char(2) NN, CodigoEsor varchar(20) NN, IdFormulacionOncologia int,
EstSolicitud smallint, ObsGerencia varchar(max), indDevuelto bit, usuarioSolicita varchar(100),
estadoAnt int, IndVistoBuenoPresupuesto bit NN, FecVistoBuenoPresupuesto datetime
```

FK declaradas:
- `IdSolicitudTipo` → `comSolicitudTipo`
- `IdPrioridad` → `comPrioridad`
- `IdMotivoDevolucion` → `genLista.IdLista`
- (`CodigoEntidad`, `CodigoEsor`) → `GEN_ESOR` (`cod_enti`, `cod_esor`)
- `IdFormulacionOncologia` → `hceFormulacionOncologia`

Sin FK declarada pese a ser relaciones lógicas: `IdUbicacion`, `IdUbicacionR`, `IdDestino`, `IdFormula`.

Índices: PK + 15 índices secundarios, muy solapados. Los más representativos:
- `(IdDestino, IdSolicitudTipo, IdUbicacion)`
- `(IdSolicitudTipo, IdUbicacionR, IndEstado)`
- `(IdUbicacion, CodigoEntidad, IdSolicitudTipo, IndEstado)`
- `(IndEstado, inddespacho, IdSolicitud, UsuarioD)`
- `(IndEstado, IdUbicacion, IdSolicitud, FecRegistro, SecSolicitud)`

### `comSolicitudTipo`
PK `IdSolicitudTipo`. FK: `IdTercero` → `genTercero`. Sin índices secundarios.

```
IdSolicitudTipo smallint NN, NomSolicitudTipo varchar(40) NN, SecSolicitudTipo int,
IdProductoTipo smallint NN, IndTipoDestino char(2) NN, IndValorizar bit NN,
IndEspecificacion bit NN, IndVistoBueno bit NN, IndAprobacion bit NN, IndPresupuesto bit NN,
IndFormula bit NN, IndLista bit NN, IdTercero int, IndStock bit NN, IndAltoCosto bit NN,
IdTransaccion smallint, IndRangoFec bit NN, DiaInicial smallint, DiaFinal smallint,
IndHCE bit NN, IndProducto bit NN, IndUbicPrincipal bit NN, IndHabilitado bit NN,
IndCantidad bit NN, IndPresentacion bit NN, IndTransito bit NN, IndTranObli bit NN,
ValRango smallint, TipRango varchar(4), FecInicial datetime, IndInformeAbastecimiento bit NN,
IndCalculoSolSugeridas bit NN, IndHojaGasto bit NN
```

Las columnas `Ind*` configuran el comportamiento del tipo de solicitud (visto bueno, aprobación, presupuesto, fórmula, stock, etc.).

### `comPrioridad`
PK `IdPrioridad`. Sin FK ni índices secundarios.

```
IdPrioridad smallint NN, NomPrioridad varchar(40) NN, IndHabilitado bit NN,
CodPrioridad varchar(1), IdPrioridadHiruko int
```

### `comUbiRecSol`
PK compuesta (`IdSolicitudTipo`, `IdUbicacion`). Sin FK declaradas ni índices secundarios.

```
IdSolicitudTipo smallint NN, IdUbicacion smallint NN, IndHabilitado bit NN
```

### Vistas (solo columnas; definición no disponible)

| Vista | Columnas |
|---|---|
| `SumVwSolicitudDetalle` | `IdSolicitud int, IdDestino int, IdSolicitudTipo smallint, Detalle nvarchar(max)` |
| `SumVwOtrasSolicitudes` | `IdSolicitud int, IdDestino int, IdCliente int, IdSolicitudTipo smallint, SecSolicitud int, IdFormula int, OtrasSolicitudes nvarchar(max)` |
| `SumVwEntregasPendientes` | `IdSolicitud int, IdDestino int, IdSolicitudTipo smallint, SecSolicitud int, EntregasPendientes nvarchar(max)` |

Las tres devuelven una columna de texto largo por solicitud. Es una inferencia por los nombres y tipos: parecen agregaciones, pero hay que confirmarlo con la definición.

## 3. B. Contexto relacionado con solicitudes

### `genUbicacion`
PK `IdUbicacion`. FK: `IdBodega` → `genBodega`, `idgruposalaqx` → `genUbicGrupoSalaQx`, `IdDestino` → `hceDestinos`. Índices: `CodEnti` (más dos duplicados de la PK sobre `IdUbicacion`).

```
IdUbicacion smallint NN, NomUbicacion varchar(50) NN, CodUbicacion varchar(4),
DesUbicacion varchar(140), IdBodega smallint NN, IndExterna bit NN, IndVirtual bit NN,
IndInventario bit NN, IndCamas bit NN, IndUbicacionMed bit NN, IndQuirofano bit NN,
IndStock bit NN, IndExamen bit NN, IdCCosto smallint NN, IdServicio int, DesZona varchar(50),
IndDespacho bit NN, IndTraslado bit NN, IndProduccion bit NN, IndHabilitado bit NN,
IndCanEntera bit NN, IndVenAuto bit NN, IndAtCliente bit NN, IndLote bit NN,
indLaboratorio bit NN, idgruposalaqx smallint, IndResponsableGlosa bit NN, IdDestino smallint,
IndObjecion bit NN, IndAthena bit NN, IndUrgencias bit NN, IndUbicacionPadre bit NN,
IndUbicacionTransversal bit NN, IndFarmaciaRobotizada bit NN, IndCalculoRotacion bit NN,
IndAprovisionamiento bit, IndMedDifAten bit NN, IndPaqueteIntegral bit NN, IndAria bit NN,
IndFarmaciaClinica bit NN, IndGESCAM bit NN, IndEnvioWSRR bit NN, CodEnti char(2) NN
```

`IdCCosto` apunta lógicamente a `CNT_CCOS.idCCosto`, sin FK declarada.

### `CNT_CCOS`
PK compuesta (`cod_enti`, `cod_ccos`). FK: `IdGrupoCentroCosto` → `cntGrupoCentroCosto`. Índice: `idCCosto`.

```
cod_enti char(2) NN, cod_ccos varchar(5) NN, nom_ccos varchar(60) NN, cod_esor varchar(20),
des_ccos text, idCCosto smallint NN, IdGrupoCentroCosto int
```

### `genBodega`
PK `IdBodega`. Único en `NomBodega`. Índice: `CodEnti`.

```
IdBodega smallint NN, NomBodega varchar(50) NN, CodBodega varchar(3) NN, cod_esor char(10) NN,
IdTipoCosto smallint NN, IndConsignacion bit NN, IndHabilitado bit NN, IndAjuInf bit NN,
IndCalculoRotacion bit NN, IndVariacionCosto bit NN, CodEnti char(2) NN
```

### `admAtencion`
PK `IdAtencion`. FK conocidas a `genLista` (`IdZona`, `IdParentescoRes`, `TipoPoblacionEspecial`); lista incompleta.

```
IdAtencion int NN, IdAtencionTipo smallint NN, IdIngresoVia smallint, IdCliente int NN,
FecIngreso datetime NN, FecEgreso datetime, NomResponsable varchar(50), TelResponsable varchar(20),
IdParentescoRes int, NomAcompañante varchar(50), TelAcompañante varchar(20), IdLugarIngreso int NN,
IdZona int NN, IdRemitente int, IdMedico int, IdUbicacionActual smallint, IdCamaActual int,
IdUbicacionIng smallint NN, IdUbicacionEgr smallint, IdCausa smallint NN, IdCatastrofe smallint,
IdEstadoSalida smallint, IdAfiliaciontipo int NN, IndActivado bit NN, IndEstado bit NN,
IdServicio int, IdRemitido int, IdServicioCopago int, IndHabilitado bit NN, IndMovimiento bit NN,
IndPreadm bit, FecPreadm datetime, IdServCopago smallint, IdLugarRemite int, IdLugarEgreso smallint,
cod_usuaIng varchar(15), cod_usuaEgr varchar(15), idmedcon int, cod_enti char(2),
IndDadoDeAlta bit NN, IndConsentimiento bit, IndSuisAudit bit NN, FecEgresoAsistencial datetime,
CodEsor varchar(20) NN, IndSarlaft bit NN, IndPep bit NN, IndCambioEsor bit NN,
IdUsuarioCambioEsor int, FecIniAtencionHce datetime, FecFinAtencionHce datetime, IndPrivada bit NN,
IndTratamientoDatos bit, IdJustificacion int, IdLugarToma int, IdEntornoAtencion int,
IdModalidadTecnologia int, IdPuertaEntradaSalud int, IndTarjetaMedicamento bit NN,
IdUsuarioTarjeta int, NumRadicadoSIRAS varchar(20), IndReciproco bit NN, IndPrioritaria bit NN,
IndNoAtendida bit NN, TipoUsuario int, NumeroPoliza varchar(20), TipoPoblacionEspecial int,
AtencionInicialPacienteRemitidoControl int
```

### `admCliente`
PK `IdCliente`. FK conocida: `IdSexo` → `genLista`; lista incompleta. Contiene datos personales de pacientes: tratar con cuidado si algún día se consultan datos.

```
IdCliente int NN, NomCliente varchar(101) NN, ApeCliente varchar(101) NN, IdTipoDoc tinyint NN,
NumDocumento varchar(20) NN, IdSexo int NN, IdFactorRh int, IdGrupSangre int,
FecNacimiento datetime NN, IdLugarNac int, IdEstadoCivil int NN, IdLugarCliente int, IdZona int,
DirCasa varchar(50) NN, DirOficina varchar(50), TelCasa varchar(15), TelOficina varchar(15),
IdOcupacion int, IdAfiliaciontipo int, IdNivel int, NomPadre varchar(50), NomMadre varchar(50),
NroHistoria varchar(15), ValSaldo float, IdReligion int, IdLugarDocu int, IndHabilitado bit NN,
IndMuerto bit, IdClienteMadre int, Cod_DipoNac varchar(15), Cod_dipoCliente varchar(15),
Cod_usuario varchar(15), idtercero int, IdCoberSalud int, eMail varchar(50), IdParentescoAfil int,
FecCarnet smalldatetime, TelMovil varchar(15), NumCertDef varchar(20), IdNivelEscolaridad int,
NroPersConvive int, IdPertenenciaEtnica int, IndEstudioClinico int NN, PrimerNombre varchar(50),
SegundoNombre varchar(50), PrimerApellido varchar(50), SegundoApellido varchar(50),
IdGrupoPoblacional int, IndCentroExcelencia bit NN, IndDatosPersonal bit NN,
FechaRegistroDatosPersonal datetime, IdLugarBarrio int, IndTratamientoDatos bit,
IdComunidadEtnica int, FechaCreacionCliente datetime, IdJustificacion int
```

### `hceFormuOrden`
PK `IdFormula`. FK: `IdUbicacion` → `genUbicacion`, `IdEvolucion` → `hceConsulta.IdConsulta`, `IdFormulacionTipo` → `sisFormulacionTipo`. Falta lista completa de índices.

```
IdFormula int NN, IdAtencion int, FecFormula datetime, NomResponsable varchar(50),
IdUbicacion smallint, IndEstado varchar(2), ObsOrden text, IdEvolucion int,
IdFormulacionTipo smallint, IdUsuarioR int, cckgdia float, idMedicoTurno int, indVoBo bit,
idUsuarioVoBo int, indAmbulatorio bit NN, VigenciaFormula int, IdTipoOrden int
```

## 4. C. Insumos e inventario (línea de análisis separada)

| Tabla | PK | Columnas |
|---|---|---|
| `proProducto` | `IdProducto` | ver abajo |
| `proProductoTipo` | `IdProductoTipo` | `IdProductoTipo smallint NN, NomProductoTipo varchar(30) NN, CodProductoTipo varchar(5) NN, IndInventario bit NN, IndCodLegal bit NN, IndLote bit NN, IndAtencion bit NN, DesproductoTipo varchar(50), IndPdv bit NN, IndHabilitado bit NN, IndInhabilitarDeTarifa bit NN, IndAplicaAgendamiento bit NN` |
| `proProductoPres` | (`IdProducto`, `IdPresentacion`) | `IdProducto int NN, IdPresentacion smallint NN, IndHabilitado bit NN` |
| `genPresentacion` | `IdPresentacion` | `IdPresentacion smallint NN, NomPresentacion varchar(25) NN, Factor smallint NN, IndHCE bit NN, IndHabilitado bit NN, fecRegistro datetime, IdUsuarioR smallint` |
| `proProductoLote` | `IdProductoLote` | `IdProductoLote int NN, IdProducto int NN, IdLote smallint NN, Lote varchar(30), IndUnico bit NN, FecVencimiento datetime NN, FecCreacion datetime, IndHabilitado bit NN, IndAFecVen bit, IndAFecEst bit, RegistroInvima varchar(40)` |
| `productoInvima` | (`idProducto`, `invima`) | `idProducto int NN, invima varchar(40) NN, vencimiento datetime, indhabilitado bit NN` |
| `invBodegaProducto` | `IdBodegaProducto` | `IdBodegaProducto int NN, IdBodega smallint NN, IdProducto int NN, CanTopeDespacho int, NumDiaExisMinima smallint, NumDiaExisMaxima smallint, NumDiaPuntoPedido smallint, CanRotacionDia smallint, ValCosto money NN, ExisMinima float, ExisMaxima float, CanPuntoPed float, IdTerConsignacion int` |
| `invRotacionPro` | `IdInvRotacionPro` | `IdBodega smallint NN, IdProGen smallint, IdProductoTipo smallint NN, CanRotacion float, CanRotacionDia float, CanExistencia float, ExisMinima float, ExisMaxima float, CanPuntoPed float, CanFaltante float, Valcosto float, IndGenerico bit NN, FecInicial datetime, FecFinal datetime, IdUsuarioR smallint, FecRegistro datetime, TiempoEntrega int NN, StockSeguridad int NN, IdTercero int, IdProducto int, IdInvRotacionPro int NN, DesviacionEstandar float NN` |
| `genLista` | `IdLista` | `IdLista int NN, IdGrupo smallint NN, IdItem int NN, desItem varchar(1000), codItem varchar(20), IndHabilitado bit NN, desformula varchar(200)` |
| `ProUbicClasProd` (en el doc: `proUbicClasProd`) | (`IdUbicacion`, `IdGrupo`) | `IdUbicacion smallint NN, IdGrupo int NN, IdProductoTipo smallint NN, IndHabilitado bit NN` |

`proProducto` (≈70 columnas):

```
IdProducto int NN, NomProducto varchar(350) NN, CodProducto varchar(20), IdProductoTipo smallint NN,
IdFabricante smallint NN, IdClasificacion int NN, IdTasaCompra varchar(3), IdTasaVenta varchar(3),
IdGrupo smallint, CodLegal varchar(30), CodIac varchar(40), SecLote smallint NN, SecSerie smallint NN,
ValTLista money, IndConsentimiento bit NN, IndPos bit NN, IndActividad bit NN, IndExcluirPq bit NN,
IndRiap smallint, IndHabilitado bit NN, FecRegistro datetime, IdUsuarioR smallint, IndDevolutivo bit,
IdTercero int, IndNino bit NN, IndMujer bit NN, IndHombre bit NN, CostoAct money, CostoAnt money,
FecCambio datetime, IndRipDes smallint, IndOrganoPar bit, IdNotaOftal smallint, IdFinalidad smallint,
IndVentaWeb bit NN, indOrigen varchar(1), IndAltoRiesgo bit, IndVerHCE bit, Estabilidad float,
IdUnidadEst int, Concentracion float, IdUnidadCon int, IdFormaDistribucion int, IndMezcla bit NN,
IndPrecioControlado bit NN, PrecioMaximoCircular float, DesCircular varchar(50), IdUsuarioCircular int,
IdSubGrupo int, FrecuenciaOrdenCompra int, IndCompuesto bit, IndComponente bit, IdEsquema int,
IdTipoOrden int, IndTerapia bit NN, IndPyp bit NN, indReabastecer bit NN, IndAria bit NN,
IndCalculoOferta bit NN, IndEspecial bit NN, IndCotizacionAnalitica bit NN, indDispositivo bit NN,
IndSolicitaTurnoCx bit NN, IdEspecialidad int, IdTipoMedicamento int, IdNivelRiesgoInsumo int,
IdTipoServicioRips int, IdFinalidadRips int, IndAplicaAgendamiento bit NN
```

FK vistas de la sección C:
- `proProducto.IdProductoTipo` → `proProductoTipo`
- `proProducto.IdTipoServicioRips` y `IdFinalidadRips` → `genLista`
- `proProductoLote.IdProducto` → `proProducto`
- `proProductoPres.IdProducto` → `proProducto`
- `invBodegaProducto.IdBodega` → `genBodega`
- `invBodegaProducto.IdProducto` → `proProducto`
- `invBodegaProducto.IdTerConsignacion` → `genTercero`

Falta el listado completo de índices de esta sección (`proProducto`, `invRotacionPro`, etc.).

## 5. Tablas referenciadas fuera del alcance

Aparecen como destino de FK y no se inspeccionaron: `genTercero`, `GEN_ESOR`, `hceFormulacionOncologia`, `cntGrupoCentroCosto`, `genUbicGrupoSalaQx`, `hceDestinos`, `hceConsulta`, `sisFormulacionTipo`.

## 6. Correspondencia preliminar con el prototipo

Hecha a partir de los modelos TS; "existente" significa que el concepto está en el modelo, no que haya un catálogo sembrado.

| Legado | Concepto del prototipo | Relación |
|---|---|---|
| `comSolicitud` | `Requerimiento` | Extensión: comparten ubicación, prioridad, justificación y estado. El prototipo añade etapa, auxiliar, nivel de aprobación, impacto clínico y contactos. |
| `comSolicitudTipo` | enum `TipoProductoSolicitud` | Sin tabla en el prototipo. |
| `comPrioridad` | `prioridadId`, enum `NivelPrioridad` | Existente, a verificar en `seed.mock.ts`. |
| `comUbiRecSol` | — | Sin equivalente. |
| `genUbicacion` | `ubicacionId` | Existente. |
| `genBodega` | `bodegaId` (en `Recepcion`) | Existente. |
| `CNT_CCOS` | — | Sin equivalente. |
| `admAtencion` | `Requerimiento.atencion` (número) | Parcial. |
| `admCliente` | `nombrePaciente` (texto por línea) | Parcial. |
| `hceFormuOrden` | — | Sin equivalente. |
| `proProducto` | `ProductoCatalogado` | Extensión: id, código, `codLegal`, `codIac`, nombre y tipo. |
| `proProductoTipo` | enum de tipo de producto | Sin tabla en el prototipo. |
| `genPresentacion` | `presentacionId` | Existente. |
| `proProductoPres` | — | Sin equivalente (relación N:M). |
| `proProductoLote` | `Recepcion.lote` / `vencimiento` en línea | Sin tabla de lotes. |
| `productoInvima` | `DocumentacionSanitaria.invimaNumero` / `invimaVigencia` | Extensión. |
| `invBodegaProducto`, `invRotacionPro`, `ProUbicClasProd`, `genLista` | — | Sin equivalente. |

## 7. Pendientes para retomar

1. Obtener las definiciones de `SumVwSolicitudDetalle`, `SumVwOtrasSolicitudes` y `SumVwEntregasPendientes`.
2. Identificar la tabla de líneas de la solicitud.
3. Documentar el contenido de `genLista` por `IdGrupo` y los valores de `comSolicitud.IndEstado`.
4. Completar FK e índices de `admAtencion`, `admCliente`, `hceFormuOrden` y la sección C.
5. Revisar `seed.mock.ts` y los servicios para confirmar qué catálogos existen de verdad.
6. Inspeccionar las tablas de la sección 5 si la integración las necesita.
