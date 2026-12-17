# ENT-07 — Solicitud de mejora, parte 1: registro de información del embargo y retención salarial

## 1. Encabezado

- **ID de sesión:** ENT-07
- **Transcripción de origen:** `Transcripcion_2026_11_06_14_48_06.txt`
- **Fecha (según el nombre del archivo):** 2026-11-06 (la cabecera interna indica 2026-11-10, que es la fecha de procesamiento del archivo)
- **Duración:** 1515 s (~25 min); la transcripción termina cuando se anuncia que la liquidación se grabará en otra sesión (ENT-08)
- **Tema principal:** presentación del documento de solicitud de mejora (parte 1) para un módulo de embargos y retenciones salariales en el ERP: registro, estados, prelación, subtipos de descuento, notificaciones, informes y saldos.
- **Participantes (por rol, inferido):**
  - Participante 1: funcional de nómina que lidera la explicación del documento (INFERIDO).
  - Participante 2: segundo funcional de nómina que complementa y hace preguntas de aclaración (INFERIDO).
  - Nota: la asignación de turnos entre los dos participantes es inestable en la transcripción; en varios tramos las frases del mismo hablante aparecen con ambas etiquetas. No se atribuye ningún hallazgo a una persona concreta.
  - En la transcripción aparecen variantes del nombre del ERP («SAGI», «SAGE», «Saji»); se asumen como SAHI (INFERIDO).

## 2. Resumen

Dos funcionales de nómina recorren con pantalla compartida el documento de solicitud de mejora que se pidió a TI en 2024 (el nombre del área aparece transcrito como «EDIZ»). La idea de origen es un módulo propio dentro de los procesos del ERP (ruta mencionada: procesos > administración > embargos) que reemplace el cuadro de control en Excel. Explican los campos del registro: consecutivo de llegada, fecha de recepción, estado de la medida (cuadro 1), estado del empleado (cuadro 2), tipo y subtipo de descuento (cuadros 3 y 4), si afecta prestaciones, tipo de deudor, datos de consignación, correo de la entidad y del colaborador, y usuario que registra. Insisten en que el consecutivo da el orden de llegada («primero en el tiempo») pero la naturaleza legal da el orden de aplicación («primero en el derecho»). Piden que el módulo genere las cartas de respuesta a entidades (con visto bueno de Jurídico Laboral), la notificación al colaborador, el soporte de pago mensual a las retenciones y los informes. Descartan varios campos de saldos del formato original porque las cartas no los necesitan, y dejan los saldos para la sesión de liquidación.

## 3. Hallazgos

