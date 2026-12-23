---
type: product
module: embargos
project_state: legacy
updated_at: 2026-12-18
consolidated_from:
  - SRC-001 (mejora M27, fase 1: recepción y notificación al colaborador)
  - SRC-002 (mejora M27, fase 2: liquidación normativa y control de saldos)
  - SRC-003 (mejora M27, fase 3: pago y reporte a entidades)
  - SRC-016 (instructivo de liquidación: contraste con las tres fases)
  - SRC-006 (macro del archivo plano del Banco Agrario: contraste con la fase 3)
  - SRC-005 (libro de prenómina de septiembre 2026: contraste con la fase 2)
  - SRC-020 (respuestas escritas del funcional al cuestionario de preguntas abiertas)
  - SRC-021 (segunda ronda de respuestas del funcional, video 2026-12-18)
  - SRC-022 (respuestas del funcional a las preguntas bloqueantes de RM-EMB-004b, 2026-12-21)
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Product — Embargos y Retenciones Salariales

> **Estado:** consolidadas las **fases 1, 2 y 3** (SRC-001, SRC-002, SRC-003) y contrastadas con el instructivo (SRC-016, ver «Contraste con el instructivo»). y con la macro del archivo plano (SRC-006, ver «Contraste con la macro del Banco Agrario»). Pendiente contrastar con los demás Excel y las transcripciones. El AS-IS técnico (fórmulas, catálogos, plantilla, formato del plano) está en `tech/embargos.md`. Todo lo de abajo es **TO-BE solicitado** por el funcional por escrito: etiqueta `DOCUMENTADO`, no `CONFIRMADO`, porque la aprobación del documento sigue sin verificarse (Q-EMB-001). Lo que dice cómo se hace hoy está en `business/embargos.md`.

## Visión del módulo (TO-BE)

Un **módulo centralizado** en SAHISmart ERP, punto único de entrada (fase 1), que entrega sus datos maestros al motor de cálculo (fase 2) y a la descarga de archivo plano y novedades para pago y reportes (fase 3). Prioridad declarada: **Alta**, por implicaciones legales y por afectar directamente el pago de nómina.

## Flujo de la fase 1

1. **Recepción digital:** un solo escaneo en PDF (o descarga directa del correo, con anexos), sin imprimir. Archivo en carpeta institucional por año/mes, vinculado al registro.
2. **Registro** con formulario de 4 bloques generales y 2 condicionales.
3. **Validaciones** automáticas: colaborador, pagaré/duplicados, tercero contable, estructura bancaria, consecutivo y prelación.
4. **Notificación al colaborador** con vista previa y control de estado.
5. **Novedades posteriores** (levantamiento, suspensión, modificación, insolvencia, reactivación) desde la bandeja, sobre la medida existente.

## Capacidades

| ID | Capacidad | Fuente |
|---|---|---|
| CAP-EMB-01 | Registrar una solicitud (embargo judicial, alimentos o retención salarial) con trazabilidad documental | SRC-001 §A, §B |
| CAP-EMB-02 | Validar al colaborador en tiempo real contra la base principal (FCV/HIC) y autocompletar datos contractuales | SRC-001 §C.1 |
| CAP-EMB-03 | Evaluar prelación y mantener la cola de medidas por jerarquía legal y orden cronológico | SRC-001 §C.5 |
| CAP-EMB-04 | Notificar al colaborador por correo desde el sistema, con plantilla y trazabilidad | SRC-001 §D |
| CAP-EMB-05 | Revisión de calidad previa a liquidar por el profesional de nómina | SRC-001 §C.6 |
| CAP-EMB-06 | Registrar novedades posteriores sobre una medida existente (bandeja y ventana modal) | SRC-001 §E |
| CAP-EMB-07 | Capturar los datos del plano del Banco Agrario desde la fase 1 (bloque 5) | SRC-001 §B |
| CAP-EMB-08 | Solicitar la creación de terceros a Contabilidad sin frenar la radicación | SRC-001 §C.3 |
| CAP-EMB-09 | Bloquear la edición de campos críticos y dejar bitácora de cambios | SRC-001 obs. 4 |

## Formulario de registro

**Bloque 1 — colaborador (todos).** Identificación (búsqueda en tiempo real), apellidos y nombres (separados; editables solo si no existe en la base principal), cargo y tipo de contrato, estado del colaborador y fecha de retiro (solo cuando aplica).

**Bloque 2 — recepción y trazabilidad (todos).** ID consecutivo cronológico (automático, no editable), fecha y hora de radicación (servidor), fecha y hora de **recepción real** (obligatoria), enlace o ruta del soporte (obligatorio), tipo de novedad (en el alta, «Nuevo»).

**Bloque 3 — entidad y obligación (todos).** NIT (solo lectura), entidad/juzgado (maestro de terceros; si no existe, «Solicitar creación de tercero»), ¿pagaré/autorización diligenciado? (Sí/No/N/A), número de proceso o pagaré (obligatorio; valida duplicados), calidad del colaborador (deudor o codeudor), correo de la entidad.

**Bloque 4 — condiciones financieras (todos).**
- Tipo de descuento (dispara el bloque 5): 1 alimentos, 2 retención salarial, 3 embargo judicial.
- Subtipo o fórmula: cuota fija ($), porcentaje (sobre salario básico, devengado o excedente del SMMLV) o quinta parte del excedente del SMMLV.
- Valor de cuota o porcentaje; límite o tope de la medida (o «sin límite», p. ej. alimentos).
- ¿Afecta prestaciones sociales? Prima de servicios, cesantías, intereses de cesantías, vacaciones/liquidación final. Regla especial para primas de junio y diciembre.
- Observaciones.

**Bloque 5 — plano Banco Agrario (solo embargo judicial o alimentos).** 17 columnas del `.TXT`, mezcla de campos digitados en la fase 1, automáticos (hoja de vida, parámetros de la empresa) y calculados en la fase 2. Resumen de los que se capturan: oficina de destino, código de concepto (1 depósitos judiciales o 6 cuotas alimentarias), número de expediente, cuenta judicial, tipo y número de ID del demandante, apellidos y nombres (o razón social) del demandante, número de radicado del proceso. El detalle campo a campo está en SRC-001 y se consolidará con la fase 3.

## Reglas de negocio

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-001 | El consecutivo es único y no editable; define la prelación («primero en el tiempo, primero en el derecho») | `DOCUMENTADO` |
| RULE-EMB-002 | Se capturan por separado la fecha y hora de recepción real y la de radicación en sistema | `DOCUMENTADO` |
| RULE-EMB-003 | El soporte PDF es obligatorio y se vincula al registro | `DOCUMENTADO` |
| RULE-EMB-004 | Colaborador **activo**: se habilita la radicación y la prelación. Se puede registrar aunque esté en incapacidad, licencia o vacaciones (la suspensión temporal ocurre en la fase 2) | `DOCUMENTADO` |
| RULE-EMB-005 | **Practicante/aprendiz:** se registra, sin aplicar descuento, con la etiqueta «Activo Practicante». Es parametrizable ante cambios normativos | `DOCUMENTADO` |
| RULE-EMB-006 | **Liquidado, retirado o fallecido:** alerta, trae la fecha de retiro, asigna «No Aplica Retirado/Fallecido»; si el motivo es fallecimiento, lo trae y genera el flujo de carta de respuesta a la entidad | `DOCUMENTADO` |
| RULE-EMB-007 | **No registrado** en la base principal: campos editables para nombre y empresa (verificada antes en las demás bases del grupo), estado «No Aplica Sin vínculo laboral» o traslado a la empresa respectiva, para dejar trazabilidad y responder | `DOCUMENTADO` |
| RULE-EMB-008 | Retención salarial con pagaré o autorización **no diligenciado**: estado «No Aplica Documentación Incompleta» y solicitud de documento a la entidad | `DOCUMENTADO` |
| RULE-EMB-009 | Si el proceso o pagaré ya existe activo para el mismo colaborador: alerta «Medida ya existente»; solo se guarda como trazabilidad, sin duplicar el descuento | `DOCUMENTADO` |
| RULE-EMB-010 | Tercero inexistente: se guarda en «Pendiente por Tercero» y se avisa a Contabilidad, conservando el orden cronológico | `DOCUMENTADO` |
| RULE-EMB-011 | Banco Agrario: radicado de 23 dígitos exactos; cuenta judicial de 12; expediente de 3 (posiciones 19 a 21 del radicado, editable); oficina de destino de 4 (homologación DANE–Banco Agrario desde los 5 primeros dígitos de la cuenta, editable) | `DOCUMENTADO` |
| RULE-EMB-012 | Demandante con NIT: se exigen nombre y apellido (se divide la razón social); no se guarda si falta alguno, porque el banco rechaza apellidos en blanco | `DOCUMENTADO` |
| RULE-EMB-013 | Jerarquía legal: nivel 1 alimentos; nivel 2 retenciones salariales y libranzas; nivel 3 embargos judiciales civiles o ejecutivos. Entre iguales, el consecutivo más antiguo | `DOCUMENTADO` |
| RULE-EMB-014 | Si entra una medida de mayor jerarquía y las vigentes copan la capacidad legal de descuento, la de menor jerarquía pasa automáticamente a «En Cola» | `DOCUMENTADO` |
| RULE-EMB-015 | El estado de la medida lo asigna el sistema (semáforo en la bandeja); no se digita en el formulario | `DOCUMENTADO` |
| RULE-EMB-016 | La notificación al colaborador se envía desde el sistema con vista previa; guarda fecha, hora, usuario y soporte. La medida pasa a «Notificado Pendiente Aprobación Profesional» | `DOCUMENTADO` |
| RULE-EMB-017 | El profesional de nómina aprueba el registro antes de que la medida entre al motor de la fase 2 | `DOCUMENTADO` |
| RULE-EMB-018 | **Levantamiento:** «Terminado Levantado»; detiene todo descuento futuro aunque quede saldo y activa la siguiente medida en cola | `DOCUMENTADO` |
| RULE-EMB-019 | **Suspensión** (solicitud de cooperativa o entidad): «Suspendido» durante el periodo del oficio o hasta orden de reactivación; libera cupo para medidas en cola | `DOCUMENTADO` |
| RULE-EMB-020 | **Auto de insolvencia:** «Suspendido por Insolvencia» sobre ejecutivos y libranzas, respetando excepciones legales como alimentos, hasta el acuerdo o la liquidación patrimonial | `DOCUMENTADO` |
| RULE-EMB-021 | **Modificación** de cuota o cuenta: actualiza condiciones con historial y soporte | `DOCUMENTADO` |
| RULE-EMB-022 | Las novedades posteriores no notifican al colaborador por correo | `DOCUMENTADO` |
| RULE-EMB-023 | Al llegar el saldo a $0, la medida pasa a «Terminado» | `DOCUMENTADO` |
| RULE-EMB-024 | Una vez notificado el colaborador o iniciada la liquidación, no se edita el radicado, la cuenta judicial, la fórmula ni la prelación; todo cambio deja usuario, fecha y hora | `DOCUMENTADO` |

## Estados mencionados (no es un catálogo cerrado)

Pendiente Notificar (Radicado Pendiente Notificar), Pendiente Aprobación (Notificado Pendiente Aprobación Profesional), Activo, En Cola, Suspendido, Suspendido por Insolvencia, Terminado, Terminado Levantado, No Aplica (con variantes: Documentación Incompleta, Retirado/Fallecido, Sin vínculo laboral) y Pendiente por Tercero. Ver Q-EMB-007.

