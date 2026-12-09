# Guion de demo multi-rol — Compras y Suministros (rediseño, D-015)

Recorrido reproducible del flujo unificado de Suministros (RM-014). Todo corre en el navegador (sin backend): los datos viven en `localStorage` e IndexedDB; proveedores, catálogo y correos son simulados. Actualizado en WI-042.

## Preparación

1. `npm start` y abrir `http://localhost:4200`. La primera vez se cargan los **casos de demo** de los tableros (plan de rediseño, sección 6).
2. **Restablecer datos de demo** (botón del selector de rol) vuelve a esos casos y deja el rol *Servicio solicitante*.
3. El **selector de rol** cambia de usuario sin autenticación: Servicio solicitante, Bodega/Almacén, Gerencia, Usuario Aux. Compras 1, Usuario Aux. Compras 2 y Usuario Aux. Compras 3 (auxiliares de Compras), Coord. Planeación e Insumos Médicos, Especialista, Jefe del Servicio, Jefe de Compras y Tablas Básicas.
4. Pantallas en **Suministros › Insumos**: Requerimientos (pestañas Requerimiento y Consultar), Cotizaciones, Solicitudes de código, Orden de compra, Recepción en bodega.
5. En **Consultar**, el botón **«Requieren mi acción N»** filtra lo que le toca al rol; cada fila tiene un solo botón de acción (o «Ver expediente»).

### Casos sembrados (para comparar con los tableros)

| Id | Prioridad · Servicio | Estado | Para qué sirve |
|---|---|---|---|
| 5, 11, 12 | Crítico Cirugía · Alto Hospitalización · Medio Urgencias | Pendiente (falta Gerencia) | Aprobación en lote de Gerencia |
| 6 | Medio Cirugía | Devuelto | «Corregir y reenviar» del Servicio |
| 3 | Crítico Cirugía | Aprobado | Expediente completo y validación de Planeación |
| 8, 18, 22 | Alto Laboratorio clínico · Medio Hospitalización · Alto Urgencias | Verificado sin responsable | Asignación del Jefe de Compras |
| 9, 16, 17, 19 | Medio UCI · Crítico Cirugía · Alto Cirugía · Alto UCI | Asignados a Usuario Aux. Compras 1 | «Mis asignadas» en Cotizaciones (16: 2 de 4; 17: 4 de 4; 19: 1 de 3; 9: RFQ sin enviar) |
| 2 | Crítico Cirugía | Cotizado (insumo nuevo) | «Solicitar código» |
| 15 | Bajo Cirugía | Cotizado: catéter `INS-004412` × 10 adjudicado a Insumos Médicos Andinos ($ 2.570.400), asignado a Usuario Aux. Compras 1 | «Generar OC» y modal de duplicidad contra la OC 12 (WI-043) |
| 4 | Bajo Urgencias | Orden de Compra (OC 12, saldo 10), asignado a Usuario Aux. Compras 3 | Recepción en bodega y OC abierta que bloquea la duplicidad |
| 10 | Bajo Laboratorio clínico | Atendido sin compra | Solo consulta |
| 1 | Bajo Admisiones | Cerrado | Solo consulta |
| 23–34 | Bajo, fechas 2026-12-05/06 | Verificado asignado a Usuario Aux. Compras 2 (23–31) y Usuario Aux. Compras 3 (32–34, más el 4) | Carga «N en gestión» del modal de asignación; quedan detrás de los casos del tablero |

Solicitudes de código sembradas: 21 Cánula nasal pediátrica (3 de 4, falta UDI), 20 Stent coronario y 18 Monitor de signos vitales (4 de 4).

## Flujo principal