1. [00:17–00:57] El requerimiento se elevó a TI en 2024; la idea era un módulo exclusivo para embargos y retenciones dentro del ERP, accesible desde el menú de procesos. ENTREVISTA.
2. [00:59–01:33] Hoy el proceso se lleva de forma manual en un cuadro de Excel; la meta es que el módulo adopte esos mismos campos. ENTREVISTA.
3. [01:37–01:45] El tema se dividió en varias partes por su extensión y complejidad normativa; esta sesión cubre la primera (registro). ENTREVISTA.
4. [02:06–02:26] Debe existir un consecutivo por documento para que, si en un mismo día llegan medidas de la misma naturaleza, el sistema aplique la que llegó primero. DOCUMENTADO (lectura del formato) y ENTREVISTA.
5. [02:44–03:07] El estado de la solicitud puede ser nueva o modificación (cambio de límite, cuantía, cuota, tipo de descuento o cuenta de consignación) o en cola. ENTREVISTA.
6. [03:13–03:42] Ejemplo oral: tres retenciones de tres cooperativas llegan el mismo día a distintas horas; hoy el orden de llegada se controla a mano y el consecutivo debe reflejarlo. ENTREVISTA.
7. [04:06–05:40] La prelación por naturaleza (alimentos, luego retención salarial, luego embargo) prevalece sobre la hora de llegada: una medida que llegó después puede ser «primera en el derecho». El sistema debe poder distinguir ambos criterios; el consecutivo sirve solo de indicador y se describe como una «fórmula lógica». ENTREVISTA.
8. [05:43–06:13] Es responsabilidad de quien registra ingresar la información de forma cronológica; se pide un campo para adjuntar los soportes porque hoy se escanea toda la solicitud y se guarda en una carpeta exclusiva de embargos en la unidad compartida. ENTREVISTA.
9. [06:33–06:43] Se captura la fecha de recepción (día, mes, año). ENTREVISTA.
10. [07:00–07:15] Estados de la medida (cuadro 1): nuevo, modificación, en cola, insolvencia (por la ley de insolvencia), suspensión (para retenciones salariales), levantamiento (para embargos judiciales) y terminado. ENTREVISTA.
11. [07:36–07:50] La empresa debe descontar hasta el límite de la medida; si la entidad lo actualiza, debe enviar un documento nuevo y eso se registra como modificación del límite. ENTREVISTA.
12. [07:50–08:08] En una modificación se carga el consecutivo inicial y se guarda en el historial; se describe como otra solicitud con otra condición, «puros condicionales». ENTREVISTA.
13. [08:13–08:49] Estados del empleado (cuadro 2): activo (estado en el ERP; aun activo, con incapacidad no se descuenta, porque el descuento depende de las novedades del mes), liquidado (con fecha de liquidación), no registra en ninguna base, practicante y fallecido. ENTREVISTA.
14. [08:57–09:08] Llegan solicitudes sobre personas sin vínculo con la empresa; para «no registra» se necesita un campo para escribir el nombre. ENTREVISTA.
15. [09:15–09:28] Practicantes: no se les aplica el descuento por ahora, aunque la última reforma laboral podría modificarlo; se mantiene la etiqueta de practicante. ENTREVISTA.
16. [09:30–10:06] El estado del empleado y de la medida sirven para informar a las entidades por qué no se aplica (liquidado, en cola, etc.); el sistema debe generar las cartas. ENTREVISTA.
17. [10:06–10:33] Las cartas son formatos pro forma elaborados con apoyo del abogado laboral: ya no labora, en cola, no aparece en la base de datos, licencia de maternidad, entre otros. ENTREVISTA.
18. [10:36–11:08] Hoy las respuestas las elabora manualmente Jurídico Laboral; se quiere que salgan del módulo con visto bueno de Jurídico Laboral, y que el envío siga siendo por correo. ENTREVISTA.
19. [11:12–11:23] Los terceros (entidades) están creados en el ERP; el módulo debe llamarlos desde allí. ENTREVISTA.
20. [11:31–11:51] El número de proceso identifica el embargo judicial; el número de pagaré identifica las retenciones salariales; «ICTs» (en la transcripción; INFERIDO: ICETEX) se trata dentro de las retenciones salariales. ENTREVISTA.
21. [11:53–12:12] Tipo de descuento (cuadro 3): alimentos (vienen por juzgado), retenciones salariales (cooperativas u otras entidades) y embargos judiciales (juzgados). ENTREVISTA.
22. [12:15–12:44] Al recibir una medida, las de otros tipos pasan a «en cola»; la retención está por encima del embargo judicial siempre que no haya alimentos, y el embargo judicial se aplica solo si el colaborador no tiene alimentos ni retención. ENTREVISTA. (Ver contradicciones.)
23. [12:53–14:44] Subtipo de descuento (cuadro 4): cuota fija (habilita campo de valor), porcentaje (habilita campo de porcentaje) o quinta parte (casilla que dispara un cálculo en la liquidación). El juez en alimentos puede ordenar cuota fija, porcentaje o quinta parte. ENTREVISTA.
24. [14:44–15:36] El registro debe indicar si el descuento afecta prestaciones y cuáles (puede ser solo prima, solo cesantías o ambas); el subtipo para prestaciones puede ser distinto del de la nómina (p. ej. porcentaje en nómina y cuota fija en las primas de junio y diciembre), por lo que esa condición no debe quedar amarrada a la inicial. ENTREVISTA.
25. [15:47–16:27] El tipo de deudor (deudor o codeudor) se pide porque a veces el colaborador no sabe en qué calidad firmó y puede tener varias deudas con la misma entidad; la empresa está obligada por ley a descontar de todas formas. Se necesita el número de pagaré. ENTREVISTA.
26. [16:30–16:56] Datos de consignación (banco, número y tipo de cuenta) aplican a las retenciones salariales; para embargos judiciales rige la estructura del archivo plano del Banco Agrario. ENTREVISTA.
27. [16:56–17:17] Una colaboradora de Tesorería gestionó con el banco una macro; se pregunta si se puede anclar al módulo o si los datos pueden bajar a esa estructura. ENTREVISTA.
28. [17:22–17:53] Se registra el correo de la entidad (para enviar constancia de pago y relación de descuentos), con campo para adjuntar el soporte de pago; el módulo debe enviar mensualmente el soporte de pago a todas las entidades de retenciones. ENTREVISTA.
29. [17:55–19:06] Notificación al colaborador: correo pro forma que informa la llegada de la retención, adjunta el documento y fija una fecha límite dentro de la agenda de nómina para que el colaborador se acerque a la entidad (reducir cuota, paz y salvo). No es obligación legal, es una formalidad de la empresa. ENTREVISTA.
30. [19:08–20:17] Se agrega la idea de enviar ese correo desde el mismo módulo: se registra el correo del colaborador y una casilla dispara el envío con una estructura predefinida (existe en una hoja «Informe»). ENTREVISTA.
31. [20:19–20:33] Se registra el nombre del usuario de nómina que digita el descuento. ENTREVISTA.
32. [20:36–20:56] Si el empleado está liquidado, se registra la fecha real de liquidación del contrato. ENTREVISTA.
33. [21:12–21:50] Los campos de saldo/estado que el Excel mantiene por entidad probablemente ya no se necesitan: una nueva retención con otra activa se informa como «en cola», sin decir a la entidad que está pendiente, y solo los juzgados exigen información de a qué entidad se descuenta, cuando la solicitan. ENTREVISTA.
34. [21:57–22:08] Para las cartas no se necesitan saldos. ENTREVISTA.
35. [22:08–22:33] Se dice que todo debe estar amarrado al ERP, pero hoy el ERP no lleva el control de saldos de forma confiable: en algunos casos el saldo falla y no se conoce la causa. ENTREVISTA.
36. [22:40–22:58] Los saldos hoy se manejan mediante un «cubo» dentro de la carpeta de embargos; se concluye que el documento de solicitud original no contempló saldos y se tratarán al final. ENTREVISTA.
37. [23:03–23:41] Informes pedidos: registro mensual en Excel de lo recibido; informe de embargos y retenciones recibidos en el mes por estado del empleado y los pendientes o en cola. Se subraya que es un tema crítico, porque un error puede acarrear sanciones. ENTREVISTA.
38. [23:44–23:59] Informe de novedad para pago con los datos de consignación (uno para retenciones salariales y otro para juzgados) y el plano para el pago con la estructura del Banco Agrario. ENTREVISTA.
39. [24:01–24:37] Notificación al colaborador con campos año, mes, cédula y nombre; si no se puede generar la comunicación directamente, que el sistema entregue el cuadro para copiar y pegar en el correo pro forma. ENTREVISTA.
40. [24:39–25:01] Al final se anuncia la parte 2, liquidación, que se graba en otra sesión. ENTREVISTA.

