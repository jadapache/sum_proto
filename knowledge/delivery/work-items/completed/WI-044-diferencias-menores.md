---
type: fix
id: WI-044
title: Diferencias menores de la verificación visual
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/core/shell/menu-data.ts
  - src/app/modules/sum-mod/services/informes-requisiciones.service.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.css
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - >-
    src/app/modules/sum-mod/shared/expediente/validacion-planeacion.component.spec.ts
  - src/app/modules/sum-mod/shared/expediente/validacion-planeacion.component.ts
  - src/app/modules/sum-mod/data/seed.mock.ts
  - >-
    src/app/modules/sum-mod/pages/requerimientos/consultar-requerimientos.component.ts
  - >-
    src/app/modules/sum-mod/pages/solicitudes-codigo/solicitudes-codigo.component.ts
  - src/app/modules/sum-mod/components/selector-rol.component.spec.ts
  - src/app/modules/sum-mod/services/usuario.service.spec.ts
  - src/app/modules/sum-mod/services/usuario.service.ts
  - src/app/modules/sum-mod/data/proveedores.mock.ts
  - src/app/modules/sum-mod/models/cotizacion.model.ts
  - src/app/modules/sum-mod/services/cotizacion.service.ts
dependencies:
  - WI-042
  - WI-043
summary: >-
  Alinear con los tableros las diferencias menores detectadas tras la
  verificación visual (informes, grilla de insumos, filtros, homólogos,
  proveedores, selector de rol)
created_at: 2026-12-09T00:00:00.000Z
source: user
source_title: Verificación visual WI-042 §6
completed_at: '2026-12-11'
telemetry_work_item_id: 768ccdad-0f1e-4fe4-b236-e90b9fdc6fea
---

# Diferencias menores de la verificación visual

> Type: fix · Level: K1 · Estado: completed

## Alcance
Correcciones de UI posteriores a la verificación visual de WI-042/WI-043, registradas en `knowledge/delivery/verification-results-wi-042.md` §6:
- **D-19:** informes renombrados a «Informe de requerimientos» y «Informe de requerimientos ampliado»; el buscador ya no repite «Requerimientos».
- **N-04:** los títulos de la grilla de insumos no parten palabras; «Cantidad» y «Presentación» no se enciman.
- **N-05:** Cotizaciones abre con el período «Últimos 30 días».
- **N-06:** se mantiene «1 de 1» en soportes (decisión del usuario: cada oferta tiene un soporte).
- **Listado de atenciones:** coincide con el tablero; se agregaron a la demo las atenciones del tablero.
- **Homólogos:** la lista se dibuja sobre la tabla, abre hacia el espacio libre y se cierra al desplazar; solo ofrece homólogos registrados.
- **Agregar proveedores:** categorías y fechas de última cotización alineadas con el tablero.
- **Separación de cards:** Requerimientos y Solicitudes de código vuelven a tener 16 px entre cards (selector `:host`).
- **Selector de rol:** un solo «Usuario Aux. Compras 1»; los auxiliares 2 y 3 solo aparecen en el modal de asignación. «Tablas Básicas» se mantiene.

## Fuera de alcance
- Aprobación de la OC por SMMLV: queda sin efecto por decisión del usuario.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #45 (fix/wi-044-diferencias-menores).
- **Commits (8):**
  - `05b641e` 2026-12-09 fix(wi-044): rename the requirements reports to informe de requerimientos
  - `c83ba16` 2026-12-09 fix(wi-044): default the quotations period to the last 30 days
  - `cbce28f` 2026-12-09 fix(wi-044): keep the supplies grid headers from breaking words
  - `6fe50b0` 2026-12-09 fix(wi-044): keep the homologue list visible over the scrolling table
  - `6a5dd81` 2026-12-09 fix(wi-044): add the board attentions and restore card spacing
  - `5ceff3c` 2026-12-09 fix(wi-044): show a single purchasing assistant in the role selector
  - `d1453a4` 2026-12-09 fix(wi-044): align the add suppliers modal data with the board
  - `4621b96` 2026-12-09 docs(wi-044): record the minor differences results
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 8 commit(s) entre 2026-12-09 y 2026-12-09. Entregado: rename the requirements reports to informe de requerimientos; default the quotations period to the last 30 days; keep the supplies grid headers from breaking words; keep the homologue list visible over the scrolling table; add the board attentions and restore card spacing; show a single purchasing assistant in the role selector; y 2 más. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
