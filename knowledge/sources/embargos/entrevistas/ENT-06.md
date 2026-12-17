# ENT-06 — Montaje del archivo plano del Banco Agrario (parte 2: actualización, cruces y cargue)

- **Sesión:** ENT-06
- **Transcripción de origen:** `Transcripcion_2026_10_28_13_10_48.txt`
- **Fecha (nombre del archivo):** 2026-10-28
- **Duración:** 1686 s (28 min 06 s)
- **Tema principal:** actualización mensual de la macro del Banco Agrario (nuevos, cambios de cuenta y de proceso, ausentes), cruces de valores y cuentas contra ADP y el cubo, exportación del archivo y cargue masivo en el portal del banco.
- **Participantes:**
  - Participante 1: analista de nómina que conduce y muestra el cubo y el portal.
  - Participante 2: analista/auxiliar de nómina que ejecuta el montaje. La atribución de turnos es ambigua en la transcripción (INFERIDO). Se menciona de paso a la jefa de Tesorería como quien aprueba el pago (no participa).

## Resumen

Continúa la sesión ENT-05. Se completan los campos de la macro (demandado, nombres, número de proceso), todos tomados del oficio. Luego se explica el «cubo de embargos»: un Excel que se actualiza cada mes, del cual se suma lo descontado por nómina, vacaciones, liquidación (y prima/cesantías en junio y diciembre) por tercero juzgado para obtener el valor del depósito, y donde se identifican los casos nuevos. Se detallan las revisiones previas: cambios de cuenta judicial, cambios de proceso (p. ej. alimentos que desplazan a la quinta parte), ausentes respecto al mes anterior y dos cruces de valor y de cuenta contra ADP. Después se exporta el archivo, se coordina con Tesorería, se sube por carga masiva al portal del banco (pago por PSE), se verifican registros y total, y se descargan comprobante y detalle como soporte.

## Hallazgos

1. [00:12] ENTREVISTA. Tipo e identificación del demandado, nombres y apellidos de ambas partes y el número de proceso salen del oficio; el oficio es la única fuente de todos los campos de la macro.
2. [01:16] ENTREVISTA. La primera vez se llenó uno por uno con los documentos físicos; un caso nuevo exige repetirlo.
3. [01:53] OBSERVADO. El «cubo de embargos» es un archivo de Excel (en pantalla: «cubo juzgado 2026») con un resumen por mes y por tercero; cada mes se actualiza el archivo y se copia el resumen [02:14]–[02:25].
4. [02:34] ENTREVISTA. Se filtra por tercero «juzgado» y se suma el total de los tres procesos (nómina, vacaciones, liquidación de contrato); en junio y diciembre también prima y cesantías [03:00]. Ese total es el valor del depósito que se digita en la macro.
5. [03:21] ENTREVISTA. Con una búsqueda cruzada contra el mes siguiente en la columna de observación se identifican los casos nuevos, que se ingresan uno a uno en la macro.
6. [03:53] ENTREVISTA. La macro no permite eliminar filas una vez creada: el número de registro lo asigna la propia macro y no se modifica. Lo que se hace es dejar en blanco los datos de la fila [04:16] [10:50]. Se deben reutilizar o dejar filas en blanco.
7. [04:41] ENTREVISTA. Antes de todo se revisan los cambios de cuenta judicial: un cambio de cuenta llega como una nueva solicitud del juzgado y exige consignar en la cuenta nueva. Se mostró un caso en que la cuenta cambió a la de la oficina de ejecución municipal [06:45]–[07:52].
8. [06:32] ENTREVISTA. Los cambios de cuenta también se registran en el histórico de embargos, aunque el caso de la sesión llegó después del corte del mes.
9. [08:08] ENTREVISTA. También se revisan cambios de proceso: ejemplo de un colaborador a quien se le descontaba la quinta parte y luego llegó una medida de alimentos al 50 %; la liquidación se hizo pero no se actualizó el cambio y siguió el proceso anterior.
10. [10:21] OBSERVADO. En ADP, el colaborador tiene ambas medidas; la diferencia es que una queda «no liquidar» y la otra «liquidar todos los meses». Al cambiar de proceso hay que inactivar el descuento de la quinta y activar el nuevo con su destino de consignación.
11. [10:39] ENTREVISTA. En el archivo del Banco Agrario hay que eliminar toda la línea de la medida anterior (borrando dato por dato) y crear la nueva.
12. [11:26] ENTREVISTA. Se revisan los que no aparecen en el pago del mes actual frente al del mes anterior (búsqueda cruzada) y se investiga en el sistema el motivo: liquidado/retirado, levantamiento o incapacidad (IG).
13. [12:05] ENTREVISTA. Procedimiento: se actualiza el valor de cada fila uno por uno y se marca en gris la fila actualizada; las que quedan sin actualizar se buscan en físico, se anota la novedad (levantamiento, renuncia, incapacidad) y se retiran del archivo. Toda ausencia necesita una justificación.
14. [12:59] ENTREVISTA. Primer cruce: el total del archivo del banco debe coincidir con el total del cubo [13:19].
15. [13:42] ENTREVISTA. Además se hace un cruce persona por persona, en ambos sentidos (archivo y cubo), para evitar poner a una persona el valor de otra [14:11].
16. [14:23] ENTREVISTA. Segundo cruce: la cuenta judicial de la macro contra la cuenta judicial con la que cada juzgado está creado en ADP. En el mes se hallaron diferencias en un grupo pequeño (alrededor de una cuarta parte del total de 53 casos) porque esos juzgados estaban creados en ADP con el código interno del juzgado y no con la cuenta judicial [15:02]–[15:57]. Se revisan contra el físico para descartar que sean cambios de cuenta.
17. [16:01] ENTREVISTA. Cada mes se actualiza y se guarda el listado de cuentas judiciales especiales del banco en el correo soporte.
18. [16:37] OBSERVADO. Con todo actualizado se exporta el formato (la macro genera el archivo plano) y se guarda en la carpeta de pagos/comprobantes de embargos de la empresa, en el mes que corresponde. La macro avisa cuántas personas se exportaron y, si hay un error, no deja guardar [17:14]–[17:30].
19. [17:35] ENTREVISTA. Antes de subir, se coordina con la jefa de Tesorería para confirmar que hay recursos; la analista sube el archivo y Tesorería ejecuta el pago.
20. [17:56] ENTREVISTA. El portal del banco falla con frecuencia; la analista usa un enlace específico que le permite ingresar casi siempre [18:12]. En la sesión el portal estuvo caído y no se pudo mostrar el cargue en vivo; se mostró con material de un pago anterior (OBSERVADO).
21. [20:07] OBSERVADO. El archivo se nombra automáticamente con la fecha y el NIT del consignante; la analista no le pone nombre [20:16]. (La transcripción dice «NIP»; se interpreta como NIT, INFERIDO.)
22. [22:01] ENTREVISTA. En el portal se escoge «recepción por pago en línea PSE», luego depósitos judiciales y la opción de creación masiva (antes se hacía individual) [22:50]. Se carga el archivo, el portal lo valida de nuevo y muestra «cargado con éxito».
23. [23:55] ENTREVISTA. El portal rechaza el archivo si cualquier celda está mal; si la fecha del archivo no es la del día, no lo sube [23:59]. Debe llegar al estado «terminado» y se le da «transmitir» [24:07].
24. [24:30] ENTREVISTA. Antes de entregar a Tesorería se verifican registros cargados y total a pagar; la jefa de Tesorería paga con el botón PSE.
25. [25:10] OBSERVADO. El comprobante muestra consignante (NIT), número de registros, valor del archivo y comisión con IVA. Con el cargue masivo la comisión pasó de cientos de miles a pocos miles de pesos por archivo [25:43]–[26:09].
26. [26:14] ENTREVISTA. Del portal también se baja el detalle por registro (consecutivos, fecha, oficinas, concepto, proceso, cuenta judicial, cuenta de ahorros en cero, valor, tipos de demandante y demandado, nombres), con un rango de fechas; se totaliza para verificar [27:11].
27. [27:39] ENTREVISTA. Finaliza guardando certificados de pago y el Excel de detalle en la carpeta de soporte.

