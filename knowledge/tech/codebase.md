---
type: codebase
project_state: legacy
generated_by: kaddo-bootstrap
template_version: 1
consolidated_from:
  - knowledge/inventory.md
  - knowledge/sources/04-ui/angular-ui-inventory.md
  - knowledge/sources/09-implementation/implementation-progress.md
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
| 5 | UI Angular existente (`sum_proto`) | `src/app/core`, `adm-mod`, `con-mod`, `apl-mod` | Base reutilizable (shell + patrones) |
| 6 | Código del prototipo | `src/app/modules/sum-mod`, `req-mod`, `core/storage` | Se construye por Work Items |

## Estructura del repositorio
```
src/app/
  core/shell/            # AppShell, menú, form-registry (APP_FORMS)  — no modificar salvo Q-032
  core/storage/          # safe-storage.ts, documento-storage.ts (IndexedDB)
  shared/ui/             # componentes genéricos sin dominio: modal, grilla, barra-filtros, campos, filtros, lista, alerta, visor-pdf, selector-filtrable
  shared/utils/          # formato.ts (pesos, fechas), dom.ts (valorDe)
  modules/
    adm-mod, con-mod, apl-mod/   # base existente (patrones: numeracion, division-politica)
    sum-mod/             # models, domain, services, data (semillas), pages, shared, components
    req-mod/             # registro de pantallas de Requisiciones (reutiliza páginas de sum-mod)
knowledge/               # Kaddo (business, product, tech, delivery, sources)
.kaddo/                  # config, scan, context pack
```
Detalle de `sum-mod` (según `implementation-progress.md`): `models/`, `domain/` (state machine, carril, bandeja, pdf), `services/` (requerimiento, aprobación, despacho, expediente, trazabilidad, inventario, catálogo, demo, contexto), `data/seed.mock.ts`, `pages/` (crear-solicitud, consulta-solicitudes, mis-solicitudes, aprobaciones, solicitudes-devueltas, tipo-compra, despacho-recepcion), `shared/` (expediente, stock-panel, bandeja, aprobaciones, estilos).

## Patrones obligatorios
1. Estado en servicios `root` (el componente se destruye al cambiar de opción).
2. Variantes mediante subclases delgadas (outlet sin inputs).
3. Cada pantalla futura incluye `<app-expediente-drawer />` y registra documentos con `registrarDocumentoSistema` (RULE-027).
4. Acceso a storage seguro para SSR (`isPlatformBrowser` / `safe-storage.ts`).
5. Las pantallas se registran con `loadComponent: () => import(...)` en `<modulo>.registry.ts` y se cargan bajo demanda (`FormHostComponent`); los atajos viven aparte en `<modulo>.atajos.ts` para no arrastrar las pantallas al bundle inicial.

## Estado de verificación
Build OK y tests OK; **verificación visual en navegador pendiente** para TASK-006..013. Los 3 archivos con comentarios "documental" en `src/` no referencian la ruta `documental/` (solo el término).
