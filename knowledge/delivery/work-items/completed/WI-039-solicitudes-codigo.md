---
type: feature
id: WI-039
title: "Solicitudes de código (Tablas Básicas)"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/pages/solicitudes-codigo/solicitudes-codigo.component.ts"
  - "src/app/modules/sum-mod/pages/solicitudes-codigo/revisar-solicitud-codigo.component.ts"
  - "src/app/modules/sum-mod/shared/solicitud-codigo/solicitar-codigo-modal.component.ts"
  - "src/app/modules/sum-mod/services/solicitud-codigo.service.ts"
  - "src/app/modules/sum-mod/services/catalogacion.service.ts"
  - "src/app/modules/sum-mod/models/solicitud-codigo.model.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tablero Codigo)"
source_context: "Décimo WI de RM-014: reemplaza «Actualiza productos» por «Solicitudes de código» a cargo de Tablas Básicas."
dependencies:
  - "WI-030"
  - "WI-031"
  - "WI-036"
  - "WI-038"
summary: "Grilla «Solicitudes de creación de código», card «Revisar solicitud de código» con creación y activación multisede, devolución al auxiliar y «Solicitar código» del Auxiliar"
---

# Solicitudes de código (Tablas Básicas)

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Pantalla** «Solicitudes de código» (miga «Suministros / Insumos / Solicitudes de código», botón «Actualizar»), registrada en `mnu_sum_conf_actp` (mismo id de menú: las rutas no cambian). Se retira `pages/actualiza-productos`.
- **Grilla** «Solicitudes de creación de código — N resultado(s)»: ID · Producto nuevo · Tipo · Proveedor adjudicado · Solicitado por · Fecha · Soportes (chip «n de 4», verde con 4, rojo si faltan) · Acción. La grilla compartida suma la columna `chip` y la fila resaltada (`resaltadoId`).
- **Revisar** abre la card «Revisar solicitud de código» encima de la grilla (fila en gris, scroll a la card): «Datos del código» (Nombre, Tipo y Proveedor bloqueados con candado y «No editable: heredado de la solicitud»; Clasificación de riesgo, Presentación y Unidad de medida editables), «Soportes técnicos y sanitarios» (check/X, archivo o «Falta el soporte», «Ver»/«Solicitar al auxiliar») y «Activación multisede» (HIC, ICV, IMAP, Comercializadora). Pie: «Faltan soportes: no se puede crear ni activar el código», Cancelar · Devolver al auxiliar · Crear y activar código (deshabilitado sin los 4 soportes).
- **Estados de la solicitud:** Pendiente, Devuelta y Creada. «Devolver al auxiliar» exige observación (rojo si vacía), pasa a Devuelta y la registra en la bitácora (`devolverSolicitudCodigo`). La Devuelta sale de «Requieren mi acción» de Tablas Básicas y entra en la del Auxiliar con «Solicitar código»; al reenviar vuelve a Pendiente.
- **Crear y activar** (`CatalogacionService.crearCodigo`, solo Tablas Básicas): exige solicitud Pendiente, proveedor adjudicado y 4 soportes (también en el servicio, punto de control 4); producto + sedes marcadas + producto-proveedor atómicos; la solicitud queda Creada y el requerimiento pasa a `EN_ORDEN_COMPRA` (estado visible Cotizado) con «Generar OC» para el Auxiliar.
- **Auxiliar:** en Requerimientos, un Cotizado sin código activo muestra «Solicitar código» (modal con los 4 soportes y, si fue devuelta, la observación); con código activo, «Generar OC».
- **Datos demo** (`SOLICITUDES_CODIGO_DEMO`, clave `sum.solicitudes-codigo.v1`): 21 Cánula (3 de 4, falta UDI), 20 Stent (4 de 4), 18 Monitor (4 de 4).

## Supuestos (por confirmar)
- Una Devuelta se lista en la grilla de Tablas Básicas con la acción «Ver» (card en solo consulta); el tablero no tiene columna ni chip de estado, así que no se muestra el estado con un color nuevo.
- Las Creadas salen de la grilla.
- «Solicitar al auxiliar» abre el mismo modal de devolución; «Ver» no abre archivo (el prototipo guarda solo el nombre).
- Las 4 sedes vienen marcadas por defecto; sin ninguna marcada no se puede crear.
- El código es un entero autoincremental (1, 2, 3…), como el Id del requerimiento y de la OC; el tablero no tiene campo de código.
- Lista de «Unidad de medida» y los nombres de archivo de los soportes de 20 y 18 son datos inventados para la demo.
- Las solicitudes demo no tienen requerimiento: crear el código no mueve ningún requerimiento.
- El modal «Solicitar código» del Auxiliar no está en el tablero; usa los textos de la card.

## Verificación
- `ng test`: 426 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: servicio (devolver → Devuelta, bandejas de Tablas Básicas y Auxiliar, reenviar → Pendiente, demo con 3 de 4), catalogación (sedes marcadas, Creada, Cotizado + Generar OC, sin soportes/proveedor, solo Tablas Básicas) y pantalla (chips, botón deshabilitado, Cancelar, crear, devolver con observación).
