---
type: capabilities
project_state: legacy
generated_by: kaddo-bootstrap
template_version: 1
consolidated_from:
  - knowledge/sources/05-features/
  - knowledge/sources/09-implementation/implementation-progress.md
  - knowledge/sources/09-implementation/implementation-tasks.md
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Existing Capabilities

Capacidades del **prototipo** (código en `src/modules/sum`) agrupadas por dominio funcional. "Status" refleja `implementation-progress.md` al 2026-11-30: `implemented` = hecho y con tests; todas las pantallas IN-REVIEW tienen tests OK pero **sin verificación visual en navegador**. Los dominios pendientes figuran como gaps. La especificación detallada de cada FEATURE está en `knowledge/sources/05-features/<dominio>/README.md`.

## Capability Domains

### Domain: Base del prototipo y trazabilidad

**Purpose:** Registro de módulos en el shell, modelos, máquina de estados, servicios con semillas, bitácora y expediente.

**Evidence summary:**
- `src/modules/sum/{domain,data-access}`, `src/libs/common/storage/`, `src/app/core/shell/form-registry.ts`

#### Capability: Registro de módulos en el shell (`sum.registry`) (TASK-001)
- Status: implemented
- Capability type: technical
- User-facing: no
- Evidence: `modules/{sum,req}-mod/*.registry.ts`, `core/shell/form-registry.ts`
- Known constraints: el shell abre un formulario a la vez; sin navegación programática (Q-032).

#### Capability: Máquina de estados y trazabilidad (TASK-003, FEATURE-005/025)
- Status: implemented
- Capability type: product
- User-facing: no
- Evidence: `modules/sum/domain/*`, `data-access/services/trazabilidad.service.ts`; 27 transiciones con specs Vitest
- Related data: `EventoTrazabilidad` (DATA-004)

#### Capability: Servicios locales con semillas (TASK-004)
- Status: partial
- Capability type: technical
- Current behavior: Requerimiento, Catálogo/Inventario (mock), Usuario/rol, Aprobación y Demo implementados; Cotización, OrdenCompra y Correo outbox se difieren a TASK-014/016.
- Risks or uncertainty: stock/antecedentes/usuarios son mocks con valores ficticios (Q-003).

#### Capability: Selector de rol simulado (TASK-006)
- Status: partial
- Evidence: `modules/sum/feature/compartido/selector-rol/selector-rol.component.ts`
- Open questions: [open] verificar "cambiar rol cambia bandejas" en navegador.

### Domain: Gestión documental (FEATURE-025/026)

#### Capability: Expediente por requerimiento (TASK-005, TASK-007)
- Status: implemented (servicio) / partial (UI sin verificación visual)
- Capability type: product
- User-facing: yes
- Evidence: `libs/common/storage/documento-storage.ts`, `data-access/services/expediente.service.ts`, `feature/compartido/expediente/expediente-drawer.component.ts`
- Current behavior: documentos PDF ≤ 10 MB, versiones inmutables, hash SHA-256, línea de tiempo, actor pendiente, visor PDF, drawer lateral.
- Known constraints: IndexedDB con fallback a memoria para SSR (RISK-009); visibilidad simplificada (Q-028).

### Domain: Requerimiento y despacho (FEATURE-001..004)

#### Capability: Crear solicitud + panel de stock (TASK-008)
- Status: partial (IN-REVIEW)
- Evidence: `pages/crear-solicitud/*`, `shared/stock-panel/*`; TEST-001, 002, 004, 005, 033, 034
- Current behavior: borrador/enviar/cancelar, buscador de insumos tipo 3, insumo no codificado, autoguardado, modo corrección.

#### Capability: Consulta de solicitudes y Mis Solicitudes (TASK-009)
- Status: partial (IN-REVIEW)
- Evidence: `pages/consulta-solicitudes/*`, `pages/mis-solicitudes/*`

#### Capability: Despacho (TASK-010)
- Status: partial (IN-REVIEW)
- Evidence: `services/despacho.service.ts`, `pages/despacho-recepcion/*`; TEST-003
- Known constraints: despacho parcial no soportado (PROPUESTO).

### Domain: Aprobaciones y Requisiciones (FEATURE-005, 027..029)

#### Capability: Aprobaciones nivel 1/2/adicionales y sobrecosto (TASK-011)
- Status: partial (IN-REVIEW)
- Evidence: `services/aprobacion-flujo.service.ts`, `pages/aprobaciones/*`; TEST-006..008, 019, 039, 043
- Known constraints: orden de niveles 3..6 PROPUESTO (Q-027); sin UI para activar niveles.

#### Capability: Solicitudes devueltas (TASK-012) y Tipo de compra (TASK-013)
- Status: partial (IN-REVIEW)
- Evidence: `pages/solicitudes-devueltas/*`, `pages/tipo-compra/*`; TEST-041, TEST-040
- Known constraints: catálogo `TIPOS_COMPRA` provisional (Q-031).

## Capability Gaps (pendientes de implementar)

- [gap] RFQ, ofertas, validación técnica, comparativo/tabulación y sobrecosto con comparativo real (FEATURE-006..014 · TASK-014).
  - Domain: Cotización y aval
  - Impact: high (Q-016 abierta)
  - Possible roadmap candidate: yes
- [gap] Catalogación/actualización de productos y homologación multisede (FEATURE-015..017 · TASK-015).
  - Domain: Catálogo
  - Impact: medium
  - Possible roadmap candidate: yes
- [gap] Orden de compra, duplicidad, PDF y envío simulado con reintentos (FEATURE-018..022 · TASK-016).
  - Domain: Orden de compra
  - Impact: high (Q-007 abierta)
  - Possible roadmap candidate: yes
- [gap] Recepción y cierre (FEATURE-023/024 · TASK-017); informes (FEATURE-030 · TASK-018).
  - Possible roadmap candidate: yes
- [gap] Pruebas completas y guion de demo multi-rol (TASK-020).
  - Possible roadmap candidate: yes

## Roadmap Candidate Signals

Ver `knowledge/delivery/roadmap.md` (roadmap preservado de `sources/09-implementation/`).

## Diagrams

Flujo TO-BE y diagrama ER: `knowledge/sources/01-process/process-to-be.md`, `knowledge/sources/03-domain/domain-model.md` (no se duplican aquí).