## Datos y migración (observaciones del funcional)

- Carga inicial controlada de embargos y retenciones vigentes desde el Excel histórico, conservando la fecha y hora originales (prelación), el saldo real y los datos del plano.
- Parametrizar: homologación DANE–oficina de destino del Banco Agrario, oficina de origen fija (30) y SMMLV vigente por año.

## Fuera del alcance de la fase 1

Motor de cálculo, topes inembargables y pausa de descuentos (fase 2); archivo plano `.TXT`, consolidado para cooperativas/ICETEX y reporte a Jurídico Laboral (fase 3).

# Fase 2 — Liquidación normativa y control de saldos (SRC-002)

Motor automático de liquidación conectado a las medidas de la fase 1, que alimenta los reportes de la fase 3. Elimina la plantilla de Excel, la descarga de sábanas de prenómina y la reversión empleado por empleado. Prioridad declarada: **Alta / Crítica**.

## Capacidades

| ID | Capacidad |
|---|---|
| CAP-EMB-10 | Leer las medidas en estado «Activo» al ejecutar nómina, vacaciones, prima, cesantías o liquidación de contrato |
| CAP-EMB-11 | Calcular base embargable y valor a descontar según subtipo (cuota fija, porcentaje, quinta parte) |
| CAP-EMB-12 | Resolver prelación y concurrencia de medidas, con desplazamiento a «En Cola» |
| CAP-EMB-13 | Proteger el mínimo vital (50 % del ingreso o 1 SMMLV) y pausar descuentos voluntarios en cascada |
| CAP-EMB-14 | Controlar saldos y terminar la medida automáticamente |
| CAP-EMB-15 | Bandeja consolidada de revisión y aprobación (punto de control antes del cierre) |
| CAP-EMB-16 | Informe de inactividades temporales por embargos |

## Cálculo (secuencia)

1. Sumar los conceptos salariales **parametrizados como base**: sueldo, recargos, horas extras, disponibilidades, retroactivos salariales, bonificaciones salariales, comisiones, vacaciones pagadas y prestaciones cuando aplique. Se excluyen auxilio de transporte, auxilios no salariales e incapacidades/licencias (IGE, LMA, IRL).
2. Restar las deducciones obligatorias de ley (salud, pensión, FSP, retención en la fuente).
3. Calcular la cuota según el subtipo y validar el tope de protección.
4. Si el neto queda bajo el tope, pausar descuentos voluntarios de menor prelación hasta restablecerlo.

Fórmulas por subtipo: **cuota fija** = valor de la orden; **porcentaje** = base embargable × % ordenado; **quinta parte** (Art. 155 CST) = (base embargable − SMMLV/30 × días laborados) / 5, con resultado mínimo 0.

## Reglas de negocio

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-025 | Ausentismo que cubre todo el periodo (≥ 30 días o los días de la agenda) por IGE, LMA o IRL: se suspende el descuento solo en esa agenda, sin cambiar el estado maestro; queda causal «No descontado por incapacidad/licencia total» para el reporte jurídico | `DOCUMENTADO` |
| RULE-EMB-026 | Esa suspensión **no libera** el cupo de medidas «En Cola» (tampoco hay salario para la siguiente) | `DOCUMENTADO` |
| RULE-EMB-027 | Practicante/aprendiz: valor $0 y registro al reporte de novedades de la fase 3. El parámetro debe ser configurable en el maestro de conceptos | `DOCUMENTADO` |
| RULE-EMB-028 | Vacaciones inter-periodo: se suma a la base y al neto de referencia el valor proporcional de las vacaciones del mes liquidadas en otro periodo, para calcular sobre los 30 días reales | `DOCUMENTADO` |
| RULE-EMB-029 | Con ausentismo parcial, el SMMLV se ajusta proporcionalmente a los días realmente laborados (quinta parte) | `DOCUMENTADO` |
| RULE-EMB-030 | Embargos judiciales: el neto a pagar debe ser **≥ 50 %** del devengado (o de la base embargable según parametrización) | `DOCUMENTADO` |
| RULE-EMB-031 | Retenciones salariales (libranzas, cooperativas): el neto debe ser como mínimo **1 SMMLV**; si el 50 % del devengado supera 1 SMMLV, se garantiza ese 50 % | `DOCUMENTADO` |
| RULE-EMB-032 | Nivel 1 (alimentos, hasta 50 % del salario y prestaciones, Art. 156 CST) que absorbe la capacidad de descuento desplaza a «En Cola» las medidas de nivel 2 y 3 | `DOCUMENTADO` |
| RULE-EMB-033 | Concurrencia parcial: si varias medidas compatibles no agotan el tope legal, se liquidan todas respetando la prelación hasta agotarlo | `DOCUMENTADO` |
| RULE-EMB-034 | Cascada inversa de descuentos voluntarios, solo para la agenda actual: 1.º aportes voluntarios y ahorros, 2.º créditos y préstamos de terceros o cooperativa no libranza, 3.º cafetería y parqueadero. **Seguros, exequias y membresías no se inactivan** | `DOCUMENTADO` |
| RULE-EMB-035 | Toda pausa deja la marca «Pausa Temporal por Tope de Embargo», genera el informe de inactividades y se reactiva automáticamente | `DOCUMENTADO` |
| RULE-EMB-036 | Prestaciones y liquidación de contrato: se lee «¿Aplica en prestaciones sociales?» de la fase 1; si es Sí, se aplica respetando al menos 50 % neto de la prestación (alimentos o cooperativas autorizadas por ley) | `DOCUMENTADO` |
| RULE-EMB-037 | Si la cuota calculada supera el saldo actual, se descuenta solo el saldo restante | `DOCUMENTADO` |
| RULE-EMB-038 | Al llegar el saldo a $0, la medida pasa a «Terminado» («Terminado Cumplimiento de Límite») y se activa la siguiente en cola por jerarquía y orden cronológico, avisando al profesional | `DOCUMENTADO` |
| RULE-EMB-039 | **El saldo no se descuenta en prenómina ni al reversar a estado Inicial**: solo se afecta en el cierre definitivo de la nómina. Corrige el error actual de doble resta | `DOCUMENTADO` |
| RULE-EMB-040 | «Aprobar y Bloquear Liquidación de Embargos»: bloquea modificaciones del periodo, habilita el cierre definitivo y transfiere los valores cerrados a la fase 3 | `DOCUMENTADO` |

## Bandeja consolidada de revisión

Por colaborador muestra: base embargable depurada, valor calculado, regla de prelación aplicada, alertas de tope (50 % o 1 SMMLV), descuentos voluntarios pausados y saldo proyectado.

## Recomendación del funcional

El parámetro «base de cálculo» del maestro de la fase 1 debería permitir elegir sobre qué se aplica el porcentaje de alimentos: (a) excedente del SMMLV, (b) total devengado embargable o (c) devengado menos deducciones de ley (salud, pensión y retefuente). Los jueces de familia suelen ordenar 30 % o 40 % «previo descuentos de ley» o sobre el total devengado.

# Fase 3 — Pago y reporte a entidades (SRC-003)

Paso final automatizado: conecta lo capturado en la fase 1 con lo calculado en la fase 2. Se ejecuta **al cerrar la nómina** (ordinaria, vacaciones, primas o liquidación de contrato). Prioridad declarada: **Alta (crítica para salida en vivo)**.

## Capacidades

| ID | Capacidad |
|---|---|
| CAP-EMB-17 | Generar el archivo plano `.TXT` del Banco Agrario con un clic, más un Excel espejo para revisión |
| CAP-EMB-18 | Validación previa con «semáforo de errores» que bloquea la exportación e indica empleado y campo |
| CAP-EMB-19 | Bandeja consolidada de retenciones por tercero (cooperativas, fondos, ICETEX) con relación detallada |
| CAP-EMB-20 | Envío de comprobante y relación a cada entidad, integrado con Tesorería o en lote por contingencia |
| CAP-EMB-21 | Actualizar saldos y reactivar descuentos pausados tras el cierre |
| CAP-EMB-22 | Bandeja de medidas no aplicadas y oficios de respuesta con visto bueno de Jurídico Laboral |
| CAP-EMB-23 | Adjuntar comprobante de transferencia o número de título judicial al expediente de la medida |

## Reglas de negocio

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-041 | El `.TXT` incluye los descuentos efectivamente aplicados por embargo judicial o cuota alimentaria con canal Depósito Judicial; excluye medidas en cola, suspendidas o con valor $0, **sin dejar filas en blanco** | `DOCUMENTADO` |
| RULE-EMB-042 | Estructura oficial de 17 columnas: REGISTRO, OFICINA DE ORIGEN, OFICINA DE DESTINO, CODIGO DEL CONCEPTO, NUMERO DEL EXPEDIENTE, CUENTA JUDICIAL, NUMERO DE CUENTA DE AHORROS, VALOR DEL DEPOSITO, tipo e identificación del demandante, tipo e identificación del demandado, apellido y nombre del demandante, apellido y nombre del demandado, NUMERO DEL PROCESO | `DOCUMENTADO` |
| RULE-EMB-043 | Sanitización de apellidos y nombres (demandante y demandado): mayúsculas, sin tildes ni diéresis, Ñ→N, sin puntos, comas ni caracteres especiales | `DOCUMENTADO` |
| RULE-EMB-044 | El semáforo bloquea la descarga si hay: cuenta judicial vacía o distinta de 12 dígitos; proceso vacío o distinto de 23; oficina de origen distinta de 30 u oficina de destino vacía o distinta de 4 dígitos; concepto fuera del catálogo (1 depósitos judiciales, 6 cuotas alimentarias); expediente vacío o distinto de 3; tipo o número de identificación, apellido o nombre vacíos en demandante o demandado; valor del depósito ≤ $0 | `DOCUMENTADO` |
| RULE-EMB-045 | Se descarga junto al `.TXT` un Excel espejo con el mismo contenido para que Nómina y Tesorería lo revisen antes de cargarlo en el portal del banco | `DOCUMENTADO` |
| RULE-EMB-046 | Al confirmar el cierre definitivo (aprobado en la fase 2), las retenciones salariales del periodo se agrupan por tercero (NIT) con la relación de colaboradores descontados: cédula, nombre, pagaré o crédito, valor de cuota y saldo pendiente, y el correo parametrizado en el bloque 3 de la fase 1 | `DOCUMENTADO` |
| RULE-EMB-047 | **Escenario 1:** cuando Tesorería confirma el pago y asocia el comprobante de egreso al tercero, el sistema envía automáticamente el correo con comprobante y relación | `DOCUMENTADO` |
| RULE-EMB-048 | **Escenario 2 (contingencia):** si Tesorería entrega los soportes por fuera, se adjunta el PDF por tercero en la bandeja y el botón «Notificar Entidades Seleccionadas» envía el lote, con usuario, fecha, hora y estado de envío en el historial | `DOCUMENTADO` |
| RULE-EMB-049 | Los saldos pendientes se actualizan solo tras la validación definitiva de la fase 2 y el cierre oficial de nómina | `DOCUMENTADO` |
| RULE-EMB-050 | Saldo en $0: la medida pasa de Activo a «Terminado / Cumplido» y se activa de inmediato la siguiente en cola | `DOCUMENTADO` |
| RULE-EMB-051 | Confirmada la dispersión o el cierre, se reactivan automáticamente para el mes siguiente todos los descuentos voluntarios pausados en la fase 2 | `DOCUMENTADO` |
| RULE-EMB-052 | Al cierre del periodo, se consolidan las medidas vigentes o radicadas en el mes sin descuento efectivo: incapacidad de 30 días, licencia de maternidad o paternidad, retiro, inexistencia en bases de datos, insolvencia o prelación «En Cola» | `DOCUMENTADO` |
| RULE-EMB-053 | Los oficios de respuesta se pre-diligencian con las plantillas avaladas por Jurídico Laboral (colaborador, radicado o pagaré, motivo exacto de no aplicación y correo del juzgado o entidad) | `DOCUMENTADO` |
| RULE-EMB-054 | Jurídico Laboral revisa y aprueba cada carta; solo entonces se envía por correo con fecha, hora, usuario aprobador y soporte en el historial | `DOCUMENTADO` |
| RULE-EMB-055 | Si en el mes se pagan vacaciones anticipadas, prima o liquidación de contrato, se genera el archivo del banco y el reporte a entidades **por cada proceso cerrado**, sin duplicar pagos al consolidar el mes | `DOCUMENTADO` |

