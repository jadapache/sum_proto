---
type: product
project_state: pre-ai
generated_by: kaddo-bootstrap
template_version: 1
consolidated_from:
  - knowledge/sources/01-process/process-to-be.md
  - knowledge/sources/01-process/process-gap-analysis.md
  - knowledge/sources/08-prototype/prototype-scope.md
  - knowledge/sources/00-discovery/decisions-log.md
  - knowledge/sources/05-features/
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Product Context — Prototipo de Requerimiento de Insumos Médicos

## Objetivo del prototipo
Demostrar en navegador el flujo TO-BE del requerimiento de insumos médicos, de la necesidad al cierre por recepción de OC, dentro del shell de pantalla única de `sum_proto` (D-009), con dos módulos (`sum-mod` y `req-mod`) que operan sobre **el mismo requerimiento y el mismo REQ-ID**, y un **expediente documental** transversal (D-006). Sin backend (D-002).

## Proceso TO-BE (4 carriles)
1. **Requerimiento:** formulario nativo → validación de stock y antecedentes → despacho (hay existencia) o workflow de firmas.
2. **Cotización y aval:** RFQ electrónica → (insumo nuevo: ficha técnica + INVIMA + UDI si IIB/III + aval técnico) → comparativo automático → adjudicación o sobrecosto justificado y aprobado por Gerencia.
3. **Códigos:** creación única en catálogo → activación multisede → asociación producto-proveedor.
4. **OC y cierre:** OC asistida → bloqueo por duplicidad → envío asíncrono PDF con reintento → recepción → cierre.

Diagrama y tabla PROC-001..008: `sources/01-process/process-to-be.md`. Estados y transiciones: `product/rules-and-states.md`.

## Integración del módulo Requisiciones (D-004, D-007)
Las etapas de Requisiciones (Crear Solicitudes, Visto Bueno, Aprobación, niveles adicionales, Devueltas, Tipo de Compra, Tabulaciones, Mis Solicitudes, Informes) son **puertas de entrada alternativas** a las mismas bandejas del requerimiento de insumos; no hay flujos paralelos. Aplica solo a insumos médicos.

## Gap analysis (resumen)
GAP-01..GAP-13 (todos "Nuevo/Modificado/Eliminado"): formulario nativo, validación de stock automática, workflow de firmas con bitácora, RFQ estructurada con proveedor FK, comparativo automático, sobrecosto bloqueante, checklist sanitario, catálogo único (elimina Google Sheet y Ventas Internas), asociación producto-proveedor, control de OC duplicadas, envío asíncrono con reintento, REQ-ID transversal. Fuente: `sources/01-process/process-gap-analysis.md`.

## Alcance del prototipo (resumen de `prototype-scope.md`)
| Se implementa | Se simula (mock) | Fuera de alcance |
|---|---|---|
| Pantallas `sum-mod` (8) y `req-mod` (6); workflow de firmas; RFQ y cotizaciones manuales; comparativo/adjudicación/sobrecosto; catalogación y homologación en BD del prototipo; OC con PDF; auditoría por eventos; expediente documental | Stock y antecedentes (semillas), firma (simulada), envío de correo (outbox con fallo inyectable), movimiento de inventario en recepción | Backend, escritura en legado, integración real de stock, SMTP real, portal INVIMA, firma digital certificada, sincronización con BDs por UEN, multi-ítem, tipos 99/100, rediseño visual |

Restricción: **1 ítem por requerimiento** (PROPUESTO, a validar con funcional).

## Funcionalidades (FEATURE-001..030)
Agrupadas por dominio en `sources/05-features/<dominio>/README.md`. Índice de capacidades en `product/capabilities.md`.

## Requisitos de trazabilidad
REQ-ID conservado en toda entidad derivada (RFQ, cotización, comparativo, solicitud de código, OC, recepción); bitácora append-only (`EventoTrazabilidad`, RULE-023) y expediente documental consultable por todos los actores internos (RULE-025).

## Criterios de aceptación y pruebas
`sources/07-testing/acceptance-criteria.md`, `test-scenarios.md` (TEST-001..045) y `test-strategy.md`. Resumen de verificación en `knowledge/delivery/` (Work Items).

## Valores PROPUESTOS (configurables, a validar)
3 reintentos de envío de OC; "menor valor" = valor unitario × cantidad con IVA (Q-016); existencia parcial = insuficiente (Q-021); orden de niveles adicionales de aprobación (Q-027); catálogo provisional de tipos de compra (Q-031); reenvío de devueltas sin cambios.
