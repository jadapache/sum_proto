# ENT-04 — Liquidación mensual de embargos y retenciones en Excel

## 1. Encabezado

| Campo | Valor |
|---|---|
| ID de sesión | ENT-04 |
| Transcripción de origen | `Transcripcion_2026_10_27_14_13_43.txt` |
| Fecha (del nombre del archivo) | 2026-10-27 |
| Duración | 2894 s (≈ 48 min 14 s) |
| Tema principal | Liquidación manual del mes (ejemplo: septiembre): marcado de conceptos base, cálculo de quinta, 50 % y cupo de libranza, vacaciones inter-periodo, topes de neto, reversión en ADP, doblados, observaciones, revisión de netos y cruce de terceros |
| Participante 1 | Profesional junior de nómina (conduce la demostración) |
| Participante 2 | Líder funcional del proyecto por parte de nómina (con intervenciones de la profesional). Las etiquetas se mezclan en la transcripción |

Hay mención de una compañera que liquida en paralelo y de las auxiliares de nómina y de vacaciones, ausentes de la sesión. Las etiquetas de hablante no son confiables; los hallazgos se atribuyen al equipo funcional de nómina.

## 2. Resumen

La sesión recorre la liquidación de septiembre, trabajada sobre una copia de la prenómina llamada «liquidación de embargo». Se marcan con color las personas con valores de embargo o retención, se resaltan los conceptos que dan base, se insertan columnas de base embargable, quinta, 50 %, cupo de libranza, tipo de medida y neto a trabajar. Se baja la prenómina de vacaciones para sumar valores de vacaciones y se revisan los empleados con menos de 30 días (por vacaciones o por incapacidad). Luego se liquida medida por medida: cuota fija y quinta por una persona, porcentajes por otra; se garantiza el 50 % del neto en embargos y el mínimo legal (1 SMMLV) en retenciones, desactivando descuentos voluntarios cuando sea necesario. Se revisan los «doblados» (dos medidas por persona), las medidas sin valor con su justificación, los totales contra la relación, los netos bajos en ADP, el efecto de retención en la fuente y los terceros del cubo. En septiembre se liquidaron 89 medidas.

## 3. Hallazgos

