---
type: business
project_state: pre-ai
generated_by: kaddo-bootstrap
template_version: 1
consolidated_from:
  - knowledge/sources/00-discovery/discovery-summary.md
  - knowledge/sources/00-discovery/manual-activities.md
  - knowledge/sources/01-process/process-as-is.md
  - knowledge/sources/01-process/actors-and-responsibilities.md
  - knowledge/sources/01-process/process-gap-analysis.md
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Business Context — Compras y Suministros: Requerimiento de Insumos Médicos

Consolidación de la capa Business. El detalle y la evidencia están en `knowledge/sources/` (fuentes originales, no modificadas). Convención de evidencia heredada del levantamiento: `CONFIRMADO`, `DOCUMENTADO`, `OBSERVADO`, `DB-CONFIRMED`, `DB-OBSERVED`, `DB-INFERRED`, `INFERIDO`, `PENDIENTE`, `PROPUESTO`.

## What this product appears to support

Modernización del proceso de **Requerimiento de Insumos Médicos** del ERP SAHISmart (FCV): desde la necesidad del servicio hasta el cierre por recepción de la orden de compra (OC), con un **REQ-ID único transversal**. Sedes: HIC, ICV, IMAP, Comercializadora. (Fuente: SRC-001, `sources/00-discovery/discovery-summary.md`.)

El proyecto actual es un **prototipo de modernización** (no el sistema legado): demuestra el flujo TO-BE sobre la UI Angular existente.

## Contexto institucional y sistemas involucrados

| Sistema | Rol actual | Evidencia |
|---|---|---|
| SAHI Suministros (VB6 v1.29.2) | ERP legado: solicitudes, OC, inventario | SRC-002 (video), SRC-004 |
| Ventas Internas (web JSF, HTTP, modo IE) | Creación/homologación de productos entre BDs | Video |
| Zimbra (correo) | Solicitud de código, cotizaciones, envío de OC (inferido) | Video, INFERIDO |
| Google Sheets | Maestro paralelo de códigos (> 4.000) | Video (MAN-04) |
| Portal INVIMA | Validación sanitaria manual (captcha) | Video |
| MSSQL multi-BD por UEN | Persistencia legado (`SAHISwOne` consultada vía DBHub, solo lectura) | SRC-004 |

## Situación AS-IS (resumen)

Proceso: necesidad del servicio → formato R-DCS 101-01 / solicitud SAHI tipo 45 → consulta manual de existencias → firmas CDA/Gerencia fuera de línea → cotizaciones por correo → comparativo fuera del ERP → creación de código (5 aplicaciones, ~10 min por código) → OC en SAHI `comOrden` → envío de OC por correo (INFERIDO) → recepción en bodega. Detalle de 14 pasos (AS-01..AS-14) en `sources/01-process/process-as-is.md`.

**Confianza AS-IS:** solo el carril 3 (creación de códigos) fue observado en video; los carriles 1, 2 y 4 son DOCUMENTADOS por SRC-001 + DB-OBSERVED, sin observación directa (Q-002).

### Flujo de negocio vigente del área y estados (D-011)

Proceso actual: el **Profesional Junior** de Compras recibe la solicitud por correo → el **Auxiliar de Compras** recibe el R-DCS 101-01 firmado → valida existencias o producto homólogo con el **Coord. Planeación e Insumos Médicos** → (a) con existencias, confirma al servicio; (b) sin existencias pero con homólogo, el servicio confirma (WhatsApp, informal), se responde por correo y se envía la OC; (c) sin ninguno, cotización con proveedores → ofertas revisadas con el Coord. y el servicio (el **Especialista** valida que el producto cumple; se piden ficha técnica, INVIMA vigente y UDI si aplica) → se toma la oferta que cumple → si el producto es nuevo, creación de código → OC al proveedor → seguimiento del Auxiliar → ingreso a Bodega y fin.

**Estados (D-011), sin sub-etapas:** `PENDIENTE` → `EN_REVISION` → `COTIZACION` → `ENVIADO` → `RECIBIDO`.