## Reglas de negocio candidatas

- Cambio de cuenta judicial = nueva solicitud: se registra en histórico y el siguiente pago va a la cuenta nueva [06:45].
- Un cambio de proceso (p. ej. entra alimentos y la quinta deja de aplicar) debe reflejarse a la vez en la liquidación, en ADP (inactivar uno, activar otro) y en el archivo del banco [08:36]–[10:39].
- Toda medida que estaba en el pago del mes anterior y no está en el actual debe tener una justificación registrada (levantamiento, retiro, incapacidad, etc.) [11:26] [12:44].
- El valor del depósito por colaborador/juzgado = suma de nómina, vacaciones, liquidación de contrato, y prima/cesantías en junio y diciembre [02:44].
- El total del archivo debe igualar el total del cubo, y también debe cuadrar por persona [13:19] [13:51].
- La cuenta judicial del archivo debe coincidir con la creada en el tercero (juzgado) de ADP [14:30].
- La fecha del archivo debe ser la del día de pago; de lo contrario el banco lo rechaza [23:59].
- Antes del cargue se confirma con Tesorería la disponibilidad de recursos [17:43].
- Tras el pago se descarga y guarda el comprobante y el detalle del banco como soporte, y se verifica su total [26:14].

**Contradicciones y matices**
- RULE-EMB-041/042 y Q-EMB-043: la macro actual no permite eliminar filas y exige filas en blanco; el requisito nuevo prohíbe filas en blanco. El sistema nuevo elimina la necesidad de esa práctica.
- RULE-EMB-076 («el saldo baja con todo lo descontado en el mes»): coincide con la suma por proceso del cubo.
- RULE-EMB-069 (nombre del archivo `GD`+fecha+NIT+`_`+consecutivo): lo dicho aquí es que el nombre lo asigna la macro; consistente.
- Q-EMB-048 (PSE o PIN): se dice que se usa recepción por pago en línea PSE con carga masiva; antes se hacía uno a uno [22:34].
- Se observa que en ADP los juzgados están creados con diferentes identificadores (código interno vs. cuenta judicial), lo que apoya Q-EMB-055 como problema real de datos maestros.

