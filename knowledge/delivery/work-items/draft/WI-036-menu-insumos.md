---
type: feature
id: WI-036
title: "Menú y registro de pantallas: sección Insumos"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/core/shell/menu-data.ts"
  - "src/app/core/shell/form-registry.ts"
  - "src/app/modules/sum-mod/sum-mod.registry.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tablero Menú, estructura Propuesta)"
source_context: "Séptimo WI de RM-014; retira el módulo Requisiciones y reúne el flujo en Suministros › Insumos."
dependencies:
  - "WI-032"
  - "WI-035"
summary: "Suministros gana la sección Insumos y la sección Informes; el módulo Requisiciones sale del menú y sus pantallas se absorben"
---

# Menú y registro de pantallas: sección Insumos

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Suministros › Insumos:** Requerimientos, Cotizaciones, Solicitudes de código, Orden de compra y Recepción en bodega (los mismos ids de menú de siempre, movidos y renombrados).
- **Suministros › Informes:** Consolidado por producto, Consolidado por ubicación, Requisiciones y Requisiciones ampliado, con ids nuevos `mnu_sum_info_*` (antes `mnu_req_info_*`).
- **Módulo Requisiciones retirado** del menú y del registro (`req-mod` eliminado). Mis Solicitudes → pestaña Consultar; Aprobación → Requerimientos; Tipo de Compra → eliminada; Tabulaciones → Cotizaciones (WI-038).
- **Crear solicitud:** `mnu_sum_proc_soli_soli` abre Requerimientos; Ctrl+S abre la pestaña «Requerimiento» sin edición pendiente.
- Ctrl+D (Requeridos mi acción) y las demás pantallas del flujo se conservan.

## Supuestos (por confirmar)
- Las secciones heredadas de Suministros (Procesos, Archivo, Configuración, Edición, Ayuda) se dejan debajo de las nuevas: el tablero Menú solo muestra Insumos, Informes, Configuración y Ayuda, pero no indica qué hacer con las opciones heredadas sin pantalla.
- Las rutas con el módulo `req` ya no resuelven; no se agregaron redirecciones.
- `ComparativoPantallaComponent` (antes Tabulaciones) queda sin registro hasta WI-038.

## Verificación
- `ng test`: 409 pruebas en verde; `ng build` sin errores.
- Pruebas: slug-router (Requisiciones ya no es módulo), deep link de Crear solicitud y Ctrl+S.
- Navegador: menú con Insumos expandido y Requerimientos activo.