- **Pendiente:** desde que se crea la solicitud hasta que está completamente firmada (firma electrónica: Visto bueno CDA nivel 1, Gerencia nivel 2, Dirección si está activa); no se valida nada sin las firmas.
- **En Revisión:** el Auxiliar y el Coord. validan existencias/homólogo. Con existencias → Recibido; con homólogo y confirmación del servicio → Enviado; sin ninguno → Cotización.
- **Cotización:** RFQ, ofertas, soportes, revisión con Coord./servicio/Especialista, comparativo (menor valor como apoyo) y sobrecosto con aprobación de Gerencia; creación de código si el producto es nuevo.
- **Enviado:** OC enviada y seguimiento del Auxiliar; las recepciones parciales mantienen el estado.
- **Recibido:** el producto ingresó a Bodega.

No existen Borrador, Devuelta ni Rechazada: una solicitud nunca se rechaza ni se devuelve para corregir. Solo el **Servicio** puede cancelarla (marca de cierre con motivo, por tiempo o falta de ofertas).

### Problemas actuales (DOCUMENTADO / OBSERVADO)
- Doble captura y ausencia de ID transversal.
- Validación sanitaria manual (PDF + INVIMA con captcha).
- Maestro paralelo en Google Sheets y homologación par a par entre BDs.
- Aplicativo externo inseguro (Ventas Internas, HTTP/IE).
- Proveedor no asociado bloquea la compra.
- Sin control de OC duplicadas; cotizaciones casi no se registran en el ERP (314 filas; proveedor como texto libre).
- Aprobación por ítem y cantidad en varios niveles (`comSolicitudDet.Can*`), sin bitácora de transiciones.

### Procesos manuales
Ver `sources/00-discovery/manual-activities.md` (MAN-01..MAN-0x).

### Flujo vigente tras el rediseño (D-015, RM-014)

Reemplaza lo anterior donde haya conflicto. **Nueve estados:** Pendiente → (Devuelto | Rechazado) → Aprobado → (Atendido sin compra) → Verificado → Cotizado → Orden de Compra → Cerrado.

- **Pendiente:** tres firmas electrónicas en orden (Especialista, Jefe del Servicio, Gerencia; Gerencia también en lote). El rechazo exige observación: del Especialista o del Jefe devuelve el requerimiento al Servicio (**Devuelto**, «Corregir y reenviar»); el de Gerencia lo cierra (**Rechazado**).
- **Aprobado:** la Coord. de Planeación e Insumos Médicos valida por insumo en el expediente (existencias, consignación, antecedentes, homólogo). Si cubre → **Atendido sin compra**; si no → **Verificado**.
- **Verificado:** el Jefe de Compras asigna un Auxiliar de Compras; el Auxiliar envía la RFQ y sigue las respuestas. La revisión técnica de ofertas es por correo, fuera del sistema.
- **Cotizado:** proveedor adjudicado (justificación solo si no es el menor valor; sin aprobación de sobrecosto). Si el producto no tiene código activo, Tablas Básicas lo crea y activa en las 4 sedes.
- **Orden de Compra:** OC asistida enviada en PDF; una OC abierta del mismo producto bloquea la nueva. **Cerrado:** Bodega registra la recepción total.
- Ya no hay tipo de compra, «Producto Creado» ni módulo Requisiciones. Identificadores nuevos: enteros autoincrementales.

## Users or roles

