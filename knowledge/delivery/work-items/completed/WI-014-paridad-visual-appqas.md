---
type: feature
id: WI-014
title: Paridad visual con la app real (appqas) y combobox de rol
knowledge_level: K1
status: completed
phase: now
initiative: RM-011
domains:
  - sum-mod
code:
  - src/styles.css
  - src/index.html
  - src/app/core/shell/components/app-shell/**
  - src/app/core/shell/components/menu-usuario/**
  - src/app/core/shell/components/menu-node/menu-node.component.ts
  - src/app/shared/components/filtros/**
  - src/app/modules/sum-mod/shared/bandeja/**
  - src/app/modules/sum-mod/shared/lista/**
  - src/app/modules/sum-mod/shared/aprobaciones/**
  - src/app/modules/sum-mod/pages/aprobaciones/aprobaciones.variantes.ts
  - src/app/modules/sum-mod/pages/informes-requisiciones/**
  - src/app/modules/sum-mod/pages/solicitudes-devueltas/**
  - src/app/modules/sum-mod/pages/tipo-compra/**
  - >-
    src/app/modules/sum-mod/pages/cotizaciones/validacion-tecnica/validacion-tecnica-tab.component.ts
  - >-
    src/app/modules/sum-mod/pages/despacho-recepcion/recepcion/recepcion-tab.component.ts
  - >-
    src/app/modules/sum-mod/pages/despacho-recepcion/despacho-recepcion.component.*
  - src/app/modules/sum-mod/pages/consulta-solicitudes/**
  - src/app/modules/sum-mod/pages/mis-solicitudes/mis-solicitudes.component.ts
  - src/app/core/shell/form-registry.ts
  - src/app/core/shell/components/menu-node/menu-node.component.spec.ts
  - src/app/core/shell/services/slug-router.ts
  - src/app/core/shell/services/slug-router.spec.ts
  - src/app/app.routes.ts
  - src/app/app.routes.server.ts
  - src/app/modules/sum-mod/components/selector-rol.component.ts
  - src/app/modules/sum-mod/components/selector-rol.component.spec.ts
  - src/app/modules/sum-mod/shared/estilos/pantalla.css
  - src/app/modules/sum-mod/shared/bandeja/bandeja.component.css
  - src/app/modules/sum-mod/shared/aprobaciones/aprobaciones.component.css
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.css
  - src/app/modules/sum-mod/pages/crear-solicitud/crear-solicitud.component.css
  - src/app/modules/sum-mod/pages/cotizaciones/cotizaciones.css
created_at: 2026-12-01T00:00:00.000Z
source: user
source_title: >-
  Validar la UI real (appqas) y dejar el mockup igual; menú de usuario con
  combobox de rol
source_context: >-
  El mockup se basó en la app real del proyecto de migración. Rama aparte,
  apilada sobre WI-013 (conserva el botón F1).
dependencies:
  - WI-013
summary: >-
  Igualar el shell y las pantallas de Suministros a la UI de appqas y reemplazar
  el selector de rol por un combobox en el menú del usuario
completed_at: '2026-12-11'
telemetry_work_item_id: ba151c4b-499f-4e29-8e97-194d9c37a502
---

# Paridad visual con la app real y combobox de rol

> Type: feature · Level: K1 · Estado: draft

## Contexto
La app real (`appqas`) se validó en el navegador (Admisiones: Impresión de Manilla y Gestión de Citas, y el menú del usuario). Solo se compara la UI; la app real no tiene atajos ni vistas de Suministros.

## Alcance
- **Tokens**: Poppins, azul `#226cb6`, riel `#042d58`, radios 12/16/20, borde `#dee1e4`, sombra sm (`styles.css`).
- **Shell**: riel de 64 px con el logo arriba; panel del módulo de 240 px con el nombre del módulo; encabezado de 56 px con buscador centrado de 460 px; panel que se desliza al colapsar y contenido que se ensancha.
- **Botón colapsar/ampliar**: fijo en el encabezado (siempre visible) y `F1 Atajos` a su derecha.
- **Menú del usuario**: panel de 320 px (usuario, sesión activa, sede actual, cuenta). «Cambiar de sede» se reemplaza por un **combobox de rol** (lista con iniciales, nombre y actor; teclado: flechas, Enter y Esc).
- **Combobox de rol con confirmación**: como «Cambiar de sede» de appqas, elegir un rol lo deja pendiente y se aplica con **Cambiarse**; **Cancelar** lo descarta.
- **Opción activa del menú**: la pantalla abierta se resalta y sus grupos quedan abiertos; persiste al colapsar y ampliar el panel.
- **Ruta ordenada por módulo**: `/{módulo}/{grupo}/{pantalla}` (ej. `/sum/procesos/solicitudes`), como `/adm/procesos/impresion-manilla`; los enlaces antiguos de 2 segmentos siguen funcionando.
- **Filtros y resultados (patrón de Citas de appqas)**: `app-panel-filtros` (tarjeta plegable «Filtros de búsqueda», rejilla de 3 columnas, campos con etiqueta arriba y pie de ayuda/contador, **Limpiar filtros** + **Buscar …**, Enter busca) y `app-tarjeta-resultados` (conteo, pista, estado vacío con ícono, «Mostrando a–b de n» y paginación 10/20/50/100). Los filtros se editan en un borrador y se aplican al buscar. Se usa en Consulta de solicitudes, Mis Solicitudes, Informes de Requisiciones, Aprobaciones (todas las variantes), Solicitudes devueltas, Tipo de compra y Despacho (filtros comunes de `VistaLista`: REQ-ID o insumo y fechas de registro).
- **Campo de fecha propio** (`app-campo-fecha`, réplica del `sahi-date` de appqas validada en el navegador): texto `aaaa-mm-dd` con chevron y botón de limpiar; calendario con semana desde domingo, título que pasa de días a meses y a años (década), flechas por mes/año/década, «Hoy» que elige el día actual, 5 o 6 semanas según el mes. Valida fechas reales. Se usa en filtros y en los formularios de Recepción (vencimiento) y Validación técnica (vigencia INVIMA).
- **Paginación** en todas las listas y reportes (10/20/50/100 por página, «Mostrando a–b de n»).
- **Sin ventana comodín**: se retiró la pantalla genérica de relleno (`getOrCreateForm`). Una opción del menú sin componente registrado se muestra con texto tenue e inhabilitada (menú y resultados del buscador) y no abre nada; un **grupo** cuyos descendientes no tienen ninguna pantalla también se ve tenue (pero se puede abrir) para distinguir las opciones reales del módulo. El menú no usa fondos grises: se quitó el del grupo abierto. Un enlace directo a una opción sin pantalla cae en el inicio.
- **Suministros**: `pantalla.css` y los CSS de bandeja, aprobaciones, expediente, crear solicitud y cotizaciones con los tokens reales (inputs/botones 12 px, tarjetas 20 px, botón primario relleno).

## Fuera de alcance
- Módulos Admisiones, Aplicación y Contratos (ya tienen estilos propios).
- Funcionalidad de «Ver mi cuenta», «Preferencias», «Cambiar contraseña» y «Cerrar sesión» (botones inertes).

## Criterios de aceptación
- [x] El menú del usuario abre un panel con el combobox de rol y cambiar de rol actualiza el actor actual.
- [x] El combobox se maneja con teclado y se cierra con Esc o clic fuera.
- [x] El botón de colapsar/ampliar nunca se oculta; F1 queda a su derecha.
- [x] Colapsar desliza el panel y el contenido ocupa todo el ancho (como appqas).
- [x] Cambiarse aplica el rol y Cancelar lo descarta.
- [x] La opción activa del menú se mantiene al colapsar y ampliar.
- [x] La URL queda ordenada por módulo (`/sum/procesos/…`).
- [x] Los filtros de Solicitudes se aplican con Buscar o Enter; Limpiar los reinicia; el panel se pliega.
- [x] El campo de fecha propio replica el calendario de appqas (días, meses, años, Hoy) y valida fechas reales.
- [x] Los formularios de Recepción y Validación técnica usan el mismo campo de fecha.
- [x] Todas las listas de Suministros tienen panel de filtros, tarjeta de resultados y paginación.
- [x] Las opciones sin pantalla y los grupos sin ninguna opción con pantalla aparecen tenues; las primeras no abren ventana genérica.
- [x] 313 tests pasan y `ng build` compila.

## Estado de implementación
Implementado en la rama `feat/wi-014-paridad-visual-appqas` (apilada sobre `docs/wi-013-atajos-comandos`). Pendiente: revisar pantallas restantes de Suministros frente a la app real de Suministros frente a la app real y el aviso de presupuesto de CSS del shell.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #14 (feat/wi-014-paridad-visual-appqas).
- **Commits (5):**
  - `25110e8` 2026-12-01 feat(wi-014): align shell and suministros ui with appqas and add role combobox
  - `345c1e3` 2026-12-01 feat(wi-014): reuse appqas filter panel and results card in solicitudes
  - `628953f` 2026-12-01 feat(wi-014): extend filter panel, date field and pagination to suministros lists
  - `75d21c1` 2026-12-01 feat(wi-014): match appqas calendar and use date field in forms
  - `49a4fa1` 2026-12-01 feat(wi-014): dim menu options and groups without a screen instead of a generic window
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 5 commit(s) entre 2026-12-01 y 2026-12-01. Entregado: align shell and suministros ui with appqas and add role combobox; reuse appqas filter panel and results card in solicitudes; extend filter panel, date field and pagination to suministros lists; match appqas calendar and use date field in forms; dim menu options and groups without a screen instead of a generic window. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