1. [00:21–01:09] La liquidación parte de la prenómina entregada cuando la nómina está lista con novedades; se conserva la original y se trabaja en una copia llamada «liquidación de embargo». Tiene su propia hoja de pasos («datos curiosos»). ENTREVISTA.
2. [01:15–02:11] Primer paso: filtrar el concepto de embargos y el de retenciones salariales y marcar con color a quienes tienen valor; esas son las personas a las que se les aplica el descuento. ENTREVISTA.
3. [02:30–04:25] Se resaltan los conceptos que dan base embargable: sueldo, recargos nocturnos y dominicales (diurnos y nocturnos), horas extras (nocturnas, festivas diurnas y nocturnas) y sus equivalentes de «reducción», retroactivos, bonificaciones salariales y temporales, bonificación por promoción interna, horas adicionales, actividades adicionales, comisiones y red de horas adicionales. Los demás (descuentos) se ordenan aparte. ENTREVISTA. (Material para Q-EMB-040.)
4. [04:28–05:12] Los descuentos se organizan por prioridad para identificar cuáles se pueden inactivar al cumplir el embargo. ENTREVISTA.
5. [05:12–05:44] Se insertan columnas: base embargable, quinta y 50 %. Quinta: según se dice, (base embargable − mínimo legal) prorrateado por 30 días y dividido por 5. El 50 % es la base embargable por 50 %. INFERIDO que el orden exacto de las operaciones coincide con (base − SMMLV)/5; la frase dictada es ambigua. ENTREVISTA.
6. [05:45–06:13] «Cupo de libranza»: suma de salario, bonificación y promoción interna, menos el 8 % de descuentos del trabajador, dividido en dos. Siempre se calcula aunque no siempre se usa. ENTREVISTA. (Material para Q-EMB-032.)
7. [06:18–06:53] Columna de «tipo» de medida: cuota fija, quinta, 50 %, 30 %, 35 % o 20 %, según lo que pida cada oficio; se trae de la relación de embargos mediante BUSCARV. ENTREVISTA.
8. [07:04–07:51] «Neto a trabajar» = neto de la prenómina (SAHI/ADP, final) menos el 50 %. Es una alerta: nunca debe ser negativo; negativo indica que se pasa del 50 %. ENTREVISTA.
9. [08:06–08:52] La prenómina de nómina no trae vacaciones; hay que bajar también la prenómina de vacaciones y, uno a uno, ver quién de los embargados tuvo vacaciones en el mes. ENTREVISTA.
10. [09:00–10:48] Se filtran los empleados con menos de 30 días en nómina; los días faltantes deben estar en vacaciones. Se suma al valor de vacaciones y al neto el valor de vacaciones pagado. ENTREVISTA. (Coincide con RULE-EMB-028.)
11. [11:29–13:26] Si las vacaciones cruzan de periodo, se completa solo la parte proporcional hasta 30 días y el resto se anota para el mes siguiente. La suma del valor de este mes y del siguiente debe igualar el total de vacaciones. Estos casos se marcan en amarillo con nota. ENTREVISTA. (Coincide con RULE-EMB-028.)
12. [13:39–14:36] Provisión: cuando pasan muchos días (aprox. 10 o más) al mes siguiente en salarios bajos, hay que revisar si se deja provisión. Con una cuota fija baja y neto holgado no se hace. ENTREVISTA. (Material para Q-EMB-053.)
13. [15:46–17:19] Para quienes no tienen los 30 días por incapacidad, la quinta se calcula proporcional a los días realmente laborados («tiempo en días»), no a los de incapacidad; solo se ajusta la quinta. ENTREVISTA. (Confirma RULE-EMB-029, 056 y 057.)
14. [17:25–18:32] Se revisan las provisiones de vacaciones: en el cuadro de las auxiliares de vacaciones se mira si hay provisión del mes siguiente. En el ejemplo la provisión no era de embargos sino de una retención de cooperativa. Se revisa siempre porque pueden existir valores de retención o de embargo. ENTREVISTA.
15. [18:37–19:57] La relación ya actualizada (ver ENT-03) se pasa al libro de liquidación y por BUSCARV se traen tipo, valor de embargo judicial y valor de retención; esos valores son de partida, no los finales. ENTREVISTA.
16. [20:20–21:03] En septiembre se liquidaron 89 medidas. El trabajo se divide: una profesional liquida cuota fija y quinta; otra, los porcentajes. ENTREVISTA.
17. [21:19–21:54] Medida del 50 % de retención salarial: se debe garantizar que el colaborador reciba el 50 % y que no se descuente más de eso. Si el colaborador tiene descuentos voluntarios (aportes, cooperativa, préstamos de terceros, cafetería, celulares, parqueadero, línea de financiación, AFC, membresía, crédito de voluntariado, especialización), se inactivan para subir la retención; solo salud, pensión y fondo (4 % + 4 %) son de ley. ENTREVISTA. (Material para Q-EMB-020.)
18. [22:59–24:36] En retención salarial (cooperativas) hay que garantizar el mínimo legal (1 SMMLV, ≈1,75 M mencionado como valor vigente del año) cuando el 50 % del colaborador queda por debajo; en ese caso se desactivan descuentos voluntarios para subir el valor de la retención sin pasar del límite. ENTREVISTA.
19. [24:48–26:16] Los descuentos a inactivar se relacionan en una hoja de «inactividades por embargo» de la carpeta de unificación de novedades mensuales (por empresa: FC, HIC, zona franca, etc.); los auxiliares de nómina los inactivan o eliminan en SAHI/ADP. ENTREVISTA.
20. [26:25–27:18] Embargos judiciales (20 %, 30 %, 35 %, 50 %, alimentos): se garantiza que reciba el 50 % del neto, sin aplicar el mínimo legal aunque ese 50 % sea inferior. ENTREVISTA. (Confirma RULE-EMB-030, 031 y Q-EMB-005.)
21. [27:26–28:49] Quinta: exclusiva de embargos judiciales; el embargo no puede superar el valor calculado de la quinta. Si es menor es porque el colaborador necesitaba ese valor para terminar el límite de la medida. También se revisa a quienes tienen salario bajo. ENTREVISTA.
22. [29:01–30:38] Cuota fija: no se puede liquidar más de lo que pide el oficio; normalmente es igual cada mes y solo cambia cuando el neto no alcanza o cuando es la última cuota. Si la cuota fija de retención deja al colaborador bajo el mínimo, se reduce la cuota (ejemplo: de la cuota pedida a un valor menor para garantizar el mínimo). ENTREVISTA. (Confirma RULE-EMB-060.)
23. [30:38–31:31] Hay colaboradores con una cuota fija y una retención al mismo tiempo (también un 50 % y un embargo): se aplican juntas si no pasan del 50 %. ENTREVISTA. (Matiza RULE-EMB-058/059.)
24. [31:19–32:06] En resumen: en cuota fija de retención se valida que el neto sea al menos el 50 % y no menor al mínimo; los embargos garantizan el 50 % aunque sea inferior al mínimo. ENTREVISTA.
25. [32:36–33:10] Código de colores: amarillo = el valor cambió respecto al mes anterior; verde = igual al mes anterior. ENTREVISTA.
26. [33:12–34:00] Al liquidar se cambia el valor en ADP; si la nómina está en estado inicial (INI) a veces hay que devolver al empleado de uno en uno; si está en línea no es necesario. ENTREVISTA.
27. [34:04–36:25] «Doblados»: colaboradores con dos medidas (dos retenciones, o una de embargo y una de retención). Se revisan uno a uno para que la suma de lo asignado a cada medida cuadre con el total de la liquidación del colaborador. Se identifican en una columna duplicada de la cédula y se marcan en rosado. ENTREVISTA. (Confirma RULE-EMB-078.)
28. [36:31–38:44] Medidas con valor «NA» (no aparecen en la liquidación de nómina): se revisan por liquidación (retiro), incapacidad (IG), licencia de maternidad o insolvencia, y se registra una observación en texto libre con el motivo. Todo el que no tenga valor debe tener justificación: un blanco significaría que se está dejando de descontar. ENTREVISTA. (Confirma RULE-EMB-052 y Q-EMB-052.)
29. [38:44–39:30] Conciliación: el total de embargos y retenciones de la liquidación debe ser igual al de la relación; cualquier diferencia indica un error. ENTREVISTA. (Confirma RULE-EMB-077.)
30. [39:31–40:00] Los embargos suelen subirse a ADP medida a medida a medida que se liquidan, no al final. ENTREVISTA.
31. [39:45–41:16] Revisión de netos en ADP: tras inactivar descuentos, se revisa uno a uno, hasta un millón aproximadamente, que quienes deben recibir el mínimo realmente lo reciban; se marcan en negrita. Los de 50 % se revisan aparte (marcados en gris), generalmente los de 50 a 20 %. ENTREVISTA. (Confirma RULE-EMB-079.)
32. [42:15–42:21] Regla de revisión: los netos menores al mínimo corresponden a juzgados y deben recibir el 50 %. ENTREVISTA.
33. [42:27–43:46] Se revisa que el total de embargos y retenciones de la nueva prenómina sea igual al liquidado, porque otros procesos modifican la prenómina. La retención en la fuente se aplica al final, por lo que se filtra por ese concepto para ver quién queda con retención. ENTREVISTA.
34. [43:46–45:41] La retención en la fuente solo cambia a salarios altos; solo dos casos (en el ejemplo) cambian por retención en la fuente en el último periodo, y se revisa que sigan recibiendo el 50 %. Esto se hace cuando el equipo de retención confirma que terminó y antes de subir al cubo. Ha ocurrido que quedaran por debajo. ENTREVISTA. (Material para Q-EMB-054.)
35. [45:48–47:53] Cruce de terceros: una vez actualizado el cubo, se bajan los terceros desde el cubo (sección «estado de pagos» de embargos), se comparan uno a uno con la liquidación (juzgado, oficina de ejecución, etc.), y se deja observación para los no aplicables. Hasta ahí llega la liquidación manual. ENTREVISTA.
36. [48:04] Cierre de la sesión de liquidación manual.