| Actor | Rol | Estado de la definición |
|---|---|---|
| ACT-01 Servicio solicitante | Origina la necesidad; aval técnico | Permisos PROPUESTOS (Q-018) |
| ACT-02 Bodega/Almacén | Despacho y recepción | Q-020 |
| ACT-10 Profesional Junior de Compras | Visto bueno (nivel 1) | **Confirmado** (D-005) |
| ACT-04 Gerencia | Aprobación (nivel 2) y sobrecosto | **Confirmado** (D-005) |
| ACT-05 Auxiliar de Compras | Valida existencias/homólogo, RFQ, cotizaciones, adjudicación, OC y seguimiento | D-011 |
| ACT-05 Auxiliar de Compras | Catalogación (absorbe al Analista de Códigos) | Q-011 |
| ACT-07 Proveedor | Externo, simulado | — |
| ACT-08 Sistema | Automatizaciones | — |
| ACT-09 Dirección/Presidencia/Costos | Niveles adicionales, inactivos por defecto | Q-027 |
| ACT-10 Profesional Junior de Compras | Recibe la solicitud firmada y la asigna | D-011 (nuevo) |
| ACT-11 Coord. Planeación e Insumos Médicos | Valida existencias/homólogo y revisa ofertas | D-011 (nuevo) |
| ACT-12 Especialista | Valida que el producto de la oferta cumple la necesidad | D-011 (nuevo; Q por confirmar) |

**Cambios de roles del rediseño (D-015):** se retiran ACT-10 Profesional Junior de Compras y ACT-14 Analista Junior de Calidad (Calidad no firma). Se agregan **ACT-13 Jefe del Servicio** (firma nivel 2), **ACT-15 Jefe de Compras** (asigna auxiliares) y **ACT-16 Tablas Básicas** (crea y activa códigos). ACT-12 Especialista firma el nivel 1 y ACT-04 Gerencia el nivel 3; ACT-02 Bodega solo recibe (Recepción en bodega).

Fuente completa: `sources/01-process/actors-and-responsibilities.md`.

## Objetivos y necesidades (oportunidades)
Formulario nativo, consulta de stock en línea, workflow de firmas, RFQ y comparativo automático, catalogación única multisede, OC asistida con control de duplicidad, envío asíncrono con reintento, trazabilidad por ID. Brechas GAP-01..GAP-13 en `sources/01-process/process-gap-analysis.md` (se consolidan en la capa Product).

## Alcance y exclusiones (negocio)
- **Incluido:** solo insumos médicos (`IdProductoTipo = 3`).
- **Excluido:** medicamentos (LBM/Vademécum y No LBM), requisiciones generales, Bienes Devolutivos (tipo 99), Activos Fijos (tipo 100), cajas menores, anticipos, traslados interbodegas ajenos a la atención por stock (D-007; `sources/09-implementation/agent-context-package.md`).

## Existing business rules
Las reglas RULE-001..031 se consolidan en `knowledge/product/rules-and-states.md` (capa Product) con su fuente.

## Restricciones y riesgos de negocio
- RISK-001: instancia MSSQL productiva compartida con el legado → **nunca escribir** en tablas legado.
- RISK-005: el prototipo diverge del legado si se usa en paralelo.
- RISK-006: reglas P0 (Q-004, Q-007, Q-016) cerradas el 2026-12-14 (D-016..D-018).
- RISK-008: el video contiene credenciales visibles; se recomienda rotarlas (no se reproducen).
- Dependencias organizacionales: validación funcional pendiente con Compras, Logística, Gerencia y Calidad/Regulatorio (entrevistas SRC-007 **no realizadas**).

## Evidencias
Inventario de fuentes SRC-001..SRC-007: `sources/00-discovery/source-inventory.md`. Video, hojas de contacto y flujograma: `sources/evidence/`.

## Open questions

- [open] Q-002: sin evidencia observada de los carriles 1, 2 y 4 del AS-IS.
- [resuelta D-016] Q-004: ¿el "requerimiento de insumos médicos" es tipo 45 (Compra de Insumos), 97 (Requisición) u otro? (P0, bloquea mapeo de datos).
 → Insumo, Medicamento, Bien devolutivo o Reactivo.
- [open] Q-009: ¿el requerimiento puede asociarse a paciente? (datos sensibles).
- [open] Q-012: ¿se mantiene la configuración de precio de venta interna entre UENs?
- [open] Q-013 / Q-027: umbrales por monto y niveles adicionales de aprobación.
- [open] Q-028: visibilidad de precios/cotizaciones en el expediente por rol.

Lista completa de preguntas Q-001..Q-032: `sources/00-discovery/unknowns-and-questions.md`.
