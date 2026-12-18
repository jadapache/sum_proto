# ENT-08 — Solicitud de mejora, parte 2: liquidación de embargos y retenciones salariales

## 1. Encabezado

- **ID de sesión:** ENT-08
- **Transcripción de origen:** `Transcripcion_2026_11_06_15_25_42.txt`
- **Fecha (según el nombre del archivo):** 2026-11-06 (la cabecera interna indica 2026-11-10, fecha de procesamiento)
- **Duración:** 1832 s (~30 min)
- **Tema principal:** reglas de liquidación (nómina, vacaciones, prestaciones y liquidación de contrato), topes, prelación y concurrencia, control de saldos, estructura del plano bancario, base embargable y ejemplos de cálculo.
- **Participantes (por rol, inferido):**
  - Participante 1: funcional de nómina que lee el documento y explica los topes (INFERIDO).
  - Participante 2: segundo funcional de nómina que explica ejemplos, saldos y casos de consulta jurídica (INFERIDO).
  - Nota: los turnos entre ambos están mezclados en la transcripción; no se atribuye nada a una persona concreta. Continuación directa de ENT-07 (misma fecha).
  - Se asume que «SAGI», «Ságil» y variantes son SAHI (INFERIDO).

## 2. Resumen

Los funcionales explican la segunda parte del documento de mejora: cómo debe liquidar el módulo. Los descuentos que entran al cálculo son los de medidas en estado activo; el cambio de estado de activo a en cola por prelación es responsabilidad de quien registra y el sistema debe alertarlo. Si el colaborador tiene inactividad de 30 días, el descuento se suspende solo para la agenda actual y se reactiva al cierre. Dan los topes: embargo judicial, neto no menor al 50 % del devengado aunque quede por debajo del mínimo; retención salarial, neto no menor a un salario mínimo (o al 50 % si este es mayor), con el SMMLV de 2026 como parámetro actualizable. Explican la cascada de descuentos voluntarios que se pausan para proteger el tope (con excepciones: exequias, seguros de vida, membresía), el control del límite con descuento máximo igual al saldo, el tratamiento en prestaciones y liquidación de contrato, la base embargable y la quinta parte. Revelan criterios nuevos de una consulta reciente al abogado laboral: solo cabe una quinta, y combinar quinta con porcentaje depende del orden de llegada. Los ejemplos del documento están desactualizados y se revisarán con quien desarrolle.

## 3. Hallazgos

