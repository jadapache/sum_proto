# A01 — Inventario de fuentes
Fecha de análisis: 2026-11-30 · Agente: Claude (Cowork) · Revisor humano: pendiente

| ID | Fuente | Tipo | Descripción | Relevancia | Estado |
|---|---|---|---|---|---|
| SRC-001 | Especificacion de Mejora - Requerimiento de Insumos Medicos SAHISmart ERP V3.docx | Documento funcional | TO-BE: 4 carriles, paso a paso, 4 puntos de control. Sedes HIC–ICV–IMAP–Comercializadora | Alta (TO-BE) | Analizado completo |
| SRC-002 | CREACIÓN DE PRODUCTOS.mp4 (10:14, grabado 26/03/2026 12:31–12:41) | Video | Creación de código de insumo nuevo: Zimbra → PDF → INVIMA web → Google Sheets → Ventas Internas (web) → SAHI Suministros (VB6) | Alta (AS-IS carril 3) | Analizado (frames cada 15 s + revisión de segmentos) |
| SRC-003 | **sum_proto.zip** (Angular 22, commit 069e0ef) — reemplaza a SumPrototype.zip (a620e7f, MDI) | Código | Shell de pantalla única, menú completo del ERP, sin MDI ni comandos; pantallas solo de adm/con/apl | Alta (Fase 6) | Analizado 2026-11-30 (D-009) — sin pantallas de Suministros |
| SRC-004 | MSSQL `SAHISwOne` vía MCP DBHub | Base de datos | Metadatos, FK, catálogos, conteos | Alta | Investigación inicial (solo SELECT / metadatos) |
| SRC-005 | Lista de tablas de trazas (plan, §3.5 A/B/C) | Traza SQL | Objetos tocados al replicar una solicitud | Media | Contrastado con SRC-004 |
| SRC-006 | Flujograma embebido en SRC-001 | Imagen | Diagrama de carriles | Media | Extraído a evidence/screenshots |
| SRC-007 | Entrevistas funcionales | Validación | — | Alta | **No realizadas** — preguntas en A06 |

## Limitaciones
- El video cubre **solo el carril 3 (creación de códigos)**; no muestra registro del requerimiento, aprobaciones, RFQ, OC ni recepción. Esos carriles AS-IS quedan sustentados por SRC-001 (que describe el TO-BE) y por DBHub → baja confianza AS-IS.
- La BD consultada es `SAHISwOne`. El producto creado en el video (20193279-01) **no existe** en ella (EVIDENCE-DB09): la creación ocurrió en las BDs por UEN (Comercializadora, HIC, ICV…). Hay múltiples bases por sede — Q-003.
- El video muestra credenciales de usuario en pantalla (04:30). No se reproducen (RISK-008).