## Recomendación del funcional

Habilitar en la consulta de cada medida un espacio para que Tesorería o Nómina adjunten el comprobante de transferencia o el número de título judicial del Banco Agrario, de modo que el expediente quede 100 % digital para revisiones o requerimientos de jueces.

# Contraste con el instructivo (SRC-016)

El instructivo es el soporte operativo del área y las fases lo citan como base. Confirma casi todo lo anterior y aporta reglas más finas, sobre todo en cómo **concurren** varias medidas y cómo se **ajusta** el descuento. Etiqueta: `DOCUMENTADO` (instructivo), con ejemplos resueltos como evidencia de cómo se aplica.

## Reglas adicionales

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-056 | Solo la **quinta parte** depende de los días laborados; el porcentaje y la cuota fija no. En retenciones tampoco, porque su base no incluye los ausentismos | `DOCUMENTADO` (ejemplos 1, 3, 4, 7) |
| RULE-EMB-057 | La quinta usa el SMMLV multiplicado por los **días realmente laborados** (días de nómina sin incapacidad), no el SMMLV completo | `DOCUMENTADO` (ejemplos 3 y 6) |
| RULE-EMB-058 | **Concurrencia permitida:** una retención y un embargo (o dos embargos) se aplican juntos si la suma no supera el 50 % de la base embargable | `DOCUMENTADO` (ejemplos 5 y 6) |
| RULE-EMB-059 | **Dos retenciones:** la combinación cuota fija + retención del 50 % solo es válida si la primera en llegar fue la cuota fija; dos cuotas fijas se permiten mientras no excedan el 50 % | `DOCUMENTADO` (ejemplo 9) |
| RULE-EMB-060 | **Ajuste al mínimo de 1 SMMLV:** si el neto queda bajo 1 SMMLV, el descuento de la retención se reduce en la diferencia (SMMLV − neto) | `DOCUMENTADO` (ejemplos 7, 8, 9) |
| RULE-EMB-061 | Antes de reducir la retención, se inactiva el descuento voluntario que corresponda (p. ej. cooperativa) y su valor se suma al neto; si el embargo es judicial y el neto queda bajo el 50 %, los aportes voluntarios no se descuentan | `DOCUMENTADO` (ejemplos 1 y 9) |
| RULE-EMB-062 | **Modificación de una medida:** se carga el consecutivo inicial, se guarda historial, se inactiva el registro inicial y se inicia la nueva solicitud | `DOCUMENTADO` (Anexo 1) |
| RULE-EMB-063 | Al agotarse el saldo, se verifica que continúen los descuentos que estaban «En cola» según la prelación | `DOCUMENTADO` (Parte 2, actividad 8) |
| RULE-EMB-064 | Alertas requeridas: cuando un descuento cambia de «Activo» a «En cola», y cuando el cálculo supera el saldo (se descuenta solo el saldo restante) | `DOCUMENTADO` (Parte 2) |
| RULE-EMB-065 | El sistema entrega mensualmente un **estado de saldos** de las medidas | `DOCUMENTADO` (Anexo 2) |
| RULE-EMB-066 | En prestaciones sociales, el valor descontado **también reduce el saldo** del límite de la medida, y el colaborador debe recibir el 50 % neto de la prestación | `DOCUMENTADO` (Anexo 2) |
| RULE-EMB-067 | Informes pedidos: registro mensual en Excel; medidas del mes por estado del empleado (con las pendientes en cola); novedad de pago separada para retenciones y para juzgados; plano del Banco Agrario; notificación al colaborador | `DOCUMENTADO` (Anexo 1) |

## Catálogos que el instructivo fija

- **Estado de la medida (cuadro 1):** Nuevo, Modificación, En cola, Insolvencia, Suspensión y/o Levantamiento, Terminado.
- **Estado del empleado (cuadro 2):** Activo, Liquidado, No registra en ninguna base, Practicante, Fallecido.
- **Prelación (cuadro 3):** alimentos primero y envía a «En cola» a los demás; la retención salarial va sobre el embargo judicial, salvo alimentos.
- **Base embargable (cuadro 8):** 22 conceptos de SAHI, detallados en `tech/embargos.md`.

## Actualización de preguntas anteriores

- **Q-EMB-005 (topes por naturaleza):** respondida por el instructivo y los ejemplos. Embargo judicial: neto ≥ 50 % de lo devengado. Retención salarial: neto ≥ 1 SMMLV, o ≥ 50 % si el 50 % supera 1 SMMLV. Falta confirmarlo con el funcional.
- **Q-EMB-007 (catálogo de estados):** el cuadro 1 da seis estados de la medida y el cuadro 2 cinco del empleado. Los demás estados (pendientes, subestados) salen de las fases; hay que reconciliarlos.
- **Q-EMB-015 (base de la quinta):** la plantilla calcula la quinta sobre una base que **no resta** salud, pensión ni retención en la fuente; la fase 2 sí lo plantea (paso 2). Son dos reglas distintas.
- **Q-EMB-018 (prestaciones y saldo):** el Anexo 2 dice que el valor descontado en prestaciones se tiene en cuenta para el saldo, sin precisar el momento. Sigue abierta.
- **Q-EMB-019 (50 % en prestaciones):** el instructivo lo aplica a toda retención o embargo sobre prestaciones, no solo a alimentos y cooperativas.

# Contraste con la macro del Banco Agrario (SRC-006)

La macro y las instrucciones del banco que trae el libro son la fuente más concreta del plano de depósitos judiciales. El formato físico completo está en `tech/embargos.md`. Aquí quedan las reglas y las diferencias que afectan lo que pide la fase 3.

## Reglas adicionales

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-068 | El archivo es de **ancho fijo (200 caracteres)** y tiene una línea de cabecera (consignante y total de registros) seguida de una línea por depósito | `OBSERVADO` (macro) |
| RULE-EMB-069 | Nombre del archivo: `GD` + fecha (AAAAMMDD) + identificación del consignante + `_` + consecutivo del archivo por día | `OBSERVADO` (macro) |
| RULE-EMB-070 | Cada archivo lleva el consignante (el pagador): tipo y número de identificación, apellidos y nombres, y la fecha de cargue en cada línea | `DOCUMENTADO` (banco) |
| RULE-EMB-071 | La cuenta de ahorros del beneficiario solo aplica a cuotas alimentarias; en los demás conceptos va en 0. Si hay orden de pago permanente vigente, el banco abona directo; si no, el depósito queda para autorización del despacho | `DOCUMENTADO` (banco) |
| RULE-EMB-072 | Si el pago es por PSE, la oficina de origen es siempre 30 | `DOCUMENTADO` (banco) |
| RULE-EMB-073 | Apellidos y nombres: máximo 20 caracteres cada uno, sin caracteres especiales, tildes, números, puntos ni comas | `DOCUMENTADO` (banco) |
| RULE-EMB-074 | Los errores 30 y 33 del banco sobre el número de proceso se resuelven con el despacho judicial o ente coactivo: la creación del proceso es responsabilidad exclusiva de ellos | `DOCUMENTADO` (banco) |
| RULE-EMB-075 | La oficina de destino se valida contra el archivo vigente de cuentas judiciales activas que publica el banco | `DOCUMENTADO` (banco) |

## Qué hace mejor el semáforo de la fase 3 que la macro

La macro solo bloquea campos vacíos y valores negativos. Rellena y **corta sin avisar** (en los números, los dígitos de la derecha), no valida longitudes exactas, el catálogo de conceptos ni el valor en cero, y muestra el resumen de ajustes cuando el archivo ya está escrito. El semáforo que pide la fase 3 (RULE-EMB-044) cubre esos huecos, y conviene que **bloquee** en lugar de truncar.

## Actualización de preguntas anteriores

- **Q-EMB-024 (formato físico):** respondida por la macro: ancho fijo de 200, cabecera, nombre y relleno descritos en `tech/embargos.md`. Falta confirmar con Tesorería que el banco lo acepta tal cual.
- **Q-EMB-025 (oficina de origen):** el banco fija 30 cuando el pago es por PSE; no dice nada de otros canales de pago.
- **Q-EMB-028 y Q-EMB-036 (otros canales y plano de pines):** hay dos formas de emitir: por archivo (PSE, la de la macro) y por PIN, que usa la estructura de «Estructura pines» y tiene su propio concepto (4, remates). Falta saber cuál se usa y si el PIN sigue vigente.
- **Q-EMB-036 (códigos):** el banco usa NIT = 3, como la fase 1; el instructivo (cuadro 7) dice NIT = 2, probablemente desactualizado. El concepto 1 se llama «Depósitos judiciales» y el 6 «Cuotas alimentarias», como en la fase 1 (el instructivo los llamaba «Ejecutivo» y «Alimentos»).

# Contraste con la prenómina de septiembre 2026 (SRC-005)

El libro mensual muestra cómo se concilia hoy lo que las fases piden automatizar. Estructura y fórmulas en `tech/embargos.md`. Etiqueta: `OBSERVADO`.

## Reglas adicionales

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-076 | El saldo de cada medida se lleva **por periodo** y baja con **todo lo descontado en el mes en todos los procesos** (nómina, prima y cesantías, tanto embargo como retención) | `OBSERVADO` |
| RULE-EMB-077 | Conciliación por medida: valor liquidado frente al valor cargado en el informe de SAHI, con diferencia, para embargos y para retenciones. Además, el total de embargos y retenciones debe ser igual en la liquidación y en el cuadro de control | `OBSERVADO` |
| RULE-EMB-078 | Un colaborador puede tener **varias medidas** a la vez; cada una lleva su propio valor y la suma debe cuadrar con el total del colaborador | `OBSERVADO` |
| RULE-EMB-079 | Después de la prenómina se revisan los netos: los menores a 1 SMMLV son por juzgados y deben recibir el 50 %; y se revisan los cambios de neto por **retención en la fuente** | `OBSERVADO` |
| RULE-EMB-080 | Al montar el mes se revisan las medidas con saldo negativo o cercano a cumplir el límite, los levantamientos del mes y las medidas en cola | `OBSERVADO` |
| RULE-EMB-081 | Las medidas con estado «no registra», inactivo o liquidado se revisan en todas las bases del grupo antes de dar respuesta | `OBSERVADO` |

