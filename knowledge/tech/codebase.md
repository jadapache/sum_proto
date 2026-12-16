---
type: codebase
project_state: legacy
generated_by: kaddo-bootstrap
template_version: 1
consolidated_from:
  - knowledge/inventory.md
  - knowledge/sources/04-ui/angular-ui-inventory.md
  - knowledge/sources/09-implementation/implementation-progress.md
  - knowledge/delivery/reestructuracion-frontend.md
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Codebase

Se distinguen seis elementos que **no deben analizarse como un único codebase**:

| # | Elemento | Ubicación | Rol |
|---|---|---|---|
| 1 | Sistema legado SAHISmart ERP (VB6) | fuera del repo | Evidencia AS-IS; no se modifica |
| 2 | Proyecto de modernización/prototipo | este repo (`sahierp_proto`) | Codebase vivo |
| 3 | Documentación del levantamiento | `knowledge/sources/` | Fuentes originales |
| 4 | Base de datos MSSQL legado (`SAHISwOne`) | servidor externo vía MCP DBHub | Solo lectura; evidencia en `sources/00-discovery/mssql-*.md` |
| 5 | Shell y módulos base (`sum_proto`) | `src/app/` (shell), `src/modules/{adm,apl,contr}`, `src/libs/` | Base reutilizable (shell + patrones) |
| 6 | Código del prototipo | `src/modules/sum` | Se construye por Work Items |

## Estructura del repositorio
Reestructurada el 2026-12-16 con forma de monorepo (D-020; registro en `delivery/reestructuracion-frontend.md`). Sin cambio de comportamiento.
```
src/
  app/                   # SHELL anfitrión
    core/shell/          # AppShell, menú, form-registry (APP_FORMS), slug-router
    core/atajos/         # catálogo y servicio de atajos del shell
  modules/               # una "app" por módulo; cada una con index.ts (única entrada pública)
    sum/                 # Compras y Suministros, con capas:
      domain/            #   TS puro: models/, estados, transiciones, reglas, PDF/CSV (sin @angular)
      data-access/       #   servicios Angular (root, signals), data/ (semillas), testing/, logica-con-servicios/
      feature/           #   pantallas (una carpeta por pantalla) y compartido/ (componentes con servicios: expediente, aprobaciones…)
      ui/                #   componentes sin servicios (asignacion, buscar-insumos, cotizaciones, guia-etapa, pipe)
    adm/ apl/ contr/     # módulos base con vistas mockeadas (solo se movieron; sin capas internas)
  libs/
    common/              # storage (safe-storage, documento-storage), utils (formato, dom)  → @sahi/common
    ui-components/       # modal, grilla, filtros, campos, dropdown, visor-pdf, input-moneda…  → @sahi/ui
    ui-styles/           # tokens.css, ui.css, pantalla.css
knowledge/               # Kaddo (business, product, tech, delivery, sources)
.kaddo/                  # config, scan, context pack
```
**Alias** (`tsconfig.json`): `@sahi/common`, `@sahi/ui`, `@sahi/sum`, `@sahi/adm`, `@sahi/apl`, `@sahi/contr`. La carpeta de Contratación es `contr` porque `con` es un nombre reservado de Windows.

**Reglas de dependencia** (las verifica `src/architecture.spec.ts`, que corre en el hook de commit):
1. `modules/<a>` no importa `modules/<b>`.
2. El shell (`src/app/**`) solo importa `@sahi/<mod>`, nunca carpetas internas de un módulo.
3. `libs/**` no importa `modules/**` ni `src/app/**`.
4. Capas de `modules/sum`: `domain` solo importa `domain` (sin Angular); `data-access` importa `domain`; `ui` importa `domain`; `feature` importa todo lo anterior. Los `*.spec.ts` no se evalúan.

**Excepciones declaradas** (en la spec): `adm.registry` → `@sahi/contr` (carga `ProximoVencerComponent`) y `domain/models/requerimiento.model` → tipo de `data-access/data/seed.mock`.

## Patrones obligatorios
1. Estado en servicios `root` (el componente se destruye al cambiar de opción).
2. Variantes mediante subclases delgadas (outlet sin inputs).
3. Cada pantalla futura incluye `<app-expediente-drawer />` y registra documentos con `registrarDocumentoSistema` (RULE-027).
4. Acceso a storage seguro para SSR (`isPlatformBrowser` / `safe-storage.ts`).
5. **Una entrada pública por módulo:** el shell solo conoce `modules/<mod>/index.ts` (registro de pantallas con `loadComponent: () => import(...)` y atajos en `<mod>.atajos.ts`). Las pantallas se cargan bajo demanda (`FormHostComponent`). Un módulo nuevo (por ejemplo Embargos) repite esta forma y su alias `@sahi/<mod>`.

## Estado de verificación
Build OK y tests OK; **verificación visual en navegador pendiente** para TASK-006..013. Los 3 archivos con comentarios "documental" en `src/` no referencian la ruta `documental/` (solo el término).