1. [00:18–01:08] La parte 1 es el registro y de él derivan controles, informes y liquidación; los parámetros de liquidación se actualizan por consultas al abogado laboral, por lo que el módulo no debe dejarlos fijos. ENTREVISTA.
2. [01:10–01:36] En nómina y vacaciones, el módulo debe traer las medidas en estado activo; lo marcado como activo es lo que se liquida en el mes. ENTREVISTA.
3. [01:36–01:53] Que el estado sea el correcto es responsabilidad de quien diligencia; el sistema solo opera con la información que se le da. ENTREVISTA.
4. [02:00–02:48] El sistema debe cruzar los descuentos del mes anterior con los registrados en la agenda donde se hace la prelación; si el colaborador trae una medida y llega otra, hoy ambas quedan activas y quien liquida cambia el estado de la que pasa a «en cola». Se pide una alerta cuando un descuento cambia de activo a en cola. ENTREVISTA y DOCUMENTADO.
5. [02:48–03:05] Dos escenarios: la nueva inactiva una anterior por prelación, o la nueva pasa a cola porque la vigente tiene prelación sobre ella. ENTREVISTA.
6. [03:05–03:29] Si el colaborador tiene inactividad de 30 días, el descuento se suspende únicamente para la agenda actual y debe reactivarse automáticamente una vez se cierre. ENTREVISTA.
7. [03:29–03:49] Los descuentos inactivados en el mes (incapacidad, licencia de maternidad, incapacidad por riesgo laboral) se informan a las entidades. ENTREVISTA.
8. [03:55–04:40] Los conceptos de la base están en el cuadro 8, que lista los conceptos del ERP que hacen parte de la base de los embargos y retenciones (por lo general todos los salariales). Hay que actualizarlo con conceptos nuevos: horas extras por reducción, disponibilidades, retroactivos, bonificaciones salariales de promoción interna, horas adicionales, viáticos, actividades, comisiones y vacaciones pagadas. ENTREVISTA.
9. [04:40–04:55] El sistema debe saber que las vacaciones se liquidan aparte y sumar la parte de nómina y la de vacaciones. ENTREVISTA.
10. [04:56–05:12] La liquidación depende del subtipo (cuadro 4): cuota fija, porcentaje o quinta parte. ENTREVISTA.
11. [05:08–05:38] Embargo judicial: se aplica el porcentaje o valor solicitado y el neto no puede ser inferior al 50 % del devengado; no importa que ese 50 % sea inferior al salario mínimo, porque viene por juzgado. ENTREVISTA.
12. [05:38–06:28] Retención salarial: se aplica el porcentaje o valor solicitado respetando que el neto sea como mínimo un salario mínimo; si el 50 % del devengado supera el mínimo, debe llegar al menos ese 50 %. ENTREVISTA.
13. [06:31–06:53] Ejemplo ilustrativo con un devengado alto: si el 50 % supera el mínimo, se garantiza el 50 %; lo esencial es que el neto nunca baje del mínimo. ENTREVISTA.
14. [06:54–07:14] El SMMLV de 2026 es 1 750 000 y debe ser un parámetro que el módulo lea cuando se actualiza el salario mínimo del año en el software; no puede quedar fijo. En 2024, cuando se redactó el documento, era 1 300 000 [20:10–20:14]. ENTREVISTA.
15. [07:14–08:09] Cuando el colaborador tiene descuentos voluntarios (libranzas, cooperativas, aportes y ahorros voluntarios a pensión, cuentas AFC, membresía, voluntariado, crédito de la fundación, donación al voluntariado), ninguno pasa por encima de los embargos y retenciones, excepto exequias y seguros de vida. ENTREVISTA.
16. [08:09–09:48] Ejemplo ilustrativo con base de 5 millones: la quinta resulta cercana a 650 mil; el neto mínimo garantizado es el 50 % (2,5 millones); queda un margen de unos 1,85 millones para otros descuentos (libranza, aportes, etc.). Primero se descuentan exequias, pólizas y membresías (esta última descrita como una especie de prepagada de salud) y se verifica que no se baje de ese 50 %. ENTREVISTA. El cálculo del ejemplo es coherente con (base − SMMLV) / 5 sin restar salud, pensión ni retención (INFERIDO a partir de la aritmética).
17. [10:04–10:18] Los descuentos que no se pueden aplicar por el tope se suspenden solo en la agenda actual, se genera un informe de inactividades por embargo y se reactivan al cierre de nómina. ENTREVISTA.
18. [10:22–10:55] Hoy ese control se lleva mensualmente en el cuadro de novedades de nómina; la reactivación al cierre es para volver a verificar al mes siguiente, porque la medida puede haberse terminado o levantado y un descuento inactivo corre riesgo de no aplicarse. ENTREVISTA.
19. [10:55–11:19] El control del límite hoy se lleva en un «cubo» llamado estado de cuentas: muestra cédula, nombre, entidades con embargo o retención, meses descontados, límite y saldo. ENTREVISTA.
20. [11:19–11:49] El módulo debe llevar el control del límite y dar un estado de saldos mensual; si el cálculo supera el saldo, se descuenta solo el saldo. En cuota fija el valor es exacto; en quinta y porcentaje varía por mes (p. ej. horas extras). ENTREVISTA.
21. [11:56–12:31] Nunca se descuenta más del saldo, por ser mala práctica. ENTREVISTA.
22. [12:31–13:26] Cuando una medida termina por saldo, se verifica que continúen las que estaban en cola según la prelación (primero en el derecho). ENTREVISTA.
23. [13:26–13:51] Prestaciones sociales: se aplica el porcentaje o valor solicitado si el registro dice que afecta prestaciones, respetando que el colaborador reciba el 50 % neto de su prestación. ENTREVISTA.
24. [13:51–14:34] El ERP actual falla en saldos porque trata los procesos como independientes: descuenta lo que queda en nómina, pero no lo de vacaciones, cesantías ni prima. Por eso se lleva el estado de cuenta a mano; el módulo debe sumar todos los procesos en el valor liquidado final y calcular el saldo real. ENTREVISTA.
25. [14:34–15:39] Liquidación de contrato: aplican los mismos pasos que nómina y vacaciones; lo primero es identificar los conceptos a considerar, porque puede incluir vacaciones e indemnizaciones. Estos casos se validan siempre con el abogado, porque no se pueden hacer descuentos de forma arbitraria. ENTREVISTA.
26. [15:21–15:35] Cuando no hay particularidad, el embargo se liquida normal en la liquidación como se haría por nómina. ENTREVISTA.
27. [15:39–16:25] Caso previo: una modificación de la medida pidió incluir indemnizaciones; el abogado dijo que regía el documento original. Por eso la afectación de indemnizaciones no debe quedar amarrada. ENTREVISTA.
28. [16:41–17:00] Las vacaciones en principio no deberían tocarse aunque se consideren una prestación, pero se han tocado, incluso por libranzas. ENTREVISTA.
29. [17:01–18:15] Acuerdo: dejar una casilla que, al liquidar contrato, permita indicar qué conceptos adicionales (vacaciones, indemnización) se incluyen en la base. ENTREVISTA.
30. [18:19–18:40] En liquidación se debe considerar el saldo, porque puede que con los conceptos normales ya se cumpla el límite. ENTREVISTA.
31. [18:41–18:58] La estructura del plano usa la macro que el Banco Agrario entregó a una colaboradora de Tesorería; los tipos de documento de identidad hay que actualizarlos (cédula de extranjería, PPT, etc.). ENTREVISTA.
32. [19:25–19:47] La base embargable son los valores base del embargo; no incluye incapacidades, licencias ni accidentes (toda inactividad queda fuera de la base). ENTREVISTA.
33. [19:47–20:28] El módulo debe determinar los conceptos salariales según el cuadro 8 (a actualizar); el éxito del cálculo depende de que la base embargable quede bien. ENTREVISTA.
34. [20:06–20:28] La quinta es la base embargable menos el salario mínimo, por los días laborados, dividido en 5; el 50 % se calcula sobre la base embargable. ENTREVISTA (la fórmula se dicta de forma confusa; INFERIDO que el SMMLV se prorratea por días).
35. [20:34–21:30] El «cupo de libranza depurado» suma salario, bonificación y promoción interna, menos el 8 % de esa suma, entre dos; se incluyó como ayuda para los cupos de libranza. Se considera útil como adelanto del módulo de estudios de cupo que se solicita aparte, porque se verifican los descuentos que ya tiene la persona. ENTREVISTA.
36. [21:33–21:54] El tipo de descuento habilita campos según cuota fija, porcentaje o quinta parte. ENTREVISTA.
37. [22:03–23:30] El documento contiene ejemplos que cubren incapacidad, vacaciones, enfermedad, quinta, 50 %, cuota fija y porcentaje, cada uno con tres escenarios y su explicación. ENTREVISTA.
38. [23:50–24:15] Si no se paga menos que el mínimo, se pueden descontar dos cuotas fijas; incluso dos de la misma naturaleza. ENTREVISTA.
39. [24:26–26:26] Consulta reciente al abogado laboral: se suman quinta y porcentaje (p. ej. 20 % + 20 % = 40 %) y se pueden aplicar ambos si no se excede el 50 % que se debe respetar al devengado; ambos por juzgado. ENTREVISTA.
40. [26:33–28:15] Criterio actualizado: solo cabe una quinta («dos quintas no se puede»). Si ya está ocupada la quinta y llega un porcentaje equivalente (20 %), no se aplica; si llegan dos porcentajes distintos (20 % y 20 %), se pueden aplicar ambos; si llegan quinta y 20 %, se deja la quinta. Los ejemplos del documento deben cambiar. ENTREVISTA.
41. [28:29–29:22] Retención del 50 %: nada que hacer en el ejemplo. Retención de cuota fija junto con retención del 50 %: no se puede aplicar la segunda si no se respeta el mínimo; la segunda hay que revisarla. ENTREVISTA.
42. [28:42–29:07] Esos ejemplos son para repasar con quien desarrolle, y los que figuran en el documento hay que actualizarlos. ENTREVISTA.
43. [29:30–29:45] El proceso se ha aprendido con el acompañamiento del abogado laboral, consultando caso por caso. ENTREVISTA.
44. [29:48–30:10] Informes pedidos (esqueletos incluidos en el documento): levantamientos (paz y salvo), medidas en cola, medidas en insolvencia (se piden externamente), y un Excel de liquidación que debe actualizarse con lo que se hace hoy. ENTREVISTA.