## Actualización de preguntas anteriores

- **Q-EMB-032 (cupo libranza depurado):** la plantilla de 2026 ya usa las tres columnas correctas ((salario + bonificación base + bonificación de promoción integral) − 8 %) / 2. El error de repetir una columna estaba solo en la hoja anterior del instructivo. Falta saber qué regla es.
- **Q-EMB-041 (SMMLV):** la plantilla de 2026 escribe el SMMLV de ese año (1.750.905) dentro de la fórmula, como la anterior escribía el de 2024.
- **Q-EMB-040 (conceptos base):** la fórmula de 2026 agrega a la base las vacaciones, los referidos y membresías y las horas adicionales «RED»; sigue excluyendo transporte, auxilio de alimentación y bonificación no salarial.
- **Q-EMB-007 (estados):** en la práctica el estado de cada medida vive en el texto libre de «Observaciones» (nuevo, levantamiento, insolvencia, no se descuenta del mes). Confirma que el sistema necesita un estado explícito.
- **Q-EMB-004 (cubo):** el cuadro de control resuelve el saldo con sus propias columnas mensuales; el cubo sería solo una consulta de verificación.

## Qué automatizaría el módulo de lo que hoy es manual en este libro

Montar la hoja de liquidación copiando la sábana completa (≈ 5.600 colaboradores para ≈ 90 medidas del mes), traer valores con búsquedas por cédula (que fallan con varias medidas por colaborador), conciliar contra los informes de SAHI, arrastrar saldos de mes a mes y mantener el estado de cada medida en texto libre.

## Open questions