1. **Crear (Servicio solicitante).** Requerimientos › pestaña **Requerimiento**: Servicio Cirugía, prioridad crítica, tipo Insumo; buscar `Cat*7` y elegir *Catéter venoso central 7 Fr*; cantidad, presentación y justificación. **Guardar** → queda **Pendiente** con el siguiente Id (35).
2. **Firma 1 (Especialista).** Consultar › «Requieren mi acción» → **Aprobar** → modal «Firmar aprobación» (cualquier contraseña no vacía) → «Firmar y aprobar».
3. **Firma 2 (Jefe del Servicio).** Igual que el paso 2.
4. **Firma 3 (Gerencia).** Marcar el nuevo requerimiento junto con 5, 11 y 12 → barra «N de M seleccionadas · se aprobarán como Gerencia (aprobación final)» → **Aprobar seleccionadas** → firmar. Quedan **Aprobado**.
5. **Planeación valida (Coord. Planeación e Insumos Médicos).** Fila → **Revisar requerimiento** → expediente: lupa de existencias (bodegas, consignación y antecedentes), «Producto homólogo» y «¿Cubre la necesidad?» = No en cada insumo → **Confirmar validación** → **Verificado**. (El requerimiento 3 ya trae el catéter en «No cubre»: «1 de 2 insumos validados».)
6. **Jefe de Compras asigna.** Marcar 8, 18 y 22 (o el nuevo) → **Asignar auxiliar** → elegir *Usuario Aux. Compras 1* (ver «6 en gestión», Aux. 2 con 9, Aux. 3 con 4) y la fecha → **Asignar**.
7. **Auxiliar cotiza y adjudica (Usuario Aux. Compras 1).** Cotizaciones › «Mis asignadas» → **Gestionar cotización** en 9 → «Agregar proveedor» (buscar `med`) → **Enviar RFQ**. En 9, con la RFQ enviada, «Registrar oferta» en la fila de un proveedor abre el modal de la oferta. En 16 el cuadro comparativo ya muestra a los confirmados BioSuministros ($ 2.356.200, menor valor) e Insumos Médicos Andinos ($ 2.570.400); adjudicar cierra la recepción de ofertas: si se elige Andinos aparece «Supera en $ 214.200 (9,1 %)» y la justificación es obligatoria. El requerimiento pasa a **Cotizado**.
8. **Solicitar código (Usuario Aux. Compras 1).** En Consultar, el requerimiento 2 (insumo nuevo, adjudicado) muestra **Solicitar código**: ficha técnica, INVIMA, UDI y aval técnico.
9. **Tablas Básicas crea el código.** Solicitudes de código → **Revisar** → marcar las 4 sedes → crear (o **Devolver al auxiliar** con observación). La 21 no se puede crear: le falta el UDI (3 de 4).
10. **Orden de compra (Usuario Aux. Compras 1).** Para el 15 (catéter con código activo `INS-004412`, como el 16 del tablero) → **Generar OC** → **Emitir orden de compra**: el modal «Ya existe una orden de compra abierta» **bloquea** por la OC 12 (MedEquip del Pacífico S.A., pedida 20, saldo 10) y solo ofrece «Ver orden existente».
11. **Bodega recibe (Bodega/Almacén).** Requerimiento 4 → **Recibir mercancía** → Recepción en bodega → recibir las 10 unidades pendientes → el 4 queda **Cerrado** y la OC 12 sin saldo.
12. **Orden de compra (Usuario Aux. Compras 1).** Volver a **Generar OC** del 15: sede HIC, Crédito 30 días → emitir; se envía en PDF con reintento → **Orden de Compra**. Bodega la recibe → **Cerrado**.

## Salidas laterales

- **Devuelto:** el Especialista (o el Jefe) pulsa **Rechazar** con observación obligatoria → Devuelto. El Servicio usa **Corregir y reenviar** (caso 6 sembrado) → vuelve a Pendiente y reinicia en el nivel 1.
- **Rechazado:** Gerencia marca un Pendiente → **Rechazar seleccionadas** con observación → Rechazado (solo consulta).
- **Atendido sin compra:** en la validación de Planeación, elegir un homólogo con existencia (p. ej. *Catéter venoso central trilumen 7 Fr*, 12 disp.) y «¿Cubre la necesidad?» = Sí → **Confirmar validación** → Atendido sin compra (caso 10 sembrado).

## Valores supuestos o inventados en los datos de demo

Plazo de RFQ de 5 días; correos, ciudades y NIT de proveedores no indicados en los tableros; el insumo nuevo del requerimiento 2 (*Malla quirúrgica de polipropileno 30 x 30 cm*) y sus ofertas; las ofertas de 17 y 19; los requerimientos 15 y 23–34; las horas de firma de los casos distintos del 3.

## OC sin requerimiento (WI-043)

Menú **Suministros › Insumos › Orden de compra** (sin pasar por «Generar OC»), como Usuario Aux. Compras 1: la card «Orden de compra asistida» abre con Solicitud **Sin solicitud**; elegir código, proveedor, cantidad y valor unitario, sede y modalidad de pago → **Emitir orden de compra**. Ningún requerimiento cambia de estado. Con el catéter `INS-004412` aparece el mismo modal de duplicidad por la OC 12. En Solicitud también se puede elegir un requerimiento pendiente de OC (p. ej. el 15) para seguir el flujo de siempre.