## Preguntas existentes que cierra o matiza

- **Q-EMB-004** (el Cubo): se resuelve en gran parte. El «cubo de embargos» es un Excel mensual (por tercero juzgado) con el resumen de lo descontado por nómina, vacaciones y liquidación; es la fuente del valor del depósito [01:53]–[03:06] y se usa para el cruce de totales [13:19]. Falta saber quién lo mantiene y si es el mismo «Cubo» del flujograma (ACT-10, ACT-14).
- **Q-EMB-048** (archivo PSE o PIN): se responde para depósitos judiciales: se usa recepción por pago en línea PSE con creación masiva de archivo plano [22:01]–[22:57]. Cierra la parte de depósitos judiciales; queda el resto de conceptos.
- **Q-EMB-024** (banco acepta el archivo de 200 caracteres): matiza a favor; el portal valida el archivo, lo acepta cuando está bien y la macro es la que se usa hoy [23:49]–[24:07]. Confirmación formal con Tesorería sigue pendiente.
- **Q-EMB-051** (rechazos del banco): matiza. El portal valida de nuevo y rechaza si hay una celda incorrecta o fecha distinta [23:55]; el estado «terminado» antecede el envío [24:07]. No se describió el manejo de rechazos posteriores (errores 30/33).
- **Q-EMB-047** (consignante y consecutivo): matiza. El nombre del archivo lo genera la macro con fecha y NIT del consignante [20:07]; no se habla del consecutivo diario.
- **Q-EMB-026** (soporte de pago): matiza. Hoy el comprobante y el detalle se bajan del portal y se guardan en la carpeta de soportes [27:46]; Tesorería no lo asocia al tercero en este flujo.
- **Q-EMB-055** (documento del tercero del juzgado): matiza. En ADP unos juzgados están creados con código interno y otros con la cuenta judicial [15:02]; no hay criterio único.
- **Q-EMB-014 / Q-EMB-034** (prelación): el ejemplo del cambio de quinta a alimentos [08:36]–[09:05] sugiere que cuando entra alimentos se deja de aplicar la quinta (exclusión), pero no cierra la pregunta; es un solo caso (INFERIDO).
- **Q-EMB-044** (cuenta de ahorros): reconfirma que va siempre en cero [26:56].
- **Q-EMB-046** (cuenta de 11 o 12 dígitos): no cubierto.
- **Q-EMB-016** (tiempo mensual): sin respuesta de duración; no se dijo cuánto tarda el montaje completo.

## Preguntas nuevas

- ¿Quién mantiene el cubo de embargos y de dónde se alimenta cada mes? ¿Es el mismo «Cubo» del flujograma o es un archivo distinto?
- En ADP algunos juzgados están creados con el código interno y otros con la cuenta judicial: ¿cuál debe ser la llave oficial del tercero juzgado y quién la corrige?
- La macro no permite eliminar filas ni reutilizarlas fácilmente: ¿qué se hace hoy con las filas en blanco al exportar y se puede garantizar que el banco las acepta?
- Cuando se cambia la cuenta judicial de un juzgado, ¿se avisa en alguna parte para no consignar a la cuenta anterior, y desde qué fecha rige?
- Cuando llega una medida de alimentos a un colaborador con quinta parte vigente, ¿quién decide que la quinta deja de aplicar y en qué momento?
- ¿Cuál es el enlace oficial del portal del banco y quién tiene usuario para cargar el archivo? ¿Hay segregación de funciones entre quien sube y quien paga?
- El portal rechaza el archivo si la fecha no es la del día: ¿qué pasa cuando el pago debe adelantarse o aplazarse respecto de la fecha calculada?
- ¿Qué se hace hoy con una medida que reaparece al mes siguiente después de no pagarse (p. ej. tras una incapacidad)?
- El pago en prima y cesantías se suma en junio y diciembre: ¿esos pagos se montan en el mismo archivo mensual o en uno separado?
- ¿Cuánto tarda hoy el montaje completo del archivo, desde actualizar el cubo hasta transmitir?

## Datos de sistema mencionados

- ADP: medidas del colaborador con estado «liquidar»/«no liquidar», terceros juzgado con código interno o cuenta judicial.
- «Cubo de embargos / cubo juzgado 2026» (Excel): resumen por mes y tercero.
- Macro de Excel del Banco Agrario: asigna el número de registro, exporta el formato y valida al guardar.
- Portal del Banco Agrario: recepción por pago en línea PSE, depósitos judiciales, creación masiva, estados «cargado», «terminado», «transmitir»; con inestabilidad conocida.
- Listado mensual de cuentas judiciales especiales activas (guardado en el correo soporte).
- Carpeta de pagos/comprobantes de embargos por empresa y mes.
- Volumen del mes de la sesión: 53 colaboradores/medidas pagadas.
- Roles: analistas de nómina y jefa de Tesorería (aprueba y paga).
- Comisión bancaria: baja de cientos de miles (pago individual) a pocos miles (pago masivo).