Las preguntas están numeradas en `business/embargos.md` (Q-EMB-###). Nuevas de esta fase:

- [resolved] **Q-EMB-007** — ¿Cuál es el catálogo oficial de estados y sus transiciones permitidas? El documento mezcla estados y subestados.
- [open] **Q-EMB-008** — «Reactivación de medida suspendida» aparece como tipo de novedad pero no tiene efecto descrito. ¿Qué estado deja y quién la autoriza?
- [resolved] **Q-EMB-009** — «Tipo de novedad» del formulario de alta solo lista «Nuevo». ¿Hay otros tipos de alta (p. ej. reenvío)?
- [resolved] **Q-EMB-010** — ¿De dónde sale la «fecha límite de corte de prenómina» que se pone en el correo al colaborador? ¿Es un parámetro del calendario de nómina?
- [resolved] **Q-EMB-011** — El texto cita el plazo de 3 días del Art. 593 CGP para consignar. ¿El sistema debe alertar su vencimiento? No se pide explícitamente.
- [resolved] **Q-EMB-012** — La plantilla del correo al colaborador y el cuerpo de las cartas de respuesta (retirado, fallecido, documentación incompleta): ¿hay textos oficiales?
- [open] **Q-EMB-013** — Los ejemplos de oficios del documento están sin completar (marcadores `XXXX`). ¿Se pueden aportar para validar los campos?
- [resolved] **Q-EMB-014** — ¿El orden por prelación se aplica entre medidas de empresas distintas del grupo, o solo dentro de la empresa pagadora?

Nuevas de la fase 2 (SRC-002):

- [resolved] **Q-EMB-015** — Paso 2 del cálculo resta las deducciones de ley, y el paso 3 aplica la quinta parte «sobre la base depurada». ¿La base de la quinta parte es antes o después de esas deducciones? Cambia el valor descontado.
- [resolved] **Q-EMB-016** — El tiempo mensual de la tarea actual aparece como 2 días/hombre (cómo funciona hoy) y 3,5 días (impacto). ¿Cuál es el dato correcto? (relacionado con Q-EMB-002).
- [resolved] **Q-EMB-017** — ¿Cuándo se reactivan los descuentos pausados: al ejecutar el cierre de nómina (§D) o al abrir el siguiente periodo (observación 5)? Son momentos distintos.
- [resolved] **Q-EMB-018** — En prestaciones y liquidación de contrato, el valor se descuenta «inmediatamente del saldo» (§E), pero la regla de saldos dice que solo se descuenta en el cierre definitivo (§F.3). ¿Qué prevalece para esos procesos?
- [resolved] **Q-EMB-019** — El 50 % neto de prestaciones se menciona para alimentos y cooperativas. ¿Qué pasa con embargos civiles o ejecutivos sobre prestaciones?
- [resolved] **Q-EMB-020** — ¿El orden de la cascada de descuentos voluntarios es fijo o configurable por institución? El texto dice «prioridad institucional» pero da ejemplos.
- [open] **Q-EMB-021** — Estado final por saldo en $0: «Terminado» (§F) o «Terminado Cumplimiento de Límite» (observación 6). ¿Son el mismo? (relacionado con Q-EMB-007).
- [open] **Q-EMB-022** — Ausentismo parcial (menos de 30 días): el SMMLV se prorratea. ¿Alguna incapacidad por enfermedad común de pocos días cambia el orden de prelación o solo la base?
- [answered] **Q-EMB-023** — ¿La recomendación sobre la base de cálculo del porcentaje (excedente, devengado o devengado menos deducciones) se acepta? Si sí, hay que ampliar el campo «porcentaje» del formulario de la fase 1, que hoy lista solo salario básico, devengado o excedente.

Nuevas de la fase 3 (SRC-003):

- [resolved] **Q-EMB-024** — El texto da las 17 columnas del `.TXT` pero no el formato físico: separador, longitud o alineación de cada campo, codificación, nombre del archivo y códigos de tipo de identificación (p. ej. «NIT (3)»). ¿Hay especificación del banco o se toma de la macro (SRC-006)?
- [resolved] **Q-EMB-025** — La validación exige oficina de origen igual a 30, pero los pagos salen de cuentas de FCV, HIC y Montañas Azules. ¿La oficina de origen es única para todas las empresas o varía por cuenta pagadora?
- [open] **Q-EMB-026** — El escenario 1 supone que el módulo de Tesorería de SAHISmart confirma el pago y asocia el comprobante de egreso. ¿Ese módulo existe hoy o es contingencia permanente (escenario 2)?
- [open] **Q-EMB-027** — ¿Qué plantillas de oficio avaló Jurídico Laboral? ¿Una por motivo (incapacidad, licencia, retiro, inexistencia, insolvencia, en cola)? (relacionado con Q-EMB-012).
- [open] **Q-EMB-028** — «Canal Depósito Judicial» implica que hay otros canales de pago para embargos judiciales o alimentos. ¿Cuáles y cómo se pagan?
- [open] **Q-EMB-029** — Estado final por saldo en $0: aquí «Terminado / Cumplido»; en las otras fases «Terminado» y «Terminado Cumplimiento de Límite». Unificar en el catálogo (Q-EMB-007, Q-EMB-021).
- [open] **Q-EMB-030** — La reactivación aquí es «para el mes siguiente» tras el cierre. Sumada a Q-EMB-017, hay tres redacciones distintas del momento de reactivar.
- [open] **Q-EMB-031** — ¿Cada tipo de proceso cerrado (vacaciones, prima, liquidación de contrato) genera un lote independiente con su propio archivo y reporte? ¿Quién dispara cada uno?

Nuevas del contraste con el instructivo (SRC-016):

- [resolved] **Q-EMB-032** — «Cupo libranza depurado» = ((salario + bonificación base + bonificación de promoción integral) − 8 %) / 2. La fase 2 no lo menciona. ¿Qué regla de negocio es, a qué medidas aplica y cuándo? Además la fórmula de la hoja repite la bonificación base en el primer término: ¿error de la plantilla?
- [resolved] **Q-EMB-033** — El cuadro 4 define la quinta como (base − SMMLV)/5, sin días; los ejemplos y la fase 2 prorratean el SMMLV por días laborados. ¿Se confirma la versión prorrateada (RULE-EMB-057) y qué cuenta exactamente como «día laborado» cuando hay vacaciones de otro periodo?
- [answered] **Q-EMB-034** — El cuadro 3 dice que el embargo judicial se aplica «siempre y cuando no tenga alimentos o retención salarial», pero el ejemplo 5 aplica retención y embargo juntos. ¿Cuál rige: exclusión o concurrencia bajo el tope?
- [open] **Q-EMB-035** — Dos retenciones: ¿qué ocurre si llega primero la del 50 % y después una cuota fija? Se asume «En cola», pero no está escrito.
- [open] **Q-EMB-036** — «Estructura pines» describe un plano distinto del de 17 columnas (código y nombre del juzgado, concepto, proceso, documentos, valor de la operación, comisión, IVA y total a pagar). ¿Cuál está vigente? Además: tipo de embargo es «1 Ejecutivo, 6 Alimentos» (cuadro 6) frente a «1 Depósitos judiciales, 6 Cuotas alimentarias» (fase 1), y el NIT es código 2 en el cuadro 7 frente a «NIT (3)» en la fase 1. Se resuelve con la macro (SRC-006) y Q-EMB-024.
- [resolved] **Q-EMB-037** — Para retenciones salariales el instructivo pide banco, número y tipo de cuenta de la entidad; el formulario de la fase 1 solo tiene NIT, tercero y correo. ¿Esos datos viven en el maestro de terceros?
- [answered] **Q-EMB-038** — Liquidación de contrato: el Anexo 2 dice aplicar el porcentaje o valor solicitado y «tener en cuenta el saldo que viene», sin mencionar los topes del 50 % o 1 SMMLV; la Parte 2 dice seguir los mismos pasos. ¿Los topes aplican en liquidación de contrato?
- [open] **Q-EMB-039** — Prestaciones afectadas: el instructivo lista solo prima y cesantías; la fase 1 agrega intereses de cesantías y vacaciones o liquidación final. ¿Cuáles son?
- [resolved] **Q-EMB-040** — Los conceptos base incluyen viáticos de alimentación y actividades adicionales, y excluyen auxilio de alimentación y bonificación no salarial. Además el cuadro 8 lista prima de servicios y cesantías como conceptos base. ¿Quién mantiene esa parametrización y se confirma la lista?
- [open] **Q-EMB-041** — La plantilla escribe el SMMLV de 2024 y 30 días dentro de las fórmulas. Se parametriza por año (ya está en las observaciones de la fase 1): ¿quién actualiza el valor y desde qué fecha rige?
- [resolved] **Q-EMB-042** — La hoja oculta es una versión anterior de la plantilla de liquidación. ¿Se puede descartar o contiene reglas que la hoja vigente ya no tiene?

Nuevas del contraste con la macro (SRC-006):

- [resolved] **Q-EMB-043** — Número del expediente: el banco pide hasta 10 dígitos (primeros o últimos 10 del proceso) y la fase 1 pide 3 (posiciones 19 a 21 del radicado). La macro reserva 10 y la fila de ejemplo del libro usa 3. ¿Cuál se envía realmente y qué acepta el banco?
- [resolved] **Q-EMB-044** — Cuenta de ahorros: el banco la define como la del **beneficiario**, solo para cuotas alimentarias (0 en los demás); la fase 1 la define como la cuenta pagadora de la empresa. ¿Quién captura la cuenta del beneficiario y cómo se maneja la orden de pago permanente?
- [resolved] **Q-EMB-045** — Valor del depósito: la fase 1 dice entero sin decimales; el banco y la macro usan dos decimales. ¿Los descuentos de nómina pueden traer decimales?
- [resolved] **Q-EMB-046** — Cuenta judicial: el banco admite 11 o 12 dígitos; las fases piden 12 exactos y la macro rellena con ceros a la izquierda, lo que alteraría una cuenta de 11 dígitos. ¿Hay cuentas de 11 dígitos entre las que usa la institución?
- [resolved] **Q-EMB-047** — Consignante: ¿cada empresa pagadora (FCV, HIC, Montañas Azules) genera su propio archivo con su NIT y razón social? ¿Quién controla el consecutivo de archivo por día? (relacionado con Q-EMB-025).
- [open] **Q-EMB-048** — Emisión por archivo (PSE) o por PIN: ¿cuál se usa hoy para cada concepto y el PIN sigue vigente para la institución? (cierra Q-EMB-028 y Q-EMB-036).
- [open] **Q-EMB-049** — El banco admite también entes coactivos (2), cauciones (3), prestaciones laborales (5) y arancel judicial (7). La fase 2 menciona embargos coactivos. ¿Alguno entra en el alcance además de los conceptos 1 y 6?
- [resolved] **Q-EMB-050** — Razón social larga: el banco limita apellido y nombre a 20 caracteres cada uno. ¿Cómo se parte una razón social de más de 40 caracteres? La macro corta sin avisar; el semáforo debería avisar.
- [resolved] **Q-EMB-051** — Rechazos del banco (errores 30 y 33 y otros): ¿quién los recibe, cómo se devuelven al juzgado y cómo se reprocesa un depósito rechazado?

Nuevas del contraste con la prenómina (SRC-005):

- [resolved] **Q-EMB-052** — Hoy el estado de cada medida y el motivo de no descuento se escriben en texto libre («nuevo septiembre-insolvencia», «levantamiento en septiembre», «no se descuenta desde la nómina del mes»…). ¿Cuál es la lista de motivos que debe quedar como catálogo? (relacionado con Q-EMB-007).
- [open] **Q-EMB-053** — Paso 9 de la lista de chequeo: «revisar provisiones de embargo del proceso de vacaciones». ¿Qué se revisa y qué provisión de embargo existe?
- [open] **Q-EMB-054** — Paso 20: «revisar los netos por cambios de retención en la fuente». Si la retención cambia después de calcular el embargo, ¿se recalcula? ¿En qué momento se congela el cálculo? (relacionado con Q-EMB-015).
- [open] **Q-EMB-055** — En la hoja de terceros, el documento del tercero de un juzgado es su cuenta judicial de 12 dígitos. ¿Así se crea el juzgado en el maestro de terceros de Contabilidad? (relacionado con RULE-EMB-010).

Nuevas del histórico de control (SRC-004) y los formatos (SRC-017):

- [resolved] **Q-EMB-056** — El histórico no tiene identificador único de medida (se identifica por cédula, entidad y datos de la deuda escritos a mano). ¿Qué identificador debe tener cada medida en el sistema (consecutivo interno, radicado, pagaré)? ¿Cómo se maneja una misma entidad con dos obligaciones del mismo colaborador?
- [open] **Q-EMB-057** — El estado del empleado mezcla situaciones («activo en cola», «activo con modificación de límite», «vuelve a llegar», «no está en ninguna base de datos»). ¿Cuáles son estados del empleado y cuáles de la medida? (relacionado con Q-EMB-007 y Q-EMB-052).
- [open] **Q-EMB-058** — Las empresas del grupo (FCV, HIC, zona franca, FMA, FCV-Avidanti) se escriben de varias formas. ¿Cuál es la lista oficial y a cuántas bases se consulta un colaborador al buscar una medida?
- [resolved] **Q-EMB-059** — La verificación de homónimos (SRC-017) hoy es por atención del auxiliar. ¿Qué datos adicionales a la cédula se usan para distinguir a una persona y quién resuelve la duda?
- [resolved] **Q-EMB-060** — Los reportes mensuales por estado (septiembre, agosto a diciembre) son copias del formato. ¿Se siguen necesitando como salida del sistema, para quién y con qué campos?

Nueva de la lista de chequeo (SRC-018):

- [resolved] **Q-EMB-061** — La lista de chequeo habla de buscar en «todas las bases de datos ADP» y de «subir los embargos y retenciones» tras cuadrar totales. ¿Qué es ADP, cómo se consulta y a qué sistema o proceso se suben los valores?

# Contraste con las entrevistas (SRC-007 a SRC-014)

Ocho sesiones grabadas (octubre y noviembre de 2026) con las analistas, auxiliares y la jefa de Tesorería. El detalle por sesión, con marcas de tiempo, está en `sources/embargos/entrevistas/ENT-01.md` a `ENT-08.md` (cada una trae además sus reglas candidatas completas). Las transcripciones salen de reconocimiento automático: los hablantes se alternan y los nombres de sistemas llegan deformados («SAGI», «SAHI/ADP»); lo que depende de ello va marcado INFERIDO en cada ENT. Etiqueta de lo dicho de palabra: `ENTREVISTA`.

| Sesión | Fuente | Tema |
|---|---|---|
| ENT-01, ENT-02 | SRC-007, SRC-008 | Recepción y registro; notificación al colaborador |
| ENT-03, ENT-04 | SRC-009, SRC-010 | Montaje de la relación; liquidación mensual en Excel |
| ENT-05, ENT-06 | SRC-011, SRC-012 | Archivo plano del Banco Agrario (datos de origen; cruces y cargue) |
| ENT-07, ENT-08 | SRC-013, SRC-014 | Registro y criterios; liquidación y topes |

## Reglas confirmadas o nuevas

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-082 | Topes: en un embargo judicial el neto no baja del 50 % del devengado aunque sea menor al mínimo; en una retención el neto no baja de 1 SMMLV, o del 50 % si este es mayor. **Cierra Q-EMB-005** (confirmación verbal) | ENTREVISTA (ENT-04, ENT-08) |
| RULE-EMB-083 | Una orden sobre alguien que no está activo o nunca estuvo vinculado queda solo en físico con nota; antes de descartarla se busca en las demás bases del grupo (empresas actuales y anteriores) | ENTREVISTA (ENT-01, ENT-03) |
| RULE-EMB-084 | Si llega una segunda retención con la primera activa, queda en cola; las profesionales validan si se descuentan ambas | ENTREVISTA (ENT-01) |
| RULE-EMB-085 | Una cuota fija y una retención pueden aplicarse a la vez si no superan el 50 %. **Matiza RULE-EMB-059** (orden de llegada) | ENTREVISTA (ENT-04) |
| RULE-EMB-086 | La quinta se prorratea por días laborados cuando hay incapacidad; la incapacidad parcial solo cambia la base, no la prelación | ENTREVISTA (ENT-04) |
| RULE-EMB-087 | La retención en la fuente se revisa al final, después de que el equipo de retención termina y antes de subir los valores; solo se recalcula si el neto queda bajo el 50 % o el mínimo | ENTREVISTA (ENT-04) |
| RULE-EMB-088 | **Decisión del líder del proyecto (2026-12-17):** el SMMLV es una **constante parametrizada por año** (un solo valor con su vigencia, que se actualiza cada año y del que leen todos los cálculos: topes, quinta, retenciones); nunca se escribe dentro de una fórmula. Los conceptos que forman la base también son parámetros, no valores fijos. Cierra Q-EMB-041 y Q-EMB-089 | DOCUMENTADO (decisión) y ENTREVISTA (ENT-08) |
| RULE-EMB-089 | Los depósitos judiciales se pagan por el portal del Banco Agrario con recepción PSE y creación masiva de archivo plano; el portal valida el archivo y lo rechaza si una celda es incorrecta o la fecha no es la del día. **Cierra la parte de depósitos judiciales de Q-EMB-048** | ENTREVISTA (ENT-06) |
| RULE-EMB-090 | En la práctica la cuenta de ahorros del plano va siempre en cero y la oficina de origen es 30 para el pago en línea. **Matiza Q-EMB-044 y Q-EMB-025** | ENTREVISTA (ENT-05, ENT-06) |
| RULE-EMB-091 | El valor del depósito por juzgado sale del «cubo de embargos» (estado de cuenta mensual por tercero), que suma nómina, vacaciones y liquidación de contrato | ENTREVISTA (ENT-05, ENT-06) |
| RULE-EMB-092 | **Contradice RULE-EMB-005 y 027:** hoy los practicantes y aprendices **sí** se descuentan y se notifican | ENTREVISTA (ENT-01, ENT-02) — **reemplazada por RULE-EMB-099** |
| RULE-EMB-093 | Prelación: ENT-07 enuncia una regla de exclusión (la medida posterior de mayor naturaleza desplaza la anterior) y ENT-08 una lectura de concurrencia con consulta reciente al abogado; **las dos sesiones no coinciden** y Q-EMB-034 sigue abierta | ENTREVISTA (ENT-06, ENT-07, ENT-08) |

## Actualización de preguntas anteriores

- **Q-EMB-004 (el cubo):** es un Excel mensual de «estado de cuenta de embargos» (cédula, entidades, meses descontados, límite, saldo) en la carpeta de embargos; también aporta el valor por juzgado al plano del banco. Se usa porque el saldo de SAHI queda inflado cuando la nómina se reprocesa. **Cerrada en lo funcional**; queda quién lo mantiene y de dónde se alimenta (Q-EMB-070).
- **Q-EMB-005:** cerrada (RULE-EMB-082).
- **Q-EMB-041 (SMMLV):** **cerrada por decisión de diseño** (RULE-EMB-088): constante parametrizada por año. El funcional dictó 1.750.000 para 2026 y la plantilla trae 1.750.905; se toma el de la plantilla como valor 2026.
- **Q-EMB-048:** cerrada para depósitos judiciales; queda el resto de conceptos.
- **Q-EMB-024:** matizada a favor: el banco acepta hoy el archivo de la macro. Falta la confirmación formal de Tesorería.
- **Q-EMB-043:** hoy se envían 3 dígitos del proceso, sin el último, y el banco los ha aceptado (Q-EMB-092 pide las posiciones exactas).
- **Q-EMB-033:** cerrada en parte: se prorratea por días laborados.
- **Q-EMB-002 (volumen):** de 5 a 8 oficios físicos al mes; de 1 a 12 nuevas por mes; 89 medidas liquidadas en septiembre; 53 pagadas en el mes de las sesiones del banco; el Excel de control va desde 2017.
- **Q-EMB-007, 009, 010, 012, 014, 015, 017 a 020, 026, 027, 032, 034, 035, 037 a 040, 047, 051 a 055:** matizadas con datos de las sesiones; el detalle y las marcas de tiempo están en las ENT. Siguen abiertas.
- **Sin evidencia nueva:** Q-EMB-016, 045 y 046.

## Preguntas nuevas de las entrevistas

- [resolved] **Q-EMB-062** — Hoy los practicantes y aprendices se descuentan y se notifican, lo que contradice RULE-EMB-005 y 027. ¿Cuál es la regla vigente?
- [open] **Q-EMB-063** — «Paz y salvo», «terminación», «levantamiento» y «suspensión»: ¿son tipos distintos de novedad o variantes del mismo efecto? Y cuando una entidad reenvía una retención ya activa («vuelve a llegar»), ¿es un tipo de novedad propio o traza de la medida existente?
- [answered] **Q-EMB-064** — Cuando el oficio dice «quinta parte» sin valor, ¿qué se digita en la cuota al registrar? Si una cuota fija pedida se reduce por el mínimo legal, ¿la diferencia queda como saldo pendiente o se pierde, y cómo se registra el motivo?
- [open] **Q-EMB-065** — Para crear una cooperativa o un juzgado como tercero, ¿qué documentos exige Contabilidad y cuánto tarda? Y ¿cuál es la llave oficial del juzgado, si hoy unos están creados con código interno y otros con la cuenta judicial?
- [open] **Q-EMB-066** — ¿La búsqueda del colaborador debe cubrir de una vez todas las empresas del grupo, para no revisar a mano las bases anteriores?
- [resolved] **Q-EMB-067** — ICETEX: ¿define el número de cuotas y el valor, y tiene reglas propias de tope o prelación dentro de las retenciones?
- [open] **Q-EMB-068** — ¿Se aprueba un recibido digital y que el correo de notificación quede como PDF adjunto como soporte oficial, sin imprimir, firmar y volver a escanear? ¿Quién lo autoriza (Jurídico Laboral)?
- [resolved] **Q-EMB-069** — Cuando la nómina se devuelve y se cierra de nuevo en el mismo mes, ¿cómo debe comportarse el saldo de la medida y cuál es hoy el procedimiento para corregir el de SAHI? ¿Cuántas veces se pasa a prenómina en un mes típico?
- [resolved] **Q-EMB-070** — ¿Quién mantiene el cubo de embargos, con qué fecha de corte, de dónde se alimenta y lo reemplazará el módulo nuevo?
- [answered] **Q-EMB-071** — Las medidas sin límite (cuotas alimentarias): ¿se registran sin límite o con límite opcional? **Decisión del líder (2026-12-21): sin límite; sin tope de 100 millones ni cierre automático por saldo; solo lo cierra un levantamiento.**
- [resolved] **Q-EMB-072** — ¿Una insolvencia suspende todas las medidas del colaborador o solo ejecutivos y libranzas (RULE-EMB-020)? ¿Qué campos son obligatorios?
- [open] **Q-EMB-073** — Traslado de proceso entre juzgados y «reactivación por omisión de requerimiento»: ¿implican nuevo registro, cambio de cuenta o ambos, quién los autoriza y cambia el identificador de la medida?
- [resolved] **Q-EMB-074** — ¿La segunda verificación de las profesionales (comparar lo impreso contra el buzón) debe ser una validación formal del sistema, con aprobación antes de liquidar?
- [resolved] **Q-EMB-075** — Al levantar una medida, ¿quién decide retirarla de la relación (el mes siguiente si no hay cola) y debe quedar un estado «terminado» con fecha? Con varias medidas, ¿quién valida que el radicado del levantamiento corresponde a la vigente?
- [open] **Q-EMB-076** — Para órdenes de colaboradores no activos o nunca vinculados, ¿qué debe registrar el sistema y por cuánto tiempo se conserva la evidencia?
- [resolved] **Q-EMB-077** — Cuando una medida en cola se activa por levantamiento o fin de saldo, ¿quién decide desde cuándo se descuenta (el mismo mes o el siguiente)?
- [open] **Q-EMB-078** — Prelación y concurrencia (ENT-07 frente a ENT-08): si la quinta está ocupada y llega un porcentaje, ¿queda en cola o se rechaza con carta, y a la inversa? ¿El tope del 50 % se mide sobre el devengado o sobre la base embargable? ¿Se ordena por hora de llegada, por consecutivo, y una anterior activa se reordena en el mes en curso o desde el siguiente?
- [resolved] **Q-EMB-079** — El estado «activo» del empleado, ¿es el del ERP o se deriva de las novedades del mes (incapacidad, licencia)? ¿Quién lo decide a efectos del embargo?
- [open] **Q-EMB-080** — Las cartas a entidades, ¿salen siempre con visto bueno de Jurídico Laboral o solo en motivos no estándar? El soporte de pago mensual, ¿va a un solo correo por entidad o a varios?
- [resolved] **Q-EMB-081** — ¿El tipo de deudor (deudor o codeudor) condiciona alguna regla de cálculo o es solo informativo?
- [open] **Q-EMB-082** — Cuando una misma medida tiene porcentaje en nómina y cuota fija en primas, ¿cómo se registra el subtipo de descuento?
- [resolved] **Q-EMB-083** — ¿Qué tipos de documento de identidad se admiten (cédula de extranjería, PPT, etc.), quién actualiza la lista y coincide con la que acepta el plano del banco?
- [resolved] **Q-EMB-084** — La provisión por vacaciones que pasan al mes siguiente: ¿el umbral de unos 10 días es oficial o criterio de las profesionales? Las exclusiones a la cascada (exequias, seguros, membresía, póliza): ¿lista cerrada o configurable, y quién la mantiene?
- [resolved] **Q-EMB-085** — ¿El «neto a trabajar» (neto de prenómina menos 50 %) es regla oficial o guía de alerta de la plantilla? Si la retención en la fuente cambia el neto después de subir el embargo, ¿se reabre la liquidación o solo se verifica? ¿Con qué frecuencia ocurre y qué se hizo?
- [resolved] **Q-EMB-086** — Hay medidas que liquidan dos personas en paralelo (cuota fija y quinta frente a porcentajes): ¿cómo se evita el cruce en el mismo archivo? Y en la quinta, ¿se resta 1 SMMLV completo o prorrateado por días, y en qué orden se hacen las operaciones?
- [resolved] **Q-EMB-087** — ¿Las consultas al abogado laboral (fecha y criterio) deben registrarse como parámetros auditables? En liquidación de contrato, ¿quién decide si entran indemnizaciones y vacaciones a la base y cuándo queda registrado?
- [open] **Q-EMB-088** — ¿Cuál es la lista vigente de conceptos salariales (cuadro 8, desactualizado según el funcional) y quién aprueba un concepto nuevo?
- [resolved] **Q-EMB-089** — El funcional dictó 1.750.000 como SMMLV 2026 y la plantilla trae 1.750.905. Se parametriza por año (RULE-EMB-088) y el valor 2026 es el de la plantilla (1.750.905).
- [resolved] **Q-EMB-090** — Los informes de insolvencia y de levantamientos y el «estado de saldos mensual»: ¿a quién (externo) se entregan, con qué periodicidad y estructura?
- [answered] **Q-EMB-091** — La macro del banco nunca la envió el banco y se hereda de un mes a otro: ¿quién custodia la versión vigente y qué pasa si se daña? Cuando cambia la cuenta judicial de un juzgado, ¿cómo se avisa y desde qué fecha rige? ¿Qué se hace si la cuenta del oficio no aparece en el listado mensual de cuentas activas, y se puede importar ese listado?
- [resolved] **Q-EMB-092** — El expediente se toma como «tres dígitos sin el último»: ¿de qué posiciones exactas del radicado salen y depende del despacho? ¿Las cuotas alimentarias con cuenta de ahorros del beneficiario se pagan por este archivo, si hoy va en cero?
- [answered] **Q-EMB-093** — La macro no permite eliminar filas: ¿qué se hace con las filas en blanco y el banco las acepta? Si el pago debe adelantarse o aplazarse respecto de la fecha calculada, ¿cómo se maneja, dado que el portal exige la fecha del día? ¿Qué se hace con una medida que reaparece al mes siguiente tras no pagarse?
- [open] **Q-EMB-094** — ¿Quién tiene usuario en el portal del banco y hay segregación de funciones entre quien carga y quien paga? Prima y cesantías (junio y diciembre): ¿se montan en el mismo archivo mensual o aparte? ¿Cuánto tarda hoy el montaje completo?

# Respuestas del funcional (2026-12-17)

El funcional a cargo respondió por escrito el cuestionario de preguntas abiertas (SRC-020). De las 66 preguntas enviadas, respondió 65 filas: unas completas, otras con partes que quedaron «sin respuesta» o «pendiente». Esta sección registra lo que dijo; lo que no dijo sigue abierto.

Etiqueta nueva: `RESPUESTA` = lo dijo por escrito el funcional a cargo en respuesta a una pregunta concreta. Pesa más que `ENTREVISTA` (dicho de viva voz en una sesión) y menos que `DOCUMENTADO` firmado, salvo cuando la pregunta nació justamente de una contradicción entre fuentes: ahí la respuesta decide y la regla anterior se marca como reemplazada.

## Reglas confirmadas o nuevas

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-094 | Número de expediente para el archivo del banco: son los 5 dígitos que siguen al año del radicado. El radicado se compone de identificador de despacho (12 dígitos), año (4), número de expediente (5) y 2 dígitos que cuentan las solicitudes expedidas para el proceso | `RESPUESTA` (cierra Q-EMB-043 y 092; la suma de 23 dígitos es `INFERIDO`) |
| RULE-EMB-095 | En un embargo por alimentos el formulario debe habilitar la captura de los datos de la cuenta del beneficiario; el archivo plano los toma de ahí | `RESPUESTA` (cierra Q-EMB-044) |
| RULE-EMB-096 | La quinta parte se calcula **antes** de descontar salud, pensión, fondo de solidaridad pensional y retención en la fuente (no se restan primero). Coincide con la plantilla actual y no con lo que planteaba la fase 2 | `RESPUESTA` (cierra Q-EMB-015) |
| RULE-EMB-097 | Un descuento pausado se reactiva al ejecutar el cierre de la nómina | `RESPUESTA` (cierra Q-EMB-017) |
| RULE-EMB-098 | Estados de la medida: «Nuevo» (primera solicitud del trabajador), «En cola» (ya tiene otra y la nueva espera por prelación), «Terminado» (se completó el límite), «Levantado» o «Suspendido» (por levantamiento, suspensión, modificación o insolvencia; da paso a la medida en cola), «Pendiente por tercero» (transitorio mientras Contabilidad crea el juzgado o la cooperativa; luego pasa a Nuevo o En cola) y «No liquidar» (trabajador inactivo por licencia de maternidad o incapacidad). «Vuelve a llegar» no es un estado: es el reenvío del mismo pagaré o radicado y no genera nada nuevo | `RESPUESTA` (cierra Q-EMB-007, 021, 029) |
| RULE-EMB-099 | **Reemplaza a RULE-EMB-092 y es coherente con RULE-EMB-005 y 027:** a practicantes y aprendices no se les realiza descuento. El funcional lo dio como la regla | `RESPUESTA` (cierra Q-EMB-062; ver Q-EMB-096) |
| RULE-EMB-100 | Tesorería confirma que el banco acepta el archivo de ancho fijo de 200 caracteres tal como lo genera la macro | `RESPUESTA` (cierra Q-EMB-024) |
| RULE-EMB-101 | Volumen de referencia (enero a septiembre): en promedio 106 medidas liquidadas al mes y 25 solicitudes nuevas al mes. La tarea mensual consume 3,5 días del profesional de nómina y 2,5 del auxiliar | `RESPUESTA` (cierra Q-EMB-002 y 016; las unidades en días son `INFERIDO`) |
| RULE-EMB-102 | Alcance: todo el personal de la Fundación como empresa pagadora. La prelación aplica solo dentro de la empresa pagadora: un trabajador pertenece a una sola empresa del grupo y no recibe medidas dirigidas a otra | `RESPUESTA` (cierra Q-EMB-003 y 014) |
| RULE-EMB-103 | El «cubo» lo maneja el área de Datos: un Excel con tablas dinámicas alimentado con el histórico de SAHI/ADP. SAHI/ADP es el software de gestión humana de nómina; una vez cuadrados los totales se suben los descuentos del mes en Procesos > Administración > Novedades Generales | `RESPUESTA` (cierra Q-EMB-070 y 061) |
| RULE-EMB-104 | No se entregan informes de insolvencia, de levantamiento ni de estado de saldos. Sí sale un informe a Jurídico Laboral, que informa a las entidades que no se descontó por licencia de maternidad o incapacidad por enfermedad general, o por existir una medida de mayor jerarquía. Campos: nombre, cédula, tipo de descuento omitido y motivo; si la causa es una medida de mayor jerarquía, el límite de esa medida y lo descontado a la fecha | `RESPUESTA` (cierra Q-EMB-090 y 060) |
| RULE-EMB-105 | Identificación de la medida: consecutivo interno más un código único de trazabilidad con fecha y hora de llegada; si el mismo día llegan dos de igual jerarquía, ese código define el orden. El número de pagaré asocia un levantamiento o una suspensión a la medida correcta | `RESPUESTA` (cierra Q-EMB-056) |
| RULE-EMB-106 | Novedades: el reenvío («vuelve a llegar») es un registro nuevo sin efecto; el paz y salvo no tiene validez y no se hace nada; el levantamiento y la suspensión detienen automáticamente el descuento y dan paso a la medida en cola | `RESPUESTA` (cierra Q-EMB-009) |
| RULE-EMB-107 | La reactivación de una medida suspendida no debería existir: si vuelve a llegar, se crea una línea nueva. En un traslado del proceso entre juzgados solo cambian los datos del juzgado y el descuento sigue. Quedó sin respuesta quién autoriza y qué es «reactivación por omisión de requerimiento» | `RESPUESTA` (cierra Q-EMB-008 en parte) |
| RULE-EMB-108 | La fecha límite de corte de la prenómina es un parámetro del calendario de nómina; varía con los festivos y las novedades (en diciembre se adelanta) | `RESPUESTA` (cierra Q-EMB-010) |
| RULE-EMB-109 | No se requiere alerta de vencimiento del plazo de 3 días (art. 593 del Código General del Proceso) | `RESPUESTA` (cierra Q-EMB-011) |
| RULE-EMB-110 | Ya hay plantillas, muy sencillas, para el correo al colaborador y para las cartas de respuesta. Las cartas de respuesta siempre llevan visto bueno de Jurídico Laboral | `RESPUESTA` (cierra Q-EMB-012) |
| RULE-EMB-111 | Banco, número y tipo de cuenta de la entidad deben vivir en el maestro de terceros, predeterminados para solo seleccionarlos y no digitarlos por oficio. Contabilidad crea el tercero (juzgado o cooperativa) a solicitud por correo | `RESPUESTA` (cierra Q-EMB-037; Q-EMB-055 sigue abierta en la llave y los requisitos) |
| RULE-EMB-112 | Catálogo de motivos para no descontar: (1) levantamiento o suspensión; (2) la medida se quedó sin saldo por alcanzar el límite; (3) el trabajador lleva 30 días de inactividad (incapacidad por enfermedad general o licencia de maternidad); (4) existe otra medida de mayor jerarquía | `RESPUESTA` (cierra Q-EMB-052) |
| RULE-EMB-113 | El ICETEX se trata como una cooperativa; define de forma independiente el número de cuotas y el valor | `RESPUESTA` (cierra Q-EMB-067) |
| RULE-EMB-114 | La insolvencia suspende un proceso ejecutivo o una libranza solo si indica expresamente que ese descuento no se hará. Campos obligatorios: fecha de recibido y fecha desde la cual se aplica el no descuento | `RESPUESTA` (cierra Q-EMB-072) |
| RULE-EMB-115 | Doble verificación formal: la auxiliar registra en SAHI lo recibido y la profesional de nómina valida que sea correcto y da paso a la prenómina y la liquidación | `RESPUESTA` (cierra Q-EMB-074) |
| RULE-EMB-116 | Levantamiento: decide la profesional de nómina, que valida que no haya otra medida en cola (si no la hay, se retira de la plantilla; si la hay, se activa). La profesional verifica que corresponde a la medida vigente cruzando el número de pagaré. En el módulo no se elimina nada: la medida queda como histórico en estado «Terminado», con el último mes descontado, y el paso se hace automáticamente al cerrar la nómina cuando se identifica el último saldo. Con varias medidas se termina una y se activa la siguiente si alcanza el saldo. La medida en cola pasa a activa en el mismo mes en que llega el levantamiento | `RESPUESTA` (cierra Q-EMB-075 y 077) |
| RULE-EMB-117 | Orden sobre alguien no activo o nunca vinculado: se deja un histórico informativo con estado de persona liquidada o nunca vinculada. El PDF recibido hoy va a una carpeta compartida en red. Sin respuesta: por cuánto tiempo se conserva la evidencia | `RESPUESTA` (cierra Q-EMB-076 en parte) |
| RULE-EMB-118 | «Activo» es que el trabajador está vinculado, independientemente de que esté incapacitado o en licencia | `RESPUESTA` (cierra Q-EMB-079) |
| RULE-EMB-119 | Homónimos: solo la cédula determina si es trabajador; además se valida que los nombres coincidan y, si hay diferencias, la auxiliar de nómina valida directamente con la entidad. Se notifica al trabajador por correo institucional; si no es él, se comunica con la entidad. No hay otra validación en el sistema | `RESPUESTA` (cierra Q-EMB-059) |
| RULE-EMB-120 | El tipo de deudor (deudor o codeudor) es un dato informativo. Los tipos de documento de identidad son los registrados en SAHI y aceptados por los bancos | `RESPUESTA` (cierra Q-EMB-081 y 083) |
| RULE-EMB-121 | El «cupo de libranza depurado» es solo una ayuda para estudiar el cubo; no se usa en los cálculos y no es regla de embargo | `RESPUESTA` (cierra Q-EMB-032) |
| RULE-EMB-122 | Prorrateo por días: día laborado es el que el trabajador realmente trabajó o estuvo en vacaciones; incapacidades, licencias y accidentes de trabajo no cuentan. Si las vacaciones cruzan de periodo solo cuentan los días de cada mes, con el valor pagado por esos días para la base (ejemplo: 10 días desde el 25 de diciembre = 5 en diciembre y 5 en enero). Orden: base − mínimo (calculado según los días) ÷ 5. No hay umbral fijo para los días que pasan al mes siguiente: dependen de cada trabajador (de 1 a 20) | `RESPUESTA` (cierra Q-EMB-033 y 084) |
| RULE-EMB-123 | El tope y la forma de descuento se determinan según lo que diga el documento: puede ser cuota fija o un porcentaje distinto al 50 %. Debe quedar parametrizable como en los embargos: quinta, valor fijo o porcentaje | `RESPUESTA` (cierra Q-EMB-019) |
| RULE-EMB-124 | Las prestaciones afectadas son prima, cesantías y vacaciones. Hoy el control de medidas con porcentaje en nómina y cuota fija en prestaciones se lleva en Excel; se quiere elegir si el documento afecta prima o cesantías y que el sistema calcule según lo que el documento determine (cuota o porcentaje). Liquidación de contrato: no siempre son 30 días (de 1 a 30); indemnizaciones y vacaciones las determina el documento. Sin respuesta: intereses de cesantías y los topes en liquidación de contrato | `RESPUESTA` (cierra Q-EMB-039 y 038 en parte) |
| RULE-EMB-125 | La lista de conceptos que forman la base se desactualiza porque cada concepto nuevo lo crea Sistemas a solicitud del profesional de nómina, que indica sus características, incluido si es base para retenciones y embargos. En el módulo la pertenencia a la base debe ser un atributo del concepto, no una lista aparte | `RESPUESTA` (cierra Q-EMB-040; la última frase es `PROPUESTO`) |
| RULE-EMB-126 | Los descuentos voluntarios que se pausan y las exclusiones no embargables deben ser listas configurables: hoy no existen como lista automática y en cualquier momento puede iniciar un descuento no embargable que habría que agregar | `RESPUESTA` (cierra Q-EMB-020) |
| RULE-EMB-127 | Cuando el oficio dice «quinta parte» sin valor, hoy se ingresa cualquier valor, opcional mientras no se tenga el dato. Si una cuota fija pedida se reduce por el mínimo legal, la diferencia queda pendiente. Sin respuesta: cómo se registra el motivo | `RESPUESTA` (cierra Q-EMB-064 en parte) |
| RULE-EMB-128 | Si la retención en la fuente cambia el neto después de calcular el embargo, se valida y, si el cálculo afecta el neto, se disminuye el descuento respetando siempre el mínimo vital o legal del trabajador. Falta confirmar qué se disminuye (la retención o el embargo) | `RESPUESTA` (Q-EMB-054 sigue abierta) |
| RULE-EMB-129 | En un mes típico la nómina pasa a prenómina hasta 3 veces. Hoy, cada vez que se devuelve, SAHI vuelve a descontar la cuota registrada. En el módulo nuevo el saldo solo se descuenta al cerrar la nómina, cuando ya se identificó que el descuento se hará | `RESPUESTA` (cierra Q-EMB-069; ver Q-EMB-095) |
| RULE-EMB-130 | El «neto a trabajar» (neto de prenómina menos 50 %) es una alerta para verificar que se respete el 50 % del devengado o el salario mínimo, no un cálculo oficial | `RESPUESTA` (cierra Q-EMB-085) |
| RULE-EMB-131 | Cuando un trabajador tiene dos tipos de descuento, hoy la profesional usa una plantilla con los descuentos discriminados, busca con BUSCARV cuántas líneas tiene la persona y resalta cédulas duplicadas para ver el doble descuento; luego escribe a mano el valor por entidad | `RESPUESTA` (cierra Q-EMB-086; es AS-IS) |
| RULE-EMB-132 | Las consultas a los abogados laborales se hacen por correo; no se piden como parámetros auditables dentro del módulo. La hoja oculta del instructivo se puede descartar | `RESPUESTA` (cierra Q-EMB-087 y 042) |
| RULE-EMB-133 | Archivo del banco: la oficina de origen es la misma para todos (de ahí surge el pago); no se controla consecutivo (el archivo se genera una vez al mes y se pasa a Tesorería); los descuentos van en número entero; no existen cuentas de 11 dígitos; los errores se ven de inmediato en Tesorería y la profesional de nómina hace los ajustes para que el pago sea exitoso | `RESPUESTA` (cierra Q-EMB-025, 047, 045, 046 y 051) |
| RULE-EMB-134 | Los depósitos judiciales se pagan con la macro y PSE; paga Tesorería. Tesorería descarga el comprobante y lo envía por correo a nómina, que lo remite a las entidades. Hoy el sistema descarga un archivo por proceso, pero al pagar se puede elegir unirlos o sacarlos por separado | `RESPUESTA` (cierra Q-EMB-049, 026 y 031 en parte) |
| RULE-EMB-135 | La macro del banco se usa desde mediados de 2026. La versión vigente se verifica en el portal del Banco Agrario; si la plantilla está desactualizada, habrá rechazo. La cuenta judicial de cada juzgado se verifica todos los meses contra un PDF de listados. El banco acepta las filas en blanco (la macro no deja eliminarlas); el portal exige la fecha del día; un pago por adelantado puede hacerse unificado con un PIN entrando al Banco Agrario | `RESPUESTA` (cierra Q-EMB-091 y 093 en parte) |
| RULE-EMB-136 | Los valores a descontar se redondean **hacia arriba** al peso entero. Lo indicó el líder del proyecto el 2026-12-18; complementa RULE-EMB-133 (sin decimales) | `RESPUESTA` (decisión del líder) |
| RULE-EMB-137 | **Cola por corte o prelación y nueva recepción:** si al recibir una medida ya no es posible el ajuste de la nómina del mes (cierre, generalmente después del día 20) o hay otra de mayor prelación, se registra y queda «En cola». Cuando la solicitud se recibe de nuevo (normalmente el mes siguiente) se procesa. Esa nueva recepción debe quedar en la bitácora de la medida. Lo indicó el líder del proyecto el 2026-12-18; precisa RULE-EMB-107 (la reactivación de una medida *suspendida* sigue sin existir) | `RESPUESTA` (decisión del líder) |

## Actualización de preguntas anteriores

- **Cerradas por esta respuesta:** Q-EMB-002, 003, 007, 009, 010, 011, 012, 014, 015, 016, 017, 018, 019, 020, 024, 025, 032, 033, 037, 040, 042, 043, 044, 045, 046, 047, 051, 052, 056, 059, 060, 061, 062, 067, 069, 070, 072, 074, 075, 077, 079, 081, 083, 084, 085, 086, 087, 090 y 092 (esta última, por la respuesta de la 043).
- **Cerradas en parte** (queda un resto abierto): Q-EMB-008, 026, 031, 038, 039, 049, 054, 055, 064, 068, 076, 091 y 093.
- **Sin respuesta:** Q-EMB-023, 034 y 094.
- **Q-EMB-018:** el funcional dijo que en prestaciones y liquidación de contrato el descuento se hace «de inmediato» para detectar errores antes del cierre. Esto parece contradecir RULE-EMB-129 (el saldo solo baja al cerrar la nómina); se pregunta en Q-EMB-095.
- **Q-EMB-071:** el funcional respondió que hoy las medidas sin límite se registran con un límite opcional de 100 millones de pesos y que «queda a decisión» cuál opción es mejor. Es una decisión de diseño del líder del proyecto, no de negocio; sigue abierta hasta que se tome.
- **Q-EMB-050:** el funcional no sabe cómo se ha diligenciado y no se ha presentado el caso; se deja sin regla hasta que ocurra.
- **Q-EMB-068:** pendiente por validar: primero hace falta un repositorio de documentos y los equipos del área no permiten manejar ni editar PDF.

## Preguntas nuevas de las respuestas

- [open] **Q-EMB-095** — ¿El saldo de una medida baja solo cuando se cierra la nómina o también al calcular en la prenómina? En prestaciones y liquidación de contrato se dijo que el descuento es «de inmediato», y en el reproceso de la prenómina que solo se descuenta al cerrar.
- [open] **Q-EMB-096** — Ya se sabe que a practicantes y aprendices no se les descuenta. Las sesiones decían que hoy sí se les aplica: ¿qué se hace con las medidas de practicantes o aprendices que están activas hoy?
- [open] **Q-EMB-097** — Hoy se envían al banco 3 dígitos del radicado (sin el último) y el banco los ha aceptado; la regla nueva dice que el expediente son los 5 dígitos siguientes al año. ¿Se confirma que el banco acepta el cambio y desde qué mes se aplica?

## Respuestas del funcional (rondas 2 y 3)

Fuentes: SRC-021 (transcripción del video de 2026-12-18) y SRC-022 (respuesta escrita de 2026-12-21). Donde difieren, el líder decidió el 2026-12-21 que **prevalece la respuesta escrita (SRC-022)**.

| ID | Regla | Evidencia |
|---|---|---|
| RULE-EMB-138 | **Base embargable:** el porcentaje de alimentos y el 50 % se calculan sobre la base embargable (excepto en cooperativas y fondos, donde el 50 % se mide sobre el neto del salario, es decir, descontadas salud y pensión: Q-EMB-099), que **no incluye auxilios, incapacidades ni licencia de maternidad**. Cierra Q-EMB-023 y la parte de base de Q-EMB-034. SRC-021 decía «devengado»; se descarta | `RESPUESTA` (decisión del líder) |
| RULE-EMB-139 | **Prelación:** 1) alimentos, 2) retenciones salariales, 3) embargos judiciales. Las medidas conviven mientras no superen el 50 % embargable. Solo se descuenta un embargo judicial por quinta parte. Una retención salarial del 30 % más un embargo judicial no se descuentan juntos. Las solicitudes que llegan después **quedan en cola hasta que haya cupo o tengan prelación para ser procesadas**. Cierra Q-EMB-034 | `RESPUESTA` |
| RULE-EMB-140 | **Liquidación de contrato:** no tiene un tope propio; simplemente se deduce lo que se puede deducir de las prestaciones (aclaración del funcional, 2026-12-21, que corrige la lectura «sin topes»). No se tocan las indemnizaciones. Está sujeta a la regla de prestaciones (RULE-EMB-150) | `RESPUESTA` |
| RULE-EMB-141 | **Prestaciones sociales:** se descuentan solo si la solicitud las nombra (prima, cesantías, intereses de cesantías); las vacaciones exigen que la solicitud sea clara. La elección debe poder hacerse por medida, porque hay entidades que piden una sola prestación (Q-EMB-039). Queda pendiente confirmar el caso de vacaciones no nombradas con claridad | `RESPUESTA` (SRC-022) |
| RULE-EMB-142 | **Retención en la fuente:** salud, pensión, fondo de solidaridad y retención en la fuente no se cambian; lo que se disminuye es el valor de la retención salarial o del embargo judicial (Q-EMB-054). Sigue abierto cuándo se congela el cálculo y con qué frecuencia ocurre | `RESPUESTA` |
| RULE-EMB-143 | **Saldo:** baja solo al cerrar los procesos; la prenómina solo verifica. Hoy se descuenta en cada paso por prenómina (tres o cuatro veces); es el error que se quiere evitar. Queda abierto cómo garantizar el límite cuando una medida se descuenta en varios procesos del mismo mes (Q-EMB-095) | `RESPUESTA` |
| RULE-EMB-144 | **Practicantes y aprendices:** no se les descuenta. Si llega un documento, se deja constancia de que llegó, sin descontar (Q-EMB-062) | `RESPUESTA` (SRC-021) |
| RULE-EMB-145 | **Cuotas no descontadas por topes:** hoy no queda registro; en el sistema nuevo debe quedar la nota de que no se descontó el valor y el motivo (Q-EMB-064) | `RESPUESTA` (SRC-021) |
| RULE-EMB-146 | **Expediente para el banco:** el radicado se compone de datos del juzgado y la entidad, 4 dígitos de año y 5 del expediente; **los ceros a la izquierda no se envían** (Q-EMB-097). Falta confirmar desde qué mes aplica | `RESPUESTA` (SRC-021) |
| RULE-EMB-147 | **Reactivación:** cuando una medida suspendida vuelve a llegar, la entidad reenvía la notificación y se crea una línea nueva (hoy en Excel). Queda abierto quién la autoriza (Q-EMB-008) | `RESPUESTA` (SRC-021) |
| RULE-EMB-148 | **Cuenta judicial ausente del listado:** se solicita su creación a Contabilidad (Q-EMB-091). Las filas en blanco de la macro se dejan hasta que llegue un nuevo descuento; un pago urgente se hace con PIN en el portal, pagado en físico (Q-EMB-093). Cada proceso se descarga por separado o unido, por el profesional de nómina (Q-EMB-031) | `RESPUESTA` (SRC-021) |
| RULE-EMB-150 | **Prestaciones inembargables salvo alimentos y cooperativas:** de acuerdo con el art. 344 del CST, solo las retenciones de cooperativas (y los alimentos, por la Ley 1098 art. 130, confirmado por el líder el 2026-12-21) pueden afectar prestaciones y liquidación de contrato; un embargo judicial ordinario no las toca (Q-EMB-098). Tope del 50 % de la prestación en el supuesto provisional del motor | `RESPUESTA` + `DOCUMENTADO` (CST 344) |
| RULE-EMB-151 | **Parametrización:** todos los conceptos que se devengan o componen la base gravable deben ser parametrizables, para modificarlos si cambia la normativa; igual que el SMMLV (RULE-EMB-088) | `RESPUESTA` (2026-12-21) |
| RULE-EMB-149 | **Medidas sin límite:** se registran sin límite, sin tope de 100 millones y sin cierre automático por saldo; solo las termina un levantamiento (Q-EMB-071) | `RESPUESTA` (decisión del líder, 2026-12-21) |