## 4. Reglas de negocio candidatas y contradicciones

### Reglas candidatas

- R1. [02:06–02:26] Cada documento recibido recibe un consecutivo de registro que refleja el orden de llegada. (Coincide con RULE-EMB-001.)
- R2. [04:06–05:40] El orden de aplicación lo define primero la naturaleza legal y, entre medidas de igual naturaleza, el orden de llegada; llegar antes no da prioridad frente a una naturaleza superior. (Coincide con RULE-EMB-013.)
- R3. [07:50–08:08] Una modificación debe cargar el consecutivo inicial y conservar el historial. (Coincide con RULE-EMB-062.)
- R4. [08:25–08:49] Un colaborador activo con incapacidad en el mes no tiene descuento ese mes. (Coincide con RULE-EMB-025.)
- R5. [08:51–08:57; 20:50–20:55] Si el empleado está liquidado, se registra la fecha real de liquidación del contrato. (Coincide con RULE-EMB-006.)
- R6. [09:15–09:28] A los practicantes no se les aplica descuento; la condición debe ser parametrizable. (Coincide con RULE-EMB-005 y RULE-EMB-027.)
- R7. [10:39–10:59] Toda carta de respuesta a una entidad requiere visto bueno de Jurídico Laboral antes de enviarse. (Coincide con RULE-EMB-054.)
- R8. [11:41–11:51] Se identifica el número de proceso para embargos judiciales y el número de pagaré para retenciones y créditos educativos.
- R9. [14:53–15:36] El indicador de afectación de prestaciones se registra por separado del subtipo de descuento de la nómina, con su propio subtipo y valor para las prestaciones.
- R10. [15:47–16:27] Se registra el tipo de deudor (deudor o codeudor); la obligación del empleador de descontar no depende de ello.
- R11. [17:42–17:49] Mensualmente se envía a cada entidad de retenciones salariales el soporte de pago y la relación de descuentos. (Coincide con RULE-EMB-046 a 048.)
- R12. [21:19–21:42] A una entidad con medida en cola se le responde que no se puede aplicar porque el colaborador tiene un descuento activo, sin informar que queda pendiente.
- R13. [18:09–18:24] La notificación al colaborador es una formalidad de la empresa y no una obligación legal. (Matiza RULE-EMB-016.)

