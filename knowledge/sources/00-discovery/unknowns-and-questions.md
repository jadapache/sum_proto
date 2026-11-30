# A06 — Incertidumbres y preguntas

| ID | Pregunta | Proceso | Impacto | Prioridad | Bloquea implementación | Responsable de validar |
|---|---|---|---|---|---|---|
| Q-001 | ~~¿Dónde está el proyecto Angular?~~ **Resuelta**: sum_proto.zip (D-009; antes SumPrototype.zip) | Fase 6 | — | — | No | — |
| Q-002 | ¿Hay video/acceso a las pantallas legado de registro de solicitud, aprobación, cotización, OC y recepción? | PROC-001,002,004,005 | AS-IS de 3 carriles sin evidencia observada | P0 | Parcial | Funcional Compras |
| Q-003 | ¿Qué BDs/UEN existen y cuál usará el prototipo? (SAHISwOne vs fcvcm, fcvidc…) | Catálogo, stock | Multisede y stock | P0 | Sí | Arquitectura |
| Q-004 | ¿El "requerimiento de insumos médicos" corresponde al tipo 45 (Compra de Insumos), 97 (Requisición) u otro? | PROC-001 | Mapeo de datos | P0 | Sí | Funcional |
| Q-005 | Significado oficial de IndEstado (SO, AP, AT, SA, SU, RE, AN) | Estados | Mapeo legado | P1 | No (prototipo usa estados propios) | Funcional / DBA |
| Q-006 | ¿Cómo se marca hoy que una solicitud tipo 45 pasó a compra/OC si la cabecera sigue en SO? | Trazabilidad | Mapeo | P1 | No | DBA |
| Q-007 | Semántica de estados de comOrden (PL, PE, PC, CA, AN); ¿cuáles son "abiertas" para duplicidad? | RULE-019 | Regla de duplicidad | P0 | Sí (FEATURE-019) | Compras |
| Q-008 | ¿Dónde se registra la relación producto-proveedor? (proProducto.IdTercero solo admite uno) | FEATURE-017 | Modelo | P1 | No (modelo propuesto) | DBA |
| Q-009 | ¿El requerimiento puede asociarse a paciente? (el correo del video incluye "Nombre del paciente") | FEATURE-001 | Datos sensibles | P1 | No | Funcional / Privacidad |
| Q-010 | ¿Qué causó el error "Codbar coincide con otro producto" en el video (guardado parcial previo)? | FEATURE-015 | Regla de unicidad | P2 | No | Códigos |
| Q-011 | ¿Regla de codificación: código = expediente INVIMA + "-NN"? ¿Cod Legal y Cod IAC siempre = código? | RULE-014 | Generación de código | P1 | No (manual con validación) | Códigos |
| Q-012 | ¿Se mantiene configuración de precio de venta interna entre UENs o desaparece con "elimina Ventas Internas"? | FEATURE-016 | Alcance | P1 | No | Gerencia |
| Q-013 | Niveles 1 y 2 resueltos (D-005). Pendiente: ¿umbrales por monto para niveles adicionales? (ver Q-027) | FEATURE-005 | Aprobaciones | P1 | No | Gerencia |
| Q-014 | ¿Qué bodegas consultar por sede? (spec: CSH/HIC/ICV; ¿CSH = ?) | RULE-002 | Stock | P1 | No (mock) | Logística |
| Q-015 | Mínimo de cotizaciones por RFQ y vigencia | FEATURE-006 | Reglas | P1 | No | Compras |
| Q-016 | Definición de "menor valor": ¿unitario, total con IVA, con descuentos, mismas condiciones de pago? | RULE-010 | Comparativo | P0 | Sí (FEATURE-011) | Compras |
| Q-017 | ¿UDI obligatorio solo IIB/III? ¿qué pasa con IIA (caso del video) y I? | RULE-008 | Documentación | P1 | No | Calidad / Regulatorio |
| Q-018 | ¿Quién otorga el aval técnico y qué contiene? | FEATURE-010 | Aval | P1 | No | Funcional |
| Q-019 | Política de reintento de envío de OC (intentos, intervalo) | FEATURE-022 | Envío | P2 | No | TI |
| Q-020 | ¿Recepción parcial cierra el requerimiento o lo deja en recepción parcial? | FEATURE-023/024 | Cierre | P1 | No | Logística |
| Q-021 | Despacho con stock parcial: ¿se despacha parcial y se compra el faltante? | RULE-003 | Ruta | P1 | No | Logística |
| Q-022 | Modalidades de pago válidas (catálogo) | FEATURE-020 | OC | P2 | No | Compras |
| Q-023 | ~~Construir pantallas en el shell~~ **Resuelta D-001** | — | — | — | No | — |
| Q-024 | ~~Front-only vs backend~~ **Resuelta D-002: solo navegador** | — | — | — | No | — |
| Q-025 | ~~Ubicación del registro~~ **Resuelta D-003/D-004** | — | — | — | No | — |
| Q-026 | ~~Niveles vsol/asol~~ **Resuelta D-005** | — | — | — | No | — |
| Q-027 | De las etapas del módulo Requisiciones (PreAprobación, V.B. Dirección/Gerencia, Aprobación Presidencia, V.B. Costos y Presupuesto), ¿cuáles aplican a insumos médicos y con qué condición (monto, alto costo, insumo nuevo)? Prototipo: configurables y **desactivadas** por defecto | FEATURE-005/027 | Workflow | P1 | No | Gerencia |
| Q-028 | Visibilidad del expediente: ¿todos los actores ven todo, o se ocultan precios/cotizaciones al servicio solicitante y proveedores competidores? Prototipo: lectura completa para actores internos | FEATURE-026 | Gestión documental | P1 | No | Compras / Control interno |
| Q-029 | ~~Interpretación de D-004~~ **Resuelta D-007** | — | — | — | No | — |
| Q-030 | ~~Tipos y tamaño de adjuntos~~ **Resuelta D-008: solo PDF ≤ 10 MB**; versiones inmutables (RULE-026) | FEATURE-026 | Almacenamiento | — | No | TI |
| Q-031 | ¿Qué define la etapa "Tipo de Compra" del módulo Requisiciones (valores del catálogo y efecto en el flujo)? | FEATURE-028 | Etapa | P1 | No (pantalla con catálogo provisional) | Compras |
| Q-032 | ¿Se permite agregar al shell un `ShellNavigationService` (abrir formulario por id + REQ-ID desde una pantalla) y escuchar cambios de parámetros de ruta? Sin él, las transiciones entre etapas se hacen por menú con REQ-ID preseleccionado | UI / navegación | Fluidez de la demo | P2 | No | Líder técnico |