### Estado de las preguntas tras estas rondas

- **Cerradas:** Q-EMB-023, 034, 038, 062, 064, 071, 091, 093.
- **Cerradas en parte:** Q-EMB-039 (queda el caso de vacaciones), 054 (queda cuándo se congela el cálculo), 095 (queda el control entre procesos), 097 (queda desde qué mes), 008 (queda quién autoriza), 031.
- **Sin respuesta por falta de aclaración con Nómina:** Q-EMB-008, 039, 054 (congelación), 076; resaltadas en rojo por la funcional: Q-EMB-068 y 026.
- **Abiertas para tercera ronda:** Q-EMB-095 (control entre procesos), 055, 049, 094, 097.

- [answered] **Q-EMB-098** — La liquidación de contrato se definió «sin topes» (RULE-EMB-140), pero el art. 344 del CST limita al 50 % de la prestación lo que se descuenta por alimentos y cooperativas, y declara inembargables las prestaciones frente a otros acreedores. ¿Se mantiene «sin topes»? Ver business/embargos-normativa.md.
- [answered] **Q-EMB-099** — El art. 22 de la Ley 1527 mide el 50 % incluidos los descuentos de ley; la respuesta del funcional mide la base embargable sin auxilios, incapacidades ni licencia de maternidad (RULE-EMB-138). ¿Cuál rige para cooperativas y fondos?
- [open] **Q-EMB-100** — Embargos judiciales ordinarios: el CST 155 solo permite una quinta parte del excedente del salario mínimo, pero las reglas del módulo los llevan hasta el 50 %. Ver business/embargos-normativa.md.
- [open] **Q-EMB-101** — Base del porcentaje de alimentos: la Ley 1098 art. 130 dice «luego de las deducciones de ley»; el módulo calcula antes de salud y pensión.
- [open] **Q-EMB-102** — Cooperativas y fondos: ¿se confirma el neto después de salud y pensión frente a «incluido los descuentos de ley» (Ley 1527 art. 22)?
- [open] **Q-EMB-103** — ¿Qué entidades cuentan como «cooperativas legalmente autorizadas» para afectar prestaciones (ICETEX, fondos, libranzas)?
- [open] **Q-EMB-104** — Vacaciones y salario pendiente de la liquidación de contrato: ¿los afectan los embargos judiciales ordinarios?
- [open] **Q-EMB-105** — Insolvencia: ¿se suspenden las libranzas?, ¿la reactivación llega solo por oficio del juez?, ¿los alimentos de hijos menores se siguen descontando en la liquidación patrimonial?
