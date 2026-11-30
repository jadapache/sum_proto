# A14 — Actores y responsabilidades
Los permisos son **PROPUESTOS** para el prototipo; los definitivos dependen de Q-013 y de comSolTipoUsu/comSolTipoUbic (no leídas).

| Actor | Rol | Acciones permitidas (prototipo) | Aprobaciones | Restricciones | Evidencia | Pendiente |
|---|---|---|---|---|---|---|
| ACT-01 Servicio solicitante | Origina la necesidad | Crear, editar en borrador, enviar, cancelar propio, consultar trazabilidad, otorgar aval técnico | Aval técnico | Solo su ubicación | SRC-001 | Q-018 |
| ACT-02 Bodega/Almacén | Despacha y recibe | Registrar despacho, recepción | — | — | SRC-001, DB | Q-020 |
| ACT-03 Profesional Junior CDA | Valida requerimiento sin stock | Aprobar/rechazar/devolver desde **Visto bueno** (sum o req) | Firma nivel 1 | — | SRC-001, **D-005** | — |
| ACT-04 Gerencia | Aprobación jerárquica | Aprobar requerimiento (nivel 2) y sobrecosto desde **Aprobar solicitud / Aprobación** | Firma nivel 2, sobrecosto | — | SRC-001, **D-005** | — |
| ACT-09 Dirección / Presidencia / Costos y Presupuesto | Niveles adicionales del módulo Requisiciones | Aprobar/rechazar/devolver si el nivel está activo | Firmas adicionales | Desactivados por defecto | EVIDENCE-DB18, menú req | Q-027 |
| ACT-05 Compras (Auxiliar/Comprador) | Gestiona RFQ, cotizaciones, adjudicación, OC | Crear RFQ, registrar ofertas, adjudicar, justificar, generar/enviar OC | — | No aprueba su propio sobrecosto | SRC-001, video | — |
| ACT-06 Analista de Códigos | Catalogación | Validar documentos, crear código, homologar, asociar proveedor | — | Solo con adjudicación | Video | Q-011 |
| ACT-07 Proveedor | Externo | Recibe RFQ y OC (simulado) | — | Sin acceso al prototipo | SRC-001 | — |
| ACT-08 Sistema | Automatizaciones | Validación de stock, comparativo, duplicidad, envío/reintento, cierre | — | — | SRC-001 | — |

Todos los actores internos (ACT-01..06, ACT-09) tienen **lectura del expediente** de los requerimientos en los que participan (RULE-025; restricciones de precios: Q-028).