## 4. Reglas de negocio candidatas y contradicciones

Reglas candidatas (ENTREVISTA):

- RC-01 [02:36–04:25] Base embargable = suma de conceptos salariales marcados (sueldo, recargos, horas extras y de reducción, retroactivos, bonificaciones salariales, temporales y por promoción interna, horas adicionales, actividades adicionales, comisiones, red de horas adicionales). Lista base para Q-EMB-040.
- RC-02 [05:19–05:44] Quinta = (base embargable − SMMLV), ajustado por 30 días y dividido por 5; 50 % = base × 50 %. INFERIDO sobre el orden exacto.
- RC-03 [16:33–17:19] Con menos de 30 días por incapacidad, la quinta se calcula con los días laborados; solo la quinta cambia. (Confirma RULE-EMB-056/057.)
- RC-04 [07:25–07:51] Neto a trabajar = neto de prenómina − 50 % de la base; nunca puede ser negativo.
- RC-05 [26:44–27:18] Embargo judicial (incluye alimentos): neto ≥ 50 % de lo que corresponda aunque sea inferior al mínimo. (Confirma RULE-EMB-030.)
- RC-06 [22:59–24:36] Retención salarial: neto ≥ mínimo legal; si el 50 % queda por debajo, se desactivan descuentos voluntarios y luego se reduce la retención. (Confirma RULE-EMB-031/060/061.)
- RC-07 [27:35–28:27] El embargo por quinta nunca supera la quinta calculada; solo es menor si termina el límite de la medida.
- RC-08 [29:01–29:35] La cuota fija nunca supera lo pedido por el oficio.
- RC-09 [30:55–31:19] Cuota fija + retención/embargo simultáneos se permiten si no superan el 50 %. (Matiza RULE-EMB-058/059.)
- RC-10 [38:17–38:38] Toda medida sin valor debe tener motivo registrado; no se admiten blancos. (Respalda RULE-EMB-052.)
- RC-11 [39:03–39:30] El total de la liquidación de embargo debe ser igual al de la relación; sin diferencias. (Confirma RULE-EMB-077.)
- RC-12 [43:20–45:41] Tras la retención en la fuente se revisa nuevamente el neto de quienes cambian, para que sigan recibiendo el 50 % o el mínimo.
- RC-13 [11:29–14:36] Con vacaciones inter-periodo se completa solo la parte hasta 30 días y se anota el saldo para el mes siguiente; la suma de ambos meses debe igualar el total.
- RC-14 [13:43–14:18] Con 10 o más días de vacaciones que pasan al mes siguiente en salarios bajos se evalúa dejar provisión de la medida.

