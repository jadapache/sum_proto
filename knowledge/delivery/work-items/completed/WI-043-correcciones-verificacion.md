---
type: fix
id: WI-043
title: Correcciones de la verificación visual del rediseño
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/core/shell/menu-data.ts
  - src/app/core/shell/models/menu.model.ts
  - src/app/modules/sum-mod/data/casos-demo.mock.ts
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/shared/grilla/grilla.component.ts
  - src/app/modules/sum-mod/shared/asignacion/asignar-modal.component.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html
  - >-
    src/app/modules/sum-mod/pages/cotizaciones/ofertas/registrar-oferta-modal.component.ts
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.ts
  - src/app/modules/sum-mod/services/orden-compra.service.ts
  - src/app/modules/sum-mod/services/envio-oc.service.ts
created_at: 2026-12-09T00:00:00.000Z
source: user
source_title: Defectos de la verificación visual (verification-results-wi-042.md)
source_context: >-
  Corrige los defectos D-01…D-18 que salieron al comparar el prototipo con los
  tableros; D-19 se reporta sin corregir.
dependencies:
  - WI-042
summary: >-
  Usuarios Aux. Compras 1/2/3, menú reducido, grilla y modales como el tablero,
  formulario de requerimiento, cotizaciones sin pestaña de ofertas y OC con o
  sin requerimiento
completed_at: '2026-12-11'
telemetry_work_item_id: 11431358-2b8e-44d9-a8d0-452c9500f53d
---

# Correcciones de la verificación visual del rediseño

> Type: fix · Level: K1 · Estado: draft

## Alcance
- **Usuarios:** se retira el «Auxiliar de Compras» genérico; los auxiliares son Usuario Aux. Compras 1/2/3 (`compras`, `compras2`, `compras3`) con 6/9/4 en gestión. El 4 y la OC 12 pasan a Aux. Compras 3.
- **D-01:** el menú de Suministros muestra solo Insumos, Informes, Configuración y Ayuda. Las formas sin entrada visible quedan ocultas (`oculto`) para que sus slugs sigan resolviendo.
- **D-02/D-03/D-05/D-06:** ↑ en Prioridad por defecto; filtro de Estado con 9 estados; barra de selección encima de la tarjeta (mensaje a la izquierda y botones a la derecha); el Firmante es el usuario de la sesión · rol.
- **D-04:** los requerimientos de relleno (23–34) son Bajo y tienen fechas 2026-12-05/07, así que quedan detrás de los casos del tablero. El 35 se retiró y la numeración sigue en 35.
- **D-08:** modal de asignación con el padding y el radio del tablero; fecha `AAAA-MM-DD`.
- **D-09…D-12:** prioridades Crítico/Alto/Medio/Bajo; card «Insumos solicitados» con «Agregar insumo» y búsqueda tipo *like*; Jefe del Servicio real y «Falta información por ingresar» en rojo; textos de etiquetas corregidos; modal «Listado de atenciones» con el estilo del tablero.
- **D-14/D-15:** botón «Actualizar» en Cotizaciones; las fechas vencidas se muestran en rojo `#b91c1c`.
- **D-16/D-17:** se retiran el selector y «Ofertas recibidas». El comparativo siempre muestra los proveedores con oferta. Las ofertas se registran desde la acción de la fila, con un modal. Adjudicar en cotización cierra antes la recepción de ofertas. El modal «Agregar proveedores» toma el estilo del tablero.
- **D-18 (OC):** se siembra el 15, listo para OC (catéter `INS-004412` × 10 adjudicado a Insumos Médicos Andinos a $ 257.040 con IVA). Al emitirlo choca con la OC 12. Desde el menú, «Orden de compra» permite una OC sin requerimiento («Sin solicitud») o elegir un requerimiento pendiente. La duplicidad bloquea en los dos casos.
- La marca de siembra pasa a `sum.demo.casos.v2`, de modo que los navegadores vuelven a sembrar.

## D-13
Ver commit de D-13 (expediente; lo trabajó otro agente en paralelo).

## D-19
No se corrigió. Queda reportado.

## Supuestos (por confirmar)
- Se usó el Id 15 para el caso de OC porque el 16 debe seguir en cotización (Mis asignadas).
- Registrar ofertas desde la acción de la fila con un modal no está en los tableros.
- Textos nuevos que no están en los tableros: «Ingresa la fecha como AAAA-MM-DD.», «Registrar oferta», «Completa los campos marcados en rojo.», «Oferta de X registrada.», «Sin resultados.», «Sin solicitud», «Completa los datos de la orden de compra.»
- La OC independiente se envía sin expediente y no cambia el estado de ningún requerimiento; usa IVA del 19 % y «Crédito 30 días» por defecto.
- Solo Cirugía tiene un Jefe del Servicio definido (Dr. Carlos Mejía).

## Verificación
- `ng test`: 56 archivos y 459 pruebas en verde. `ng build` sin errores.
- Pruebas nuevas o ajustadas: selector de rol, usuarios, asignación con los 3 auxiliares, menú (slug-router), prioridades del formulario, vencidas en rojo, comparativo y registro de ofertas, OC con y sin requerimiento, y casos de demo (15 y D-04).
- No se pudo verificar en el navegador: la pestaña no respondió.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #44 (feat/wi-043-correcciones-verificacion).
- **Commits (6):**
  - `4949828` 2026-12-09 fix(wi-043): align the requirement panel with the Detalle board
  - `1662dc3` 2026-12-09 feat(wi-043): allow creating purchase orders without a requirement
  - `255a4db` 2026-12-09 fix(wi-043): fix the visual check defects in menu, grid, form, assignment and quotations
  - `2613e2c` 2026-12-09 docs(wi-043): add the work item and update the demo script
  - `c72a0c8` 2026-12-09 fix(wi-043): keep modals above the side menu and fix spacing found in the browser check
  - `f6d8e82` 2026-12-09 docs(wi-043): record the second visual check
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 6 commit(s) entre 2026-12-09 y 2026-12-09. Entregado: align the requirement panel with the Detalle board; allow creating purchase orders without a requirement; fix the visual check defects in menu, grid, form, assignment and quotations; add the work item and update the demo script; keep modals above the side menu and fix spacing found in the browser check; record the second visual check. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
