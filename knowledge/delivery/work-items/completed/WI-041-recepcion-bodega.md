---
type: feature
id: WI-041
title: "Recepción en bodega y cierre"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/pages/despacho-recepcion/despacho-recepcion.component.html"
  - "src/app/modules/sum-mod/pages/despacho-recepcion/recepcion/recepcion-tab.component.ts"
  - "src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts"
  - "src/app/modules/sum-mod/services/requerimiento-context.service.ts"
  - "src/app/modules/sum-mod/services/recepcion.service.ts"
  - "src/app/modules/sum-mod/domain/guia-etapa.ts"
  - "src/app/modules/sum-mod/sum-mod.registry.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (WI-041; 3.2 paso 9; 3.3 Bodega)"
source_context: "Duodécimo WI de RM-014: Bodega recibe la mercancía de la OC enviada y la recepción total cierra el requerimiento. Sin tablero: cambios mínimos."
dependencies:
  - "WI-030"
  - "WI-032"
  - "WI-036"
  - "WI-040"
summary: "La opción pasa a «Recepción en bodega»; «Recibir mercancía» de Bodega abre la pantalla con el requerimiento elegido y la recepción total deja el requerimiento Cerrado y la OC sin saldo"
---

# Recepción en bodega y cierre

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Pantalla** «Recepción en bodega» (título y miga «Suministros / Insumos / Recepción en bodega»), registrada en `mnu_sum_proc_inve_tran` (mismo id; el menú de WI-036 ya la llamaba así). El registro de pantallas, el atajo (Ctrl+T en PWA / Alt+T) y la guía de etapa (`Suministros › Insumos › Recepción en bodega`) dejan de decir «Despacho y Recepción» / «Transacciones de inventario». Se conserva la pantalla de recepción actual; no tenía pestaña de Despacho (se retiró con D-011).
- **Entrada:** la acción de fila «Recibir mercancía» de Bodega (OC enviada o recepción parcial) fija `recepcionRequerimientoId` en el contexto y abre la pantalla; ese requerimiento aparece primero en la lista de pendientes. «Requieren mi acción» cuenta esas filas para Bodega.
- **Cierre:** la recepción total (`RecepcionService.recibir`, solo Bodega `ACT-02`) aplica TR-26 y deja `CERRADO` (estado visible **Cerrado**, etapa Recibido). La parcial conserva el comportamiento previo: `RECEPCION_PARCIAL` (estado visible Orden de Compra) y admite recepciones posteriores hasta el saldo.
- **OC:** cada recepción registra el acumulado en la OC (`registrarRecibido`); con saldo 0 deja de contar como abierta y ya no bloquea la duplicidad de WI-040.
- **Cerrado:** la fila muestra «Ver expediente» para todos los roles.
- Sin cambios de claves de storage.

## Supuestos (por confirmar)
- Abrir «con ese requerimiento» se resuelve poniéndolo primero en la lista de OC pendientes; la pantalla sigue mostrando las demás.
- La OC no cambia de estado al cerrarse: «cerrada» = saldo 0 (como en WI-008/WI-040).
- Se conservan los avisos existentes de la pantalla (Q-020 parcial y solo lectura para otros roles).

## Verificación
- `ng test`: 437 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: servicio (recepción total → Cerrado y OC sin saldo no bloquea duplicidad) y Requerimientos (Bodega cuenta 1 en «Requieren mi acción», «Recibir mercancía» en Orden de Compra abre `mnu_sum_proc_inve_tran` con el requerimiento en contexto, «Ver expediente» en Cerrado para varios roles). Ajustadas: atajos y guía de etapa por el nuevo nombre.