### Contradicciones y tensiones

- C1. [12:27–12:44] «El embargo judicial se aplica solo si el colaborador no tiene alimentos ni retención» contradice RULE-EMB-058 y RULE-EMB-033 (concurrencia hasta el 50 %), y a lo que se dice en ENT-08 (ver allí) sobre aplicar dos embargos o una retención y un embargo mientras no se exceda el 50 %. Es la misma tensión que Q-EMB-034 recoge entre el instructivo y un ejemplo.
- C2. [07:00–07:15] Los estados nuevo, modificación, en cola, insolvencia, suspensión, levantamiento y terminado se nombran como un solo conjunto, mientras RULE-EMB-015 y otros ya los separan entre estado y subestado de la medida. Confirma la mezcla que Q-EMB-007 señala.
- C3. [08:25–08:44; 08:13] El estado «activo» del empleado se menciona como el estado en el ERP, no como un estado derivado de las novedades del mes; difiere del uso del estado en RULE-EMB-004 solo en matiz. INFERIDO.
- C4. [22:08–22:33] La necesidad de saldos queda fuera del documento original de solicitud, pero RULE-EMB-065 los trata como requisito de la fase 3 (estado de saldos mensual). Se aclara en ENT-08.

## 5. Preguntas existentes que cierra o matiza

