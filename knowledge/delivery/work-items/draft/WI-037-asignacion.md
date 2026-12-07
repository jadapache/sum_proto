---
type: feature
id: WI-037
title: "Asignación del Jefe de Compras"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/shared/asignacion/asignar-modal.component.ts"
  - "src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts"
  - "src/app/modules/sum-mod/services/requerimiento.service.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tablero Asignación)"
source_context: "Octavo WI de RM-014; el Jefe de Compras reparte los Verificados desde la grilla de Requerimientos."
dependencies:
  - "WI-030"
  - "WI-032"
  - "WI-035"
summary: "Modal «Asignar requerimientos» con auxiliares y «N en gestión»; la acción por fila y la barra masiva asignan responsable y fecha"
---

# Asignación del Jefe de Compras

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Acción «Asignar auxiliar»** por fila (Verificado sin responsable, rol Jefe de Compras) y barra masiva «N de M seleccionadas · se asignarán al auxiliar de compras que elijas».
- **Modal «Asignar requerimientos»:** tabla (Id Req., Prioridad, Servicio, Fecha Solicitud, Estado, Insumos), lista de Auxiliar de Compras con «N en gestión», «Fecha de asignación» (hoy por defecto) y pie «N requerimientos · Cancelar · Asignar». Sin auxiliar elegido no asigna.
- **Resultado:** cada requerimiento se asigna por separado; se informa «X de N asignados» y los fallos.
- **Mis asignadas:** para el Auxiliar de Compras el filtro rápido se llama «Mis asignadas» y cuenta lo que tiene asignado; su acción es «Gestionar cotización».
- `RequerimientoService.asignar` admite la fecha de asignación elegida.

## Supuestos (por confirmar)
- «En gestión» cuenta los requerimientos asignados al auxiliar que no están cerrados ni cancelados.
- Solo existe un Auxiliar de Compras en los usuarios de prueba; Ana María Ríos, Carlos Mendoza y Laura Vélez del tablero llegan con los datos demo (WI-042).
- La fecha de asignación se guarda a las 12:00 locales del día elegido.

## Verificación
- `ng test`: 414 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: acción y modal, asignar sin auxiliar, asignación con fecha y «Mis asignadas», barra masiva y rol del servicio.
- Navegador (rol Jefe de Compras): barra masiva y modal.
