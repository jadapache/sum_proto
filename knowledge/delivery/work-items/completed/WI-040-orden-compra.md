---
type: feature
id: WI-040
title: Orden de compra asistida y duplicidad bloqueante
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.ts
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.css
  - >-
    src/app/modules/sum-mod/pages/orden-compra/orden-duplicada-modal/orden-duplicada-modal.component.ts
  - src/app/modules/sum-mod/services/orden-compra.service.ts
  - src/app/modules/sum-mod/services/requerimiento-context.service.ts
  - src/app/modules/sum-mod/models/orden-compra.model.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: Plan de implementación - Rediseño Suministros (tablero OrdenCompra)
source_context: >-
  Undécimo WI de RM-014: pantalla de orden de compra asistida con duplicidad
  bloqueante (sin «Continuar» ni advertencia omitida).
dependencies:
  - WI-030
  - WI-036
  - WI-038
  - WI-039
summary: >-
  Card «Orden de compra asistida» con parametrización y envío al emitir; otra OC
  abierta del mismo producto bloquea con un único botón «Ver orden existente»
completed_at: '2026-12-11'
telemetry_work_item_id: 73afca02-7216-4a23-baba-676ab47518cb
---

# Orden de compra asistida y duplicidad bloqueante

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Pantalla** «Orden de compra» (miga «Suministros / Insumos / Orden de compra», botón «Volver al panel» → Requerimientos), registrada en `mnu_sum_proc_comp_orde` (mismo id de menú). Se retira el panel de seguimiento de envíos `pages/orden-compra/envio`.
- **Entrada:** la acción de fila «Generar OC» del Auxiliar en Requerimientos fija `ocRequerimientoId` en el contexto y abre la pantalla; al abrir se arma el borrador heredado (un Cotizado adjudicado con código activo pasa antes a `EN_ORDEN_COMPRA`). Sin requerimiento elegido se toma el primero pendiente.
- **Card «Orden de compra asistida»:** Solicitud, Código («Activo en las 4 sedes»), Proveedor («Selección aprobada»), Valor total («IVA incluido»); tabla Código · Producto · Cantidad · Valor unitario · Total en pesos es-CO («$ 2.570.400»).
- **Parametrización:** Sede de entrega (HIC, ICV, IMAP, COM; por defecto la del requerimiento), Modalidad de pago (por defecto la de la oferta adjudicada) y Horario de recepción de la sede (solo lectura). **Envío al proveedor:** chip «Se enviará al emitir» y «PDF con firma y horarios de la sede · reintento automático ante fallas». Pie: Cancelar · Emitir orden de compra.
- **Emitir** (`OrdenCompraService.emitir`, solo el Auxiliar de Compras): arma el borrador si falta o cambió la sede, valida entrega/pago, código activo y proveedor asociado, y la duplicidad; asigna el número entero autoincremental (sigue al mayor existente) y deja `OC_EMITIDA`. La pantalla envía enseguida el PDF (`EnvioOcService.enviar`, hasta 3 intentos) y el requerimiento queda `OC_ENVIADA`, estado visible **Orden de Compra**; la OC se muestra en modo consulta.
- **Duplicidad bloqueante (punto de control 5):** otra OC emitida con saldo del **mismo producto** (en cualquier sede) hace que el servicio lance `OC_DUPLICADA` y no cree la OC. Modal con cabecera ámbar `#fff8e1`, «Ya existe una orden de compra abierta», «Hay otra orden abierta para {producto}. No se puede crear una orden duplicada.», tabla OC previa · Proveedor · Fecha · Pedida · Saldo y un único botón «Ver orden existente», que abre esa OC en la misma pantalla en modo consulta. No hay «Continuar», «Entendido» ni registro de advertencia omitida.
- **Datos demo:** OC 12 abierta de MedEquip del Pacífico S.A. (2026-11-28, pedida 20, saldo 10) del Catéter venoso central 7 Fr, en la clave `sum.oc.v2` (antes `sum.oc.v1`; la secuencia pasa a `sum.oc.seq.v2`). El catéter toma el código INS-004412, se agrega el proveedor 5 MedEquip del Pacífico S.A. y los horarios de recepción usan el formato del tablero (HIC «Lun–Vie 7:00 a.m. – 4:00 p.m.»).

## Supuestos (por confirmar)
- No hay tablero para una OC emitida: «Ver orden existente» (y la OC recién emitida) reutiliza la misma card en modo consulta, con el chip «OC n» junto al título, la parametrización en solo lectura y sin botones de emitir.
- Textos que no están en el tablero: el chip del envío en consulta («Enviada», «Error de envío», «Enviando…») con «Reenviar», el mensaje tras emitir («Orden de compra n emitida y enviada al proveedor.»), «Activo en n de 4 sedes» cuando el código no está en las 4, «Selecciona la modalidad de pago.» y el vacío «No hay requerimientos pendientes de orden de compra.».
- El modal no tiene botón de cerrar (X): solo «Ver orden existente».
- La duplicidad es por producto sin importar la sede (el tablero y el plan dicen «mismo producto»); antes se miraba también la sede.
- La OC por homólogo no tiene campos en el tablero: si el requerimiento llega por homólogo sin datos, se muestra en rojo el error del servicio.
- Requerimiento 4, valor unitario ($ 216.000 + IVA) y modalidad de la OC 12, y NIT/correo de MedEquip son datos inventados.
- Modalidad por defecto «Crédito 30 días» cuando la forma de pago de la oferta no es una de las modalidades.

## Verificación
- `ng test`: 435 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: servicio (duplicidad bloqueante sin crear OC ni registrar en bitácora, número 13 tras la OC 12, emitir sin borrador, enviado → Orden de Compra, solo el Auxiliar) y pantalla (textos y moneda del tablero, modal con un único botón que navega a la OC 12, emitir y enviar, reintento automático, rol sin «Emitir», «Volver al panel»).

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #41 (feat/wi-040-orden-compra).
- **Commits (2):**
  - `d244457` 2026-12-07 feat(wi-040): add assisted purchase order screen with blocking duplicate check and auto send
  - `af9faa9` 2026-12-07 docs(wi-040): document the assisted purchase order screen
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add assisted purchase order screen with blocking duplicate check and auto send; document the assisted purchase order screen. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