Contradicciones y matices:

- C-01 Instructivo vs práctica (Q-EMB-034): el instructivo dice que el embargo judicial solo se aplica si no hay alimentos ni retención; aquí se aplican cuota fija + retención/embargo si no pasan del 50 %.
- C-02 RULE-EMB-059 dice que cuota fija + retención del 50 % solo vale si la cuota fija llegó primero; en la sesión se dice que se aplican «al tiempo» si no pasan el 50 %, sin mencionar orden de llegada. Queda sin confirmar.
- C-03 Cálculo de la quinta: RULE-EMB-057 usa SMMLV × días laborados; la sesión lo describe como prorrateo de la quinta por días («tiempo en días»), sin precisar si se prorratea el SMMLV o el resultado.
- C-04 Quinta sin restar salud ni pensión: la base embargable se forma solo con conceptos salariales y no resta salud/pensión/retención en la fuente (Q-EMB-015). El 4 % + 4 % se menciona como descuento de ley que no se inactiva.
- C-05 Cupo de libranza: se describe como (salario + bonificación + promoción interna) menos 8 % y dividido en dos, siempre calculado; no se vincula a una regla de negocio explícita (Q-EMB-032).
- C-06 Volumen: 89 medidas liquidadas en septiembre frente a ~106 medidas activas (Q-EMB-002).

## 5. Preguntas existentes y nuevas

### Cierra o matiza

