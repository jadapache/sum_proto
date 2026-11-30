# Compras y Suministros — Requerimiento de Insumos Médicos (paquete SDD)

Paquete documental generado el 2026-11-30 a partir de: especificación V3 (SRC-001), video `CREACIÓN DE PRODUCTOS.mp4` (SRC-002), base Angular `sum_proto` (SRC-003, D-009: sin MDI ni comandos) y decisiones del 2026-11-30 (revisión 3, `00-discovery/decisions-log.md`) y base MSSQL `SAHISwOne` vía DBHub en solo lectura (SRC-004).

**Estado de gates:** GATE 1 aprobable con observaciones (Q-002, Q-023). Revisión 3.1: base `sum_proto` de pantalla única (expediente como panel lateral, sin atajos). Revisión 3: pantallas a construir dentro del shell (`sum-mod` + `req-mod` replicando Requisiciones), prototipo solo navegador, Visto bueno = CDA / Aprobar = Gerencia, y gestión documental por expediente (FEATURE-026). GATE 2 y GATE 3 con contenido completo, pendientes de revisión humana; Q-029 y Q-030 resueltas (D-007, D-008); para GATE 4 restan Q-004, Q-007 y Q-016. Gates 2–4 con contenido preparado, **pendientes de aprobación humana**. Ningún gate se da por aprobado.

| Carpeta | Contenido |
|---|---|
| 00-discovery | A01–A10: fuentes, hallazgos, video, manualidades, preguntas, MSSQL |
| 01-process | A11–A14: AS-IS, TO-BE, brechas, actores |
| 02-rules | A15–A17: reglas, máquina de estados, transiciones |
| 03-domain | A18–A20: modelo de dominio, diccionario, mapeo legado |
| 04-ui | A21–A23: inventario real del mockup, convenciones y mapeo a ids de menú |
| 05-features | 30 FEATUREs agrupadas por dominio (incluye `document-management` y `requisitions`) |
| 06-api | A24–A25 contratos e integraciones |
| 07-testing | A26–A28 |
| 08-prototype | A29 |
| 09-implementation | A30–A32 — **empezar por `agent-context-package.md`** |
| evidence | Hojas de contacto del video (cada 15 s), flujograma de la spec, referencias |

Convención de evidencia: `CONFIRMADO`, `DOCUMENTADO`, `OBSERVADO`, `DB-CONFIRMED`, `DB-OBSERVED`, `DB-INFERRED`, `INFERIDO`, `PENDIENTE`, `PROPUESTO`.
