---
type: feature
id: WI-013
title: Atajos de teclado y comandos (reimplementación con @tanstack/angular-hotkeys)
knowledge_level: K2
status: completed
phase: now
initiative: RM-011
domains:
  - sum-mod
  - req-mod
code:
  - src/app/core/atajos/**
  - src/app/app.config.ts
  - src/app/core/shell/components/app-shell/app-shell.component.ts
  - src/app/core/shell/components/app-shell/app-shell.component.html
  - src/app/core/shell/components/menu-node/menu-node.component.ts
  - src/app/modules/sum-mod/sum-mod.registry.ts
  - src/app/modules/adm-mod/adm-mod.registry.ts
  - >-
    src/app/modules/sum-mod/pages/despacho-recepcion/despacho-recepcion.component.ts
  - >-
    src/app/modules/sum-mod/pages/informes-requisiciones/informes-requisiciones.component.ts
  - >-
    src/app/modules/sum-mod/pages/solicitudes-devueltas/solicitudes-devueltas.component.ts
  - src/app/modules/sum-mod/pages/tipo-compra/tipo-compra.component.ts
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones-base.ts
  - src/app/modules/sum-mod/shared/bandeja/bandeja-base.ts
  - src/index.html
  - public/manifest.webmanifest
  - public/icons/**
created_at: 2026-12-01T00:00:00.000Z
source: user
source_title: >-
  Reimplementar atajos y comandos para el piloto (referencia:
  knowledge/sources/Rev Comandos/RevComandos.md)
source_context: >-
  Solicitud del usuario tras el cierre de WI-001..012. Revierte parcialmente
  D-009 (sin atajos/comandos); requiere aprobación de Q-032 para tocar el shell.
dependencies:
  - WI-010
summary: >-
  Recuperar los atajos y comandos del mockup anterior y del legado de
  Suministros para el acceso directo a las pantallas del piloto
completed_at: '2026-12-11'
telemetry_work_item_id: 6533b262-e592-4157-b550-b8e3a96f75b4
---

# Atajos de teclado y comandos (reimplementación)

> Type: feature · Level: K2 · Estado: draft (propuesto para refinamiento; **no aprobado como Ready**)

## Source

- Fuente funcional: `knowledge/sources/Rev Comandos/RevComandos.md` (mockup anterior con MDI y capturas del legado de Suministros).
- Decisiones que se enmiendan: **D-009** ("sin MDI ni comandos/atajos") pasa a "sin MDI, **con** atajos y comandos" para el piloto; **Q-032** (modificar `core/shell`) requiere aprobación explícita.

## Objetivo / Problem

El piloto debe permitir el acceso directo por teclado a las pantallas de Suministros, como en el legado y como se había demostrado en el mockup anterior (Admisiones, División Política). La base actual (`sum_proto`) retiró `core/mdi`, `core/commands`, el catálogo de atajos y `provideHotkeys`; solo quedan la dependencia `@tanstack/angular-hotkeys`, el campo `MenuItem.shortcut` y el estilo `.leaf-shortcut`, sin ningún registro de teclas.

## Context

- Mockup anterior: tres niveles de atajos con prioridad y ámbito (transversal, módulo activo, ventana activa), catálogo con `F1` (cierra con `F1`/`Esc`), botón «F1 Atajos» en el encabezado, atajo visible en el menú, en el buscador `(Ctrl+B)` y en los botones («Nueva atención (Alt+N)»).
- La librería ya instalada ofrece `provideHotkeys`, `injectHotkey(s)`, secuencias, `injectHotkeyHint` y `injectHotkeyRegistrations` (base del catálogo).
- Punto de integración: `AppShellComponent.openFormById(id, title)` ya abre cualquier pantalla de `APP_FORMS` y actualiza la URL.
- Estado de trabajo ya compartido en servicios *root* (`RequerimientoContextService`): permite abrir una pantalla con un filtro preaplicado.

### Inventario de atajos a recuperar

**Transversales (mockup anterior)**

| Atajo | Comando | En el piloto |
|---|---|---|
| `Ctrl+B` | Búsqueda global | Sí: enfoca el buscador del encabezado |
| `F5` | Actualizar la vista activa (reemplaza el refresco del navegador) | Sí: dispara la acción Actualizar de la pantalla activa |
| `F1` | Catálogo de atajos (cierra con `F1`/`Esc`) | Sí |
| `Alt+W` | Cerrar ventana MDI activa | No: sin MDI; `Esc` cierra el drawer o modal activo |
| `Alt+T` | Siguiente ventana MDI | No: sin MDI |

**Módulo Suministros (legado, menú Procesos)**

| Atajo | Opción legada | Pantalla del prototipo |
|---|---|---|
| `Ctrl+S` | Solicitudes › Crear solicitud | `mnu_sum_proc_soli_soli` |
| `Ctrl+D` | Solicitudes › Solicitudes Pendientes | `mnu_sum_proc_soli_cons_soli` con el filtro «Pendientes de mi acción» activo |
| `Ctrl+O` | Compras › Orden de compra | `mnu_sum_proc_comp_orde` |
| `Ctrl+T` (PWA) / `Alt+T` (pestaña) | Inventarios › Transacciones de inventario | `mnu_sum_proc_inve_tran` — `Ctrl+T` solo en la aplicación instalada (ver Open Questions) |
| `Ctrl+F` | Inventarios › Inventario físico | Sin pantalla en el prototipo: no se registra |
| `Ctrl+E` | Inventarios › Impresión de etiquetas | Sin pantalla en el prototipo: no se registra |

El menú **Informes** del legado no tiene atajos. `Ctrl+E` se repite entre módulos (Impresión de etiquetas en Suministros, Atención del Paciente en Admisiones): el **ámbito por módulo activo** lo resuelve.

**Otros módulos (mockup anterior, paridad)**

| Módulo | Atajos |
|---|---|
| Admisiones | `Ctrl+E` Atención del Paciente, `Ctrl+I` Citas (hoy solo existen como texto en `menu-data.ts`), `Alt+N` Nueva atención |
| Administración de Aplicación | `Alt+N` Nuevo país/departamento (según la selección), `Ctrl+E` Eliminar, `Ctrl+G` Guardar registro |

## Scope

El WI se ejecuta en **una rama y varias fases con un commit por fase**; cada fase deja la aplicación funcionando y con tests verdes.

1. **Infraestructura**: `provideHotkeys` en `app.config.ts`; `core/atajos` con el registro de comandos (id, tecla, ámbito, prioridad, descripción, acción) y un servicio que los activa según el módulo y la pantalla activos; integración mínima en `AppShellComponent` (inyectar el servicio y pasarle `openFormById` y el módulo/pantalla activos).
2. **Catálogo `F1` y señalización**: modal «Atajos de teclado y comandos» agrupado por nivel (transversales, módulo activo, ventana activa), botón «F1 Atajos» en el encabezado, atajo visible en el menú (`MenuItem.shortcut` completado al cargar, sin editar el `menu-data.ts` de ~4.000 líneas), en el buscador y en los botones.
3. **Transversales**: `Ctrl+B`, `F5` (cada pantalla registra su acción Actualizar), `F1`, `Esc`.
4. **Acceso directo a pantallas**: `Ctrl+S`, `Ctrl+D`, `Ctrl+O` y Transacciones (`Ctrl+T` en PWA, `Alt+T` en pestaña) en Suministros; `Ctrl+E`/`Ctrl+I` en Admisiones. Incluye volver la aplicación **instalable** (manifest `display: standalone`, iconos, `theme-color`).
5. **Contextuales** (fase final, ver Corte): atajos de acción por pantalla de Suministros con su texto en el botón (guardar/enviar, aprobar/rechazar, despachar, recibir, emitir OC…), `Enter`/`Esc` en modales y los de Administración de Aplicación.

**Corte entregable:** las fases 1 a 4 forman un incremento completo («acceso directo a las ventanas»); la fase 5 puede entregarse en el mismo PR o en uno posterior sin cambiar el WI.

## Estado de implementación (2026-12-01)

- **Hecho (fases 1 a 4):** infraestructura (`core/atajos`, `provideHotkeys`, integración mínima en el shell), catálogo `F1` y botón «F1 Atajos», señalización en menú y buscador, transversales (`Ctrl+B`, `F5`, `F1`, `Esc`), acceso a pantallas (`Ctrl+S`, `Ctrl+D`, `Ctrl+O`, Transacciones con `Ctrl+T`/`Alt+T`, `Ctrl+E`/`Ctrl+I` en Admisiones) y PWA instalable. `F5` está conectado a las 6 pantallas que ya tenían botón Actualizar (se añadieron al `code:`).
- **Pendiente (fase 5):** atajos de acción por pantalla (guardar, enviar, aprobar, despachar…), `Enter`/`Esc` en modales y los de Administración de Aplicación. El mecanismo (`registrarComandos`) ya existe.
- **Pendiente de verificar:** que `Ctrl+T` llegue a la página en la ventana de la PWA instalada (Chrome y Edge).

## Out of scope

- Ventanas MDI, `Alt+W` y `Alt+T` (la base sigue siendo de pantalla única).
- Navegación programática general entre pantallas (Q-032): los atajos solo abren la pantalla del atajo mediante `openFormById`; el mensaje guía de WI-010 sigue siendo informativo.
- `Ctrl+F` Inventario físico y `Ctrl+E` Impresión de etiquetas del legado (sin pantalla en el prototipo).
- Atajos configurables por el usuario y grabación de teclas (`injectHotkeyRecorder`).
- Backend, HTTP o escritura en la BD legado (D-002, RISK-001).

## Acceptance Criteria

- [ ] `F1` abre el catálogo, agrupado en transversales, módulo activo y ventana activa; se cierra con `F1`/`Esc`; el botón «F1 Atajos» hace lo mismo.
- [ ] El catálogo muestra solo los atajos vigentes: al cambiar de módulo o de pantalla se ocultan y deshabilitan los que no aplican.
- [ ] `Ctrl+S`, `Ctrl+D` y `Ctrl+O` abren Crear solicitud, Consulta de solicitudes con «Pendientes de mi acción» activo y Orden de compra, sin recargar la página y con la URL sincronizada; Transacciones de inventario abre con `Ctrl+T` en la aplicación instalada y con `Alt+T` en una pestaña.
- [ ] La aplicación es instalable (manifest válido) y el menú/catálogo muestran la tecla vigente según el modo (instalada o pestaña).
- [ ] `Ctrl+B` enfoca el buscador; `F5` ejecuta Actualizar de la pantalla activa y **no** recarga el navegador.
- [ ] Los atajos se ignoran mientras se escribe en un campo y mientras hay un modal abierto (salvo `Esc`/`Enter` del propio modal).
- [ ] Los atajos aparecen en el menú, en el buscador y en los botones que los tienen.
- [ ] Los atajos de Admisiones (`Ctrl+E`, `Ctrl+I`) funcionan y los de Suministros con la misma tecla no se disparan en ese módulo (ámbito por módulo).
- [ ] La enmienda de D-009 y las referencias a «sin atajos» quedan actualizadas en `knowledge/` y en el README.

## Validation

Vitest con eventos de teclado sobre el servicio y el catálogo; recorrido en Chrome y Edge para comprobar qué atajos del navegador se pueden cancelar (`preventDefault`) y cuáles no.

## Open Questions

- [resolved 2026-12-01] **Q-032**: aprobada por Daniel (FCV) para este WI: cambio mínimo en `AppShellComponent` y `app.config.ts`.
- [resolved 2026-12-01, a verificar] **`Ctrl+T` (Transacciones de inventario)**: decisión de Daniel: usar `Ctrl+T` mediante **PWA**. `Ctrl+T` es un atajo reservado del navegador (nueva pestaña) que una página normal no puede interceptar; `Ctrl+S`, `Ctrl+D`, `Ctrl+O` sí. Implementación: la app se vuelve instalable (manifest con `display: standalone`) y `Ctrl+T` se registra **solo cuando se ejecuta como aplicación instalada**; en una pestaña normal el mismo comando responde a `Alt+T` (libre al no haber MDI) y el menú/catálogo muestran la tecla vigente. **Pendiente verificar en Chrome y Edge instalados** que la ventana de la PWA entrega `Ctrl+T` a la página; si no, queda `Alt+T` como única tecla.
- [open] ¿Se registran atajos para las pantallas de Suministros que no tienen atajo en el legado (Aprobar solicitud, Visto bueno, Cotizaciones, Actualiza productos)? Propuesta: no inventarlos salvo petición expresa.
- [open] ¿Entran las opciones de Requisiciones (`mnu_req_*`)? Propuesta: sí, heredan los atajos de las pantallas que reutilizan.
- [open] ¿La fase 5 (contextuales) forma parte del piloto?

## Ownership (propuesto; pendiente de confirmación humana antes de `kaddo ready`)

| Glob | Justificación |
|---|---|
| `core/atajos/**` | Registro, servicio de ámbitos, catálogo `F1` y botón del encabezado (nuevo). |
| `app.config.ts` | `provideHotkeys`. |
| `core/shell/components/app-shell/app-shell.component.ts`, `.html` | Integración mínima (Q-032). Se declaran solo esos dos archivos. |
| `core/shell/components/menu-node/menu-node.component.ts` | Mostrar el atajo del menú si hace falta ajustar el render actual. |
| `modules/sum-mod/sum-mod.registry.ts`, `modules/adm-mod/adm-mod.registry.ts` | Declarar los atajos de cada módulo junto a su registro de pantallas. |

La fase 5 añadirá pantallas concretas (`sum-mod/pages/**`, `apl-mod/pages/**`) y sus specs; **se declararán al refinar esa fase** para no abrir globs amplios desde el inicio.

**Solapamientos:** `app-shell.component.*` y los registros de módulos son archivos calientes; no hay otros WI abiertos sobre ellos. Si se hace la fase 5 en un PR aparte, se declara en el `code:` en ese momento.

## Evidencia esperada

- Specs Vitest de registro, ámbitos y catálogo.
- Verificación en Chrome y Edge de los atajos del navegador cancelables.

## Definition of Done

- [ ] `ng build` y `ng test` pasan.
- [ ] Acceptance Criteria verificados con evidencia (tests + verificación visual en navegador).
- [ ] D-009 enmendada y documentos actualizados (README, `ui-process-mapping`, `prototype-scope`, `angular-ui-inventory`).
- [ ] Ownership (`code:`) revisado y confirmado antes de `kaddo ready`.
- [ ] `kaddo guard` sin avisos relevantes.
- [ ] Aprendizajes registrados en la sección Learning.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 4 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: draft hotkeys and commands work item; add hotkeys, shortcut catalog and screen access commands; make app installable and show all shortcuts in catalog; record D-010 and update work item status. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