## 4. Reglas de negocio candidatas y contradicciones

### Reglas candidatas

- R1. [01:29–01:36] En nómina y vacaciones solo se liquidan las medidas en estado activo. (Coincide con RULE-EMB-015 y 017.)
- R2. [02:44; 12:56] Alerta cuando un descuento cambia de activo a en cola. (Coincide con RULE-EMB-064.)
- R3. [03:05–03:29] Inactividad de 30 días: suspensión solo en la agenda actual, con reactivación automática al cerrar. (Coincide con RULE-EMB-025.)
- R4. [03:29–03:49] Los descuentos no aplicados por incapacidad, maternidad o riesgo laboral se informan a la entidad. (Coincide con RULE-EMB-052.)
- R5. [05:08–05:38] Embargo judicial: neto ≥ 50 % del devengado, sin considerar el mínimo. (Confirma RULE-EMB-030.)
- R6. [05:38–06:28] Retención salarial: neto ≥ 1 SMMLV, o el 50 % del devengado si es mayor. (Confirma RULE-EMB-031.)
- R7. [06:54–07:14] El SMMLV es parámetro por año; el módulo lo lee del valor vigente en el software. (Confirma lo que plantea Q-EMB-041.)
- R8. [07:14–08:09] Los descuentos voluntarios no pueden superar los embargos y retenciones, salvo exequias, seguros de vida (y membresía, según el ejemplo); se pausan solo para la agenda actual. (Coincide con RULE-EMB-034 y 035; matiza el orden: ver contradicciones.)
- R9. [10:15–10:31] Los descuentos pausados se reactivan al cierre de nómina. (Matiza RULE-EMB-051.)
- R10. [11:19–12:31] El descuento nunca excede el saldo pendiente; el módulo lleva el saldo y lo reporta mensualmente. (Coincide con RULE-EMB-037 y 065.)
- R11. [12:31–13:26] Al terminar una medida por saldo, continúan las que estaban en cola por prelación. (Coincide con RULE-EMB-063.)
- R12. [13:26–13:51] En prestaciones, solo se descuenta si el registro dice que afecta prestaciones, respetando el 50 % neto de la prestación. (Coincide con RULE-EMB-036.)
- R13. [13:51–14:34] El saldo real suma todos los procesos (nómina, vacaciones, prima, cesantías). (Coincide con RULE-EMB-076.)
- R14. [17:29–18:15] En liquidación de contrato se pueden incluir conceptos adicionales (vacaciones, indemnización) por una marca que se activa solo al liquidar; los casos atípicos se consultan al abogado.
- R15. [19:34–19:47] Incapacidades, licencias y accidentes de trabajo no entran a la base embargable. (Coincide con RULE-EMB-056 y 079 en espíritu.)
- R16. [20:06–20:19] La quinta usa el SMMLV por los días laborados (INFERIDO). (Coincide con RULE-EMB-057.)
- R17. [26:33–28:15] Solo se aplica una quinta por colaborador; si la quinta está ocupada, otro descuento porcentual equivalente no se aplica; dos porcentajes distintos sí pueden coexistir mientras no se supere el 50 %.
- R18. [23:50–24:15] Dos cuotas fijas pueden coexistir mientras el neto no baje del mínimo. (Coincide con RULE-EMB-059.)

