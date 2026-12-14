---
type: feature
id: WI-035
title: Expediente con validación de Planeación
knowledge_level: K1
status: completed
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - src/app/modules/sum-mod/shared/expediente/validacion-planeacion.component.ts
  - src/app/modules/sum-mod/shared/expediente/existencias-modal.component.ts
  - src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.html
  - src/app/modules/sum-mod/services/revision.service.ts
created_at: 2026-12-07T00:00:00.000Z
source: user
source_title: >-
  Plan de implementación - Rediseño Suministros (tableros Detalle,
  DetalleExistencias, DetalleHomologo)
source_context: >-
  Sexto WI de RM-014; la revisión de Planeación pasa de pantalla propia al
  expediente.
dependencies:
  - WI-030
  - WI-032
summary: >-
  Planeación valida por insumo (existencia, homólogo, ¿cubre?) dentro del
  expediente y confirma: cubre todo → Atendido sin compra; si no → Verificado
completed_at: '2026-12-11'
telemetry_work_item_id: 31a86305-fae2-4d25-8a23-427a7619ccd6
---

# Expediente con validación de Planeación

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **Validación por insumo (`app-validacion-planeacion`):** Existencia total con lupa, «Producto homólogo» (lista filtrable «Homólogos de X · n de m», con disponibilidad, «Sin existencia» y «Sin homólogo») y «¿Cubre la necesidad?» Sí/No. Resumen «n de m insumos validados · Sí cubre · No cubre · Sin validar» y «Confirmar validación».
- **Decisión (`RevisionService.confirmarValidacion`):** exige todos los insumos validados; si todos cubren pasa a Atendido sin compra, si no a Verificado. Solo la Coord. de Planeación edita y solo con el requerimiento Aprobado; los demás roles lo ven en solo lectura.
- **Modal «Existencias y antecedentes de compra»:** existencias por bodega, bodega de consignación aparte y antecedentes de compra.
- **Cabecera del panel:** «Solicitud Nro. N» y «… en esta etapa».
- **Se retira** la pantalla «Solicitudes en revisión»; «Revisar requerimiento» abre el expediente. El id de menú sigue registrado hasta WI-036 y abre Requerimientos.

## Supuestos y pendientes (por confirmar)
- Caso mixto (unos insumos cubiertos y otros no): no está definido en el plan; se trata como Verificado.
- Campo de justificación de Planeación al cotizar existiendo homólogo o existencia: sin tablero; no se implementó.
- Homólogos: el catálogo no tiene equivalencias; se listan los demás productos activos del mismo tipo.
- No se hizo aún: línea de 5 etapas con texto guía, recuadro «Detalles Solicitud», «Ver PDF», sección Firmas con 3 niveles y Bitácora en el formato del tablero. El expediente conserva su línea de tiempo y la barra de carriles actuales.

## Verificación
- `ng test`: 408 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: validación por insumo, confirmar sin validar, todos cubren, alguno no cubre, modal con consignación aparte, filtro de homólogos y solo lectura para otros roles.
- Navegador (rol Coord. de Planeación): panel con validación y modal de existencias.

## Cierre

- **Estado:** completed. Cerrado el 2026-12-11 por consolidación del historial de git (`completeWorkItem` de `@kaddo/cli/core` 3.160.0: la misma lógica de `kaddo learn`, sin el prompt interactivo).
- **Ramas / PR:** #35 (feat/wi-035-expediente-validacion).
- **Commits (2):**
  - `06a0ccc` 2026-12-07 feat(wi-035): add planning validation per item to the case file
  - `6aa1901` 2026-12-07 docs(wi-035): document the planning validation
- **Verificación:** `ng test` en `main` al 2026-12-11: 66 archivos, 512 pruebas en verde.

## Learning

Cierre retroactivo (2026-12-11) a partir del historial de git: 2 commit(s) entre 2026-12-07 y 2026-12-07. Entregado: add planning validation per item to the case file; document the planning validation. Verificación: 512 pruebas en verde en `main`. No se registraron aprendizajes de proceso en su momento.
