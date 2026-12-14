---
type: feat
id: WI-048
title: 'Ajustes de UI y funcionales: expediente, orden de compra y etapa En Aprobación'
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/data/seed.mock.ts
  - src/app/modules/sum-mod/domain/guia-etapa.spec.ts
  - src/app/modules/sum-mod/domain/guia-etapa.ts
  - src/app/modules/sum-mod/domain/pdf-oc.spec.ts
  - src/app/modules/sum-mod/domain/pdf-oc.ts
  - src/app/modules/sum-mod/models/enums.ts
  - src/app/modules/sum-mod/models/orden-compra.model.ts
  - src/app/modules/sum-mod/models/solicitud-codigo.model.ts
  - src/app/modules/sum-mod/pages/cotizaciones/cotizacion-requerimiento.component.ts
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.component.spec.ts
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.spec.ts
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.html
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.spec.ts
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.component.ts
  - src/app/modules/sum-mod/pages/orden-compra/orden-compra.css
  - src/app/modules/sum-mod/services/catalogacion.service.spec.ts
  - src/app/modules/sum-mod/services/envio-oc.service.ts
  - src/app/modules/sum-mod/services/orden-compra.service.spec.ts
  - src/app/modules/sum-mod/services/orden-compra.service.ts
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.spec.ts
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.ts
  - src/app/shared/ui/barra-filtros/filtro-accion.component.ts
  - src/app/shared/ui/input-moneda/input-moneda.directive.spec.ts
  - src/app/shared/ui/input-moneda/input-moneda.directive.ts
  - src/app/shared/utils/formato.ts
dependencies:
  - WI-047
summary: >-
  Botón de expediente en Cotización, OC editable con ubicación de entrega en el PDF, etapa «En Aprobación»,
  nuevos textos guía, tipo «Activo Fijo-Bien Devolutivo» y contador del filtro en rojo
created_at: 2026-12-14T00:00:00.000Z
source: user
source_title: Ajustes para el uso correcto del toolkit Kaddo
completed_at: '2026-12-14'
---

# Ajustes de UI y funcionales

> Type: feat · Level: K1 · Estado: completed

## Alcance
- **Cotización:** botón «Ver expediente» en la cabecera del espacio del requerimiento (muestra los insumos solicitados).
- **Orden de compra (desde solicitud):** se edita la cantidad y se agregan o quitan insumos mientras la OC está en borrador (agregar exige valor unitario; el descuento de la adjudicación se conserva como factor). Un borrador editado ya no se regenera al cambiar de sede.
- **Ubicación de entrega:** dropdown (catálogo de ubicaciones, por defecto la del servicio solicitante) al generar la OC; se guarda en la OC y sale en la NOTA del PDF.
- **Formulario de requerimiento:** «Bien devolutivo» pasa a «Activo Fijo-Bien Devolutivo» en «Tipo producto» (no cambia la lista de solicitud de código).
- **Contador del filtro de acción** (`filtro-accion-contador`) en rojo.
- **Expediente:** nueva etapa «En Aprobación» entre «Solicitado» y «En Revisión» (estado Pendiente); su guía exige las tres firmas. Textos guía de todos los estados reemplazados por los validados por el usuario.

## Decisiones
- Pendiente → «En Aprobación»; Devuelto y Rechazado quedan en «Solicitado».
- La edición de la OC es directa (sin flujo de aprobación adicional).

## Verificación
`ng test`: 67 archivos, 519 pruebas en verde; `ng build` sin errores. Verificación visual hecha por el usuario el 2026-12-14.

## Cierre

- **Estado:** completed (2026-12-14).
- **Rama / PR:** feat/wi-048-ajustes-uso-kaddo · #52.
- **Commits (9):** 039e5c2, 897d719, 6e11fd4, efca8ee, 565e8c0, b089626, fd4e957, 64dcc3b, 8eaf44e (todos `feat(wi-048)` salvo el `docs` del WI).
- **Conocimiento actualizado:** D-019 en `decisions-log.md`, estados y etapas en `rules-and-states.md`, `test-traceability.md` y `roadmap.md`.
- **Pendiente fuera del repo:** `kaddo scan` y `kaddo context` (el CLI no está instalado en este entorno).

## Learning

- Un cambio de comportamiento compartido (el borrador de OC se regeneraba al cambiar de sede) se descubrió al permitir edición de líneas: revisar efectos secundarios de `emitir` antes de agregar edición a un borrador.
- Insertar una etapa en la línea del expediente rompe pruebas que cuentan etapas; se actualizaron junto con el mapeo estado → etapa.
- Los campos de monto comparten la directiva `InputMonedaDirective` y la constante `SIMBOLO_MONEDA`, punto único para mapear la moneda predeterminada de «Administración de Aplicación».
- El símbolo de moneda quedó como constante única; falta una función por moneda cuando exista el catálogo.