### Contradicciones y tensiones

- C1. [24:26–26:26] frente a [26:33–28:15]: en la misma sesión primero se dice que quinta + porcentaje se aplican si suman ≤ 50 %, y luego que, si la quinta ya está ocupada, un 20 % no se aplica. Esto refina o contradice RULE-EMB-058 (concurrencia bajo el 50 %). Ver nuevas preguntas.
- C2. [12:27–12:44 de ENT-07] frente a [24:26–26:26 de esta sesión]: la exclusión del embargo judicial cuando hay alimentos o retención contra la concurrencia de dos medidas judiciales bajo el 50 %. Mantiene abierta Q-EMB-034.
- C3. [10:15–10:31] reactivar al cierre de nómina: RULE-EMB-051 lo ubica al confirmar la dispersión o el cierre; los demás documentos dicen otras cosas (Q-EMB-017). Aquí el funcional lo ubica en el cierre de nómina.
- C4. [13:26–13:51] El 50 % neto de la prestación se enuncia para toda medida con afectación de prestaciones, sin distinguir tipo, mientras RULE-EMB-036 lo limita a alimentos y cooperativas (Q-EMB-019).
- C5. [07:57–08:09] Las excepciones a la cascada son exequias y seguros de vida; luego se añaden membresía y póliza en el ejemplo [09:17–10:03]. RULE-EMB-034 no menciona estas excepciones explícitamente (INFERIDO; verificar el texto completo de esa regla).
- C6. [28:34–29:22] La combinación cuota fija + retención del 50 % se declara no aplicable (la segunda), y se dice que los ejemplos deben revisarse; RULE-EMB-059 dice que solo es válida si la primera fue la cuota fija. El funcional no lo cierra.
- C7. [17:29–18:15] La inclusión de indemnizaciones en liquidación de contrato queda sujeta a consulta; RULE-EMB-036 no la contempla.

