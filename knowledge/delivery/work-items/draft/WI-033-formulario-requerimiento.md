---
type: feature
id: WI-033
title: "Pestaña Requerimiento (crear/editar) y modal Listado de atenciones"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.ts"
  - "src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.html"
  - "src/app/modules/sum-mod/services/catalogo.service.ts"
  - "src/app/modules/sum-mod/data/seed.mock.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tableros NuevaSolicitud y NuevaSolicitudModal)"
source_context: "Cuarto WI de RM-014; completa la pantalla Requerimientos iniciada en WI-032."
dependencies:
  - "WI-032"
summary: "El formulario de la pestaña Requerimiento muestra el solicitante en un panel colapsado, busca la atención por Id o cliente con modal de listado y guarda con Cancelar/Guardar"
---

# Pestaña Requerimiento y modal «Listado de atenciones»

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Solicitante:** panel colapsado con el nombre del solicitante y del Jefe del Servicio; al desplegarlo se editan celular y correo. Si falta algún dato aparece «Falta información por ingresar» en rojo.
- **Justificación:** contador `n/500` y límite de 500 caracteres.
- **Atención** (aparece al mencionar «cirugía»): «Buscar por» Id de atención o Cliente (nombre o documento) y «Buscar». Muestra Cliente, Cédula, Tipo de atención, Atención Nº, Fecha de ingreso, Médico y Diagnóstico principal.
- **Modal «Listado de atenciones»** (búsqueda por cliente): Cliente · Tipo de atención · Fecha de ingreso · Médico · Estado, «Total registros encontrados: N», Cancelar / Seleccionar.
- **Pie:** Cancelar / Guardar. Guardar crea el requerimiento en Pendiente y vuelve a la pestaña Consultar con su expediente abierto.
- La búsqueda de insumos con comodín («Cat*7») y la grilla con las columnas reales ya existían y se conservan.

## Supuestos (por confirmar)
- Datos de atenciones de prueba: se agregaron tipo, fecha de ingreso, médico y estado a las atenciones simuladas (y una atención más de la misma cliente).
- No existe el botón «Agregar insumo»: la grilla sigue agregando filas como antes.
- El Id de atención no existente solo avisa; no bloquea el guardado salvo la validación vigente del número.

## Verificación
- `ng test`: 404 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: panel colapsado, búsqueda por Id y por cliente (modal, total, seleccionar), atención inexistente, contador y retorno a Consultar.
- Navegador (rol Solicitante): formulario con panel colapsado y atención cargada.