- **Q-EMB-004 (qué es el cubo):** matiza. Es el control de saldos que hoy se lleva en un archivo dentro de la carpeta de embargos [22:40–22:47]; su detalle se amplía en ENT-08. Sigue pendiente quién lo mantiene y de dónde se alimenta.
- **Q-EMB-007 (catálogo de estados):** matiza. Se enumeran los valores del cuadro 1 de la medida y del cuadro 2 del empleado [07:00–07:30; 08:13–09:30], pero no las transiciones ni la distinción estado versus subestado.
- **Q-EMB-009 (tipos de alta):** matiza. Del lado del alta se citan nuevo y modificación [02:44; 07:08].
- **Q-EMB-010 (fecha límite en el correo):** matiza. Se dice que es una fecha determinada dentro de la agenda en que se liquida la nómina [18:47]. Sigue sin saberse si sale del calendario de nómina.
- **Q-EMB-012 (plantillas oficiales de correo y cartas):** matiza. Existen formatos pro forma de cartas elaborados con ayuda del abogado laboral y un correo pro forma al colaborador [10:06–10:33; 18:09–18:24]; no se dice que estén aprobados por escrito.
- **Q-EMB-027 (plantillas avaladas):** matiza en el mismo sentido que Q-EMB-012 [10:06–10:57].
- **Q-EMB-034 (prelación vs. concurrencia):** matiza. Aquí se enuncia la regla de exclusión [12:27–12:44]; ENT-08 aporta la lectura de concurrencia (ver allí). Sigue abierta.
- **Q-EMB-037 (datos bancarios de la entidad en retenciones):** matiza. Se pide capturar banco, número y tipo de cuenta en retenciones [16:40–16:50] y se llama a los terceros desde el ERP [11:17]; no se dice dónde vive ese dato.
- **Q-EMB-039 (prestaciones afectadas):** matiza. Se citan prima y cesantías, y «las dos» [15:08–15:14]; no se mencionan intereses de cesantías ni vacaciones.
- **Q-EMB-052 (catálogo de motivos de no descuento):** matiza. Se citan motivos de las cartas: ya no labora, en cola, no aparece en la base de datos, licencia de maternidad [10:15–10:25].
- **Q-EMB-024 / Q-EMB-043 a Q-EMB-046 (plano Banco Agrario):** sin respuesta; solo se confirma que existe una macro del banco que se quiere anclar al módulo [16:56–17:17].

### Preguntas nuevas

- ¿Debe el módulo permitir registrar, además de la fecha de recepción, la hora de llegada para ordenar medidas recibidas el mismo día, o basta el consecutivo? (El funcional describe el consecutivo como indicador, no como el criterio final.)
- ¿Con qué regla exacta debe el sistema decidir que una medida llegada después es «primera en el derecho» frente a una anterior ya activa: reordena en cola las activas del mes en curso o solo aplica desde el siguiente periodo?
- ¿El estado «activo» del empleado es el estado del ERP o se deriva de las novedades del mes (incapacidad, licencia)? ¿Quién decide el estado a efectos del embargo?
- ¿Las cartas a entidades deben salir con visto bueno de Jurídico Laboral en todos los casos o solo en los motivos de no aplicación no estándar?
- Para las entidades de retenciones, ¿el soporte de pago mensual se envía a un solo correo por entidad (el registrado en el maestro) o puede haber varios destinatarios según la entidad?
- ¿El tipo de deudor (deudor o codeudor) condiciona alguna regla de cálculo o solo es dato informativo?
- ¿Cómo se debe registrar el subtipo de descuento distinto para prestaciones (porcentaje en nómina, cuota fija en primas) si ambos viven en la misma medida?
- El ICETEX se trata dentro de las retenciones salariales: ¿tiene reglas propias de tope o de prelación?
- ¿Cuántos tipos de documento de identidad (cédula de extranjería, PPT, etc.) deben admitirse en el registro y quién actualiza esa lista? (se menciona en ENT-08, pero afecta al formulario de registro).

## 6. Datos de sistema mencionados

- ERP: SAHI (transcrito como SAGI, SAGE, Saji). Ruta propuesta del nuevo módulo: procesos > administración > embargos.
- Carpeta compartida de embargos en la unidad de red de la fundación (nombre transcrito de forma ininteligible), con el cuadro de control, los soportes escaneados y el cubo de saldos.
- Cuadro de control en Excel: cuadros 1 (estado de la medida), 2 (estado del empleado), 3 (tipo de descuento y prelación), 4 (subtipo), con hoja «Informe» que contiene la estructura del correo al colaborador.
- Terceros de las entidades creados en el ERP; el módulo debe consultarlos.
- Plano del Banco Agrario y macro entregada por el banco a Tesorería; sistema de «cubo» de saldos.
- Documento de solicitud de mejora presentado a TI en 2024.
- Plazos y volúmenes: soporte de pago mensual a entidades de retenciones; correo al colaborador con fecha límite dentro de la agenda de nómina. No se mencionan volúmenes.