## 5. Preguntas existentes que cierra o matiza

- **Q-EMB-005 (topes por naturaleza):** cierra, con confirmación verbal del funcional: embargo judicial neto ≥ 50 % del devengado aunque sea menor que el mínimo; retención neto ≥ 1 SMMLV, o 50 % si es mayor [05:08–06:28].
- **Q-EMB-004 (qué es el cubo):** cierra en lo funcional: es el cubo «estado de cuentas» con cédula, nombre, entidades, meses descontados, límite y saldo [10:55–11:19], en la carpeta de embargos (ENT-07 [22:40]); sigue pendiente quién lo mantiene y si se alimenta de SAHI o es manual.
- **Q-EMB-015 (quinta antes o después de salud, pensión y retención):** matiza. El ejemplo y la fórmula dictada trabajan sobre la base embargable menos el SMMLV, sin mencionar deducciones de ley [08:17–09:09; 19:25–20:19].
- **Q-EMB-017 (cuándo se reactivan los descuentos pausados):** matiza. El funcional dice al cierre de nómina [03:25; 10:15–10:31]; no habla de apertura del siguiente periodo ni de dispersión.
- **Q-EMB-018 (prestaciones y liquidación: inmediato o cierre definitivo):** matiza. Se pide sumar todos los procesos en el valor liquidado final para calcular el saldo real [14:19–14:34]; no se dice cuándo se resta.
- **Q-EMB-019 (50 % neto en prestaciones y embargos civiles):** matiza; el 50 % neto de la prestación se enuncia en general [13:36–13:47].
- **Q-EMB-020 (cascada fija o configurable):** matiza. Se pide que los parámetros no queden fijos [00:56–01:08] y se listan los descuentos y sus excepciones [07:14–08:09]. No se contesta si la cascada completa es configurable.
- **Q-EMB-032 (cupo de libranza depurado):** matiza. Es una ayuda para cupos de libranza que podría adelantar el módulo de estudios de cupo, no una regla de embargo [20:34–21:30].
- **Q-EMB-033 (quinta prorrateada por días):** matiza a favor de la versión prorrateada, con dictado confuso [20:06–20:19]; no se aclara qué cuenta como día laborado.
- **Q-EMB-034 y Q-EMB-035 (prelación y concurrencia):** matizan, con los criterios de la consulta reciente (hallazgos 39–41).
- **Q-EMB-038 (liquidación de contrato: topes):** matiza. Rigen los mismos pasos que nómina y vacaciones [14:34–14:39] y se valida con el abogado cuando hay vacaciones o indemnizaciones [14:51–15:03].
- **Q-EMB-039 (prestaciones afectadas):** matiza; se habla de prima y cesantías y de vacaciones solo como excepción [16:45–16:58].
- **Q-EMB-040 (conceptos base):** matiza. El cuadro 8 de conceptos está desactualizado y debe sumar conceptos nuevos [04:20–04:40; 19:51–19:58]. Sigue abierto quién mantiene la parametrización.
- **Q-EMB-041 (SMMLV por año):** cierra en lo funcional: parámetro por año; 2026 = 1 750 000 [06:54–07:14]. Sigue abierto quién lo actualiza y desde cuándo rige.
- **Q-EMB-046 / Q-EMB-043 a Q-EMB-045 (plano del banco):** sin respuesta; solo se confirma que los tipos de documento deben actualizarse [18:58–19:07].
- **Q-EMB-052 (motivos de no descuento):** matiza con los motivos de inactividad: incapacidad, licencia de maternidad, incapacidad por riesgo laboral [03:39–03:49].

