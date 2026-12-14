---
type: decisions
project_state: pre-ai
generated_by: manual-consolidation
template_version: 1
consolidated_from:
  - knowledge/sources/00-discovery/decisions-log.md
---

# Decisiones vigentes (D-001..D-019)

Todas decididas el 2026-11-30 por Daniel (FCV). Fuente: `knowledge/sources/00-discovery/decisions-log.md`. Estado de cada una: **confirmada** (decisión humana explícita).

| ID | Decisión | Impacto |
|---|---|---|
| D-001 | Pantallas del proceso se construyen dentro del shell existente, en `modules/sum-mod` y `modules/req-mod` | UI, backlog |
| D-002 | Prototipo solo navegador: servicios Angular con semillas + almacenamiento local; sin backend | API, persistencia |
| D-003 | Registro del requerimiento en Suministros (`mnu_sum_proc_soli_soli`) | UI, FEATURE-001 |
| D-004 | Módulo web Requisiciones (`req`) se replica e incorpora en el mismo prototipo | UI, FEATURE-027..030 |
| D-005 | Visto bueno = Profesional Junior CDA; Aprobar solicitud = Gerencia | RULE-004, ACT-03/04 |
| D-006 | Gestión documental: expediente por requerimiento visible a todos los actores | FEATURE-026, RULE-025..028 |
| D-007 | Requisiciones aplica solo a insumos médicos; tipos 99/100 y requisiciones generales excluidos | Alcance |
| D-008 | Adjuntos solo PDF ≤ 10 MB | RULE-031 |
| D-009 | Base oficial `sum_proto` (commit 069e0ef): pantalla única, sin MDI; `SumPrototype` descartado. **Enmendada por D-010:** ya no excluye comandos y atajos | UI, tasks |
| D-010 | 2026-12-01 (Daniel, FCV): se reimplementan **atajos de teclado y comandos** para el piloto (`@tanstack/angular-hotkeys`), con tres ámbitos (transversal, módulo activo, pantalla activa) y catálogo `F1`. Sigue sin MDI (`Alt+W`/`Alt+T` de ventanas no aplican). Q-032 aprobada para modificar el shell (cambio mínimo). `Ctrl+T` (Transacciones de inventario) solo en la aplicación instalada (PWA); en pestaña, `Alt+T`. Ver WI-013 y `knowledge/sources/Rev Comandos/RevComandos.md` | UI, shell, PWA |
| D-011 | 2026-12-01 (Daniel, FCV): el flujo de compras se replantea a **5 estados** (Pendiente, En Revisión, Cotización, Enviado, Recibido) sin sub-etapas, según el proceso actual del área. Firma electrónica dentro de Pendiente (CDA, Gerencia, Dirección si está activa); no existen Borrador, Devuelta ni Rechazada; solo el Servicio cancela (marca de cierre). Con existencias, la solicitud termina en Recibido. Roles nuevos: Profesional Junior de Compras, Coord. Planeación e Insumos Médicos y Especialista; ACT-03 CDA se conserva como firmante. Comparativo y sobrecosto se mantienen como apoyo. Ver `knowledge/business/business.md` y RM-012 | RULE-001..030, ACT, TR-01..26 |
| D-012 | 2026-12-02 (Daniel, FCV): se retiran de la demo de Suministros los roles Presidencia (ACT-09), Profesional Junior CDA (ACT-03) y Analista de Códigos (ACT-06). El visto bueno de nivel 1 lo firma el Profesional Junior de Compras (ACT-10) y las funciones de catalogación pasan al Auxiliar de Compras (ACT-05); ambos operan la cotización. Ajusta lo dicho en D-011 sobre ACT-03. | ACT, RULE-029 |
| D-013 | 2026-12-02 (Daniel, FCV): se retira la máquina de 20 estados. `Requerimiento.estado` pasa a ser solo uno de los cinco (Pendiente, En Revisión, Cotización, Enviado, Recibido) y `etapa` conserva el paso interno (comparativo, OC emitida…); la cancelación es una marca (`cancelacion`), ya no hay devolución ni rechazo. Se retiran Despacho, Solicitudes devueltas y los niveles de aprobación 3–6 (con el rol ACT-09). Los datos guardados con el modelo anterior se migran al leerlos (`migrarRequerimientos`). | Cierra RM-012 (WI-020). |
| D-014 | 2026-12-02 (Daniel, FCV): el flujo pasa a **7 estados** (Solicitado, Aprobado, Verificado, Cotizado, Producto Creado —solo insumo nuevo—, Orden de Compra, Recibido) según `cambioFuncional.md`; Enviado deja de ser estado. Se agrega la etapa interna VERIFICADO (Compras y Coord. de Planeación validan, con tipo de compra asignado) antes de enviar la RFQ. La cadena de firmas (Solicitado → Aprobado) es, en este orden: Especialista (ACT-12), Jefe del Servicio (ACT-13), Gerencia (ACT-04) y Analista Junior de Calidad (ACT-14); el Profesional Junior de Compras ya no firma y inicia la validación de existencias y homólogos cuando están las cuatro firmas. La aprobación masiva queda para WI-026. Reemplaza D-011 en el vocabulario de estados. | Abre RM-013 (WI-021). |
| D-015 | 2026-12-07 (Daniel, FCV): se adopta el **Plan de implementación — Rediseño de Suministros** (RM-014, WI-030..042), que manda sobre D-011..D-014 y WI-021..WI-027 donde haya conflicto. Nueve estados (Pendiente, Devuelto, Rechazado, Aprobado, Atendido sin compra, Verificado, Cotizado, Orden de Compra, Cerrado); tres firmas (Especialista, Jefe del Servicio, Gerencia) con rechazo y observación obligatoria; se retiran Analista Junior de Calidad (ACT-14), Profesional Junior de Compras (ACT-10), el tipo de compra, «Producto Creado» y el módulo Requisiciones; se agregan Jefe de Compras (ACT-15) y Tablas Básicas (ACT-16); validación de Planeación por insumo en el expediente. Decisiones del usuario durante el rediseño: todo identificador nuevo (requerimiento, OC, código creado por Tablas Básicas) es **entero autoincremental** y los códigos de catálogo existentes (p. ej. INS-004412) se mantienen; la solicitud de código tiene estados **Pendiente, Devuelta y Creada**; la **OC duplicada bloquea** y solo ofrece «Ver orden existente». WI-024 queda absorbido por WI-038/WI-040 y WI-028 por WI-035. | RM-014, WI-030..WI-042, RULE-004, RULE-011/012, RULE-019, RULE-030 |
| D-016 | 2026-12-14 (Daniel, FCV): **Q-004** cerrada. El requerimiento de insumos médicos no es un tipo de `comSolicitudTipo` (45/97) sino una clasificación del producto: Insumo, Medicamento, Bien devolutivo o Reactivo. | Cierra Q-004. |
| D-017 | 2026-12-14 (Daniel, FCV): **Q-007** cerrada. La duplicidad de OC se resolvió en WI-040 (D-015): bloquea otra OC emitida con saldo del mismo producto, en cualquier sede. Los estados reales de `comOrden` se mapearán en la integración con el legado. | Cierra Q-007. |
| D-018 | 2026-12-14 (Daniel, FCV): **Q-016** cerrada. «Menor valor» se calcula sobre el total con IVA, como ya hace el prototipo (casos demo). | Cierra Q-016. |
| D-019 | 2026-12-14 (Daniel, FCV): WI-048. El expediente tiene **6 etapas**: nueva «En Aprobación» (estado Pendiente) entre Solicitado y En Revisión. El tipo de producto «Bien devolutivo» se muestra como «Activo Fijo-Bien Devolutivo» (precisa D-016). La OC generada desde solicitud admite editar cantidad y agregar o quitar insumos en borrador, y registra la ubicación de entrega en la nota del PDF. El símbolo de moneda es una constante (`SIMBOLO_MONEDA`) a mapear con la moneda predeterminada de «Administración de Aplicación». | Precisa D-016. |

Decisiones pendientes: Q-027, Q-028, Q-031 (Q-032 aprobada con D-010). Ver `knowledge/business/business.md` y `knowledge/delivery/roadmap.md`.