- Q-EMB-005 (matiza, aún falta confirmación): embargo judicial garantiza 50 % aunque sea inferior al mínimo; retención garantiza mínimo legal. [22:59; 26:44]. Coincide con lo ya documentado.
- Q-EMB-015 (matiza): la base se arma solo con conceptos salariales marcados y no se mencionan resta de salud/pensión/retención en la fuente al calcular la quinta; el 4 % + 4 % solo se cita como descuento de ley no inactivable. [02:36–05:44; 22:37]. Sigue abierto si se debe restar.
- Q-EMB-019 (matiza): los topes por naturaleza aplican a embargos y retenciones en nómina; prestaciones no se trataron. [26:44].
- Q-EMB-032 (matiza): el cupo de libranza se calcula como (salario + bonificación + promoción interna) menos 8 %, dividido en dos; se calcula siempre. [05:45–06:13]. Falta saber a qué medidas aplica.
- Q-EMB-033 (cierra en parte): se prorratea por días laborados (tiempo en días) cuando hay incapacidad. [15:46–17:19]. Falta definir qué cuenta como día laborado con vacaciones de otro periodo.
- Q-EMB-035 (matiza): una cuota fija y una retención pueden aplicarse a la vez si no se pasan del 50 %. [30:55–31:19]. No aborda orden de llegada.
- Q-EMB-040 (matiza): se lista la base de conceptos (sueldo, recargos, horas extras, retroactivos, bonificaciones, comisiones, horas adicionales y red de horas adicionales). [03:00–04:25]. No se confirma el número 22 ni quién mantiene la parametrización.
- Q-EMB-020 (matiza): los descuentos inactivables se listan (aportes, cooperativa, préstamos de terceros, cafetería, celulares, parqueadero, línea de financiación, AFC, membresía, crédito de voluntariado, especialización); salud, pensión y fondo no. [22:04–22:37]. No hay orden de cascada explícito.
- Q-EMB-053 (matiza): la revisión de provisiones consiste en consultar el cuadro de las auxiliares de vacaciones para ver si el mes siguiente tiene provisión y de qué proceso (embargo, retención). [17:25–18:32].
- Q-EMB-054 (matiza): la retención en la fuente se revisa al final, después de que el equipo de retención termina y antes de subir al cubo; solo se recalcula si el neto baja del 50 %/mínimo. [43:20–45:41]. Falta saber si se recalcula el embargo o solo se verifica el neto.
- Q-EMB-052 (confirma): observaciones en texto libre para cada medida sin valor; ningún blanco. [36:31–38:38].
- Q-EMB-022 (matiza): la incapacidad parcial solo cambia la base de la quinta, no la prelación. [17:13–17:19].
- Q-EMB-002 (matiza): 89 medidas liquidadas en septiembre. [20:26].
- Q-EMB-004 (matiza): el cubo también aporta los terceros («estado de pagos» de embargos) y el saldo. [46:21–46:53].

### Preguntas nuevas (listas para copiar)

- ¿La cuota fija pedida por un oficio puede reducirse por el mínimo legal, y esa reducción queda como saldo pendiente o se pierde? ¿Cómo se registra el motivo?
- ¿Qué criterio exacto decide dejar provisión cuando pasan días de vacaciones al mes siguiente (el umbral de ~10 días es oficial o criterio de las profesionales)?
- ¿Quién inactiva los descuentos voluntarios en SAHI/ADP (auxiliares de nómina) y cómo se registra la lista de inactividades por empresa? ¿Es el mismo informe del AS-IS o hay uno por cada empresa?
- ¿El «neto a trabajar» (neto de prenómina − 50 %) es una regla oficial o una guía de alerta de la plantilla?
- ¿Qué ocurre si la retención en la fuente cambia el neto después de subir el embargo a ADP? ¿Se reabre la liquidación o solo se verifica?
- ¿Con qué frecuencia el equipo se queda por debajo del mínimo o del 50 % por la retención en la fuente (hubo casos)? ¿Qué se hizo al detectarlo?
- ¿Por qué se liquidan unas medidas en paralelo por dos personas (cuota fija y quinta frente a porcentajes) y cómo se evita el cruce en el mismo archivo?
- ¿La quinta del ejemplo restó 1 SMMLV completo o el prorrateado por días? Indicar el orden de las operaciones del cálculo (base, mínimo, días, división por 5).
- ¿El orden de llegada se aplica cuando hay cuota fija y retención simultáneas (RULE-EMB-059) o basta con que la suma no supere el 50 %?

## 6. Datos de sistema mencionados

- SAHI/ADP: prenómina de nómina y prenómina de vacaciones (dos descargas); estado inicial (INI) o en línea; edición de valores en novedades; a veces se nombra «SAGI» (INFERIDO: mismo ERP o nuevo sistema).
- Excel «liquidación de embargo» (copia de la prenómina) con columnas de base embargable, quinta, 50 %, cupo de libranza, tipo de medida y neto a trabajar; códigos de color (amarillo/verde/rosado/negrita/gris); hoja de pasos «datos curiosos».
- Relación de embargos (ver ENT-03), traída con BUSCARV.
- Cuadro de las auxiliares de vacaciones (descuentos de vacaciones y provisiones).
- Carpeta de unificación de novedades mensuales con hoja de «inactividades por embargo» (por empresa).
- Cubo «estado de pagos» de embargos (terceros y saldos), actualizado tras el cierre de retención en la fuente.
- Calendario: orden de la liquidación después de la prenómina de nómina; retención en la fuente al final; revisión de netos hasta ~1 millón.
- Volúmenes: 89 medidas liquidadas en septiembre; 7 colaboradores con días en vacaciones en el ejemplo; 2 casos con cambio por retención en la fuente.
- Valor de referencia: el SMMLV vigente en 2026 se menciona como ≈ 1,75 millones de pesos.
