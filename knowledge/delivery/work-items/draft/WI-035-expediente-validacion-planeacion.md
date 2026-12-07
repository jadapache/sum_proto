---
type: feature
id: WI-035
title: "Expediente con validación de Planeación"
knowledge_level: K1
status: draft
phase: now
initiative: RM-014
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/shared/expediente/validacion-planeacion.component.ts"
  - "src/app/modules/sum-mod/shared/expediente/existencias-modal.component.ts"
  - "src/app/modules/sum-mod/shared/expediente/expediente-drawer.component.html"
  - "src/app/modules/sum-mod/services/revision.service.ts"
created_at: 2026-12-07
source: user
source_title: "Plan de implementación - Rediseño Suministros (tableros Detalle, DetalleExistencias, DetalleHomologo)"
source_context: "Sexto WI de RM-014; la revisión de Planeación pasa de pantalla propia al expediente."
dependencies:
  - "WI-030"
  - "WI-032"
summary: "Planeación valida por insumo (existencia, homólogo, ¿cubre?) dentro del expediente y confirma: cubre todo → Atendido sin compra; si no → Verificado"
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