### Preguntas nuevas

- Si la quinta ya está ocupada y llega un porcentaje equivalente, ¿el segundo queda en cola o se rechaza con carta? ¿Aplica el mismo criterio cuando el primero en llegar es el porcentaje y luego llega la quinta?
- Cuando se suman quinta y porcentaje, ¿el tope del 50 % se mide sobre el devengado o sobre la base embargable, y cuál es el efecto en el neto de retenciones?
- ¿Se deben registrar y reportar las consultas al abogado laboral (fecha y criterio) como parte del módulo, para que los cambios de criterio sean parámetros auditables?
- ¿Las exclusiones a la cascada (exequias, seguros de vida, membresía, póliza) son una lista cerrada o configurable, y quién la mantiene?
- En liquidación de contrato, ¿quién decide si se incluyen indemnizaciones y vacaciones en la base: el funcional de nómina o el abogado, y en qué momento queda registrado?
- ¿Cuál es la lista vigente de conceptos salariales del cuadro 8 y quién la aprueba cuando se crea un concepto nuevo?
- ¿Los tipos de documento de identidad permitidos en el plano del banco (cédula de extranjería, PPT, etc.) coinciden con los del ERP?
- ¿El informe de medidas en insolvencia y el de levantamientos se piden a quién externo y con qué periodicidad?
- Para el «estado de saldos mensual», ¿con qué estructura y a quién se entrega?

## 6. Datos de sistema mencionados

- ERP: SAHI (transcrito SAGI, Ságil); parámetros de salario mínimo por año.
- Cuadro de control en Excel (cuadros 1 a 4 y 8) y cubo «estado de cuentas» en la carpeta de embargos.
- Cuadro de novedades de nómina mensual para control de inactividades.
- Informe de inactividades por embargo; informes de levantamientos, medidas en cola, medidas en insolvencia; Excel de liquidación.
- Macro del Banco Agrario para el plano, en manos de Tesorería; tipos de documento (cédula, cédula de extranjería, PPT).
- Procesos que afectan embargos: nómina, vacaciones, prima, cesantías, liquidación de contrato.
- Descuentos voluntarios institucionales: libranzas, cooperativas, aportes y ahorros voluntarios a pensión, cuentas AFC, membresía, voluntariado, crédito de la fundación, donación al voluntariado, exequias, seguros de vida.
- Parámetros: SMMLV 2026 = 1 750 000; SMMLV 2024 = 1 300 000; tope 50 %; 8 % en cupo de libranza; inactividad de 30 días.
- Volúmenes: no se mencionan.
