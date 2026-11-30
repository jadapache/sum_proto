# A02 — Resumen de discovery

**Proceso:** Requerimiento de Insumos Médicos, desde la necesidad del servicio hasta el cierre por recepción de la OC (SRC-001). Sedes: HIC, ICV, IMAP, Comercializadora.

**Sistemas actuales:** SAHI Suministros (VB6, v1.29.2) · Ventas Internas (web JSF, HTTP, modo IE) · Zimbra · Google Sheets · Portal INVIMA · MSSQL multi-BD por UEN.

**Actores:** Servicio solicitante, Auxiliar de Compras, Analista de Códigos/Catalogación, Profesional Junior CDA, Gerencia, Proveedor, Bodega/Almacén (ver A14).

**Hallazgos confirmados (OBSERVADO/DB-CONFIRMED)**
1. La creación de código de un insumo nuevo usa **5 aplicaciones** y ~10 min por código: correo → PDF → INVIMA → Google Sheet → Ventas Internas → SAHI (A04).
2. Existe un **maestro paralelo** en Google Sheets con >4.000 códigos (MAN-04).
3. La creación multisede se hace seleccionando BDs y homologando par a par (MAN-05, MAN-07).
4. El legado aprueba por ítem y cantidad en varios niveles (`comSolicitudDet.Can*`) (DB04).
5. Cotizaciones casi no se registran en el ERP (314 filas) y el proveedor es texto libre (DB13).
6. Tipo 45 queda en estado SO en cabecera aunque los ítems pasen a OC (DB08).
7. No existe soporte de UDI, ficha técnica ni aval técnico en el modelo (DB14).

**Hallazgos inferidos:** código = expediente INVIMA + sufijo; semántica de estados; relación Det→Orden.

**Problemas actuales:** doble captura, falta de ID único transversal, validación sanitaria manual, aplicativo externo inseguro, proveedor no asociado bloquea la compra, sin control de OC duplicadas.

**Oportunidades:** formulario nativo, consulta de stock en línea, workflow de firmas, RFQ y comparativo automático, catalogación única multisede, OC asistida con control de duplicidad, envío asíncrono con reintento, trazabilidad por ID.

**Mockup Angular (SRC-003, analizado):** shell de **pantalla única** (base `sum_proto`, D-009: sin ventanas MDI ni comandos/atajos) con menú del ERP con ids `mnu_*` del legado, búsqueda global y slugs pero **ninguna pantalla de Suministros**; los datos son estáticos o en localStorage y no hay backend. Las pantallas del proceso deben construirse (A21–A23).

**Pendientes críticos:** Q-003, Q-004, Q-007, Q-013, Q-016, **Q-023, Q-024**.

**Riesgos:** RISK-001..008 (A10, A25). RISK-008: el video contiene credenciales visibles; se recomienda rotarlas.

**Recomendación GATE 1:** *Aprobable con observaciones* — UI analizada; queda abierta la evidencia AS-IS de carriles 1, 2 y 4 (Q-002) y la decisión Q-023 sobre construir las pantallas.
