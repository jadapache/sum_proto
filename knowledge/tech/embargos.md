---
type: tech
module: embargos
project_state: legacy
updated_at: 2026-12-17
consolidated_from:
  - SRC-016 (instructivo de liquidación de embargos, 12 hojas)
  - SRC-006 (macro del archivo plano de depósitos judiciales: hojas y código VBA leídos sin ejecutar)
  - SRC-005 (libro de prenómina de septiembre 2026: estructura y fórmulas)
  - SRC-001, SRC-002, SRC-003 (descripción del AS-IS en SAHI/ADP)
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Tech — Embargos y Retenciones Salariales (AS-IS técnico)

> Cómo funciona hoy la operación **por dentro**: pantallas de SAHI/ADP, estructura del Excel de liquidación, fórmulas y catálogos. Sirve para diseñar el modelo de datos y el motor del módulo nuevo; el comportamiento deseado está en `product/embargos.md`. Etiqueta de evidencia: `OBSERVADO` (leído directamente en el soporte). **Sin datos personales:** las hojas con filas de colaboradores (SRC-016, hojas «Ejemplos 1», «LIQUIDACIÓN» y la oculta) se leyeron solo por estructura y fórmulas.

## SAHI/ADP: dónde se opera hoy

| Pantalla | Para qué se usa en embargos |
|---|---|
| Procesos > Atención al personal > Hoja de Vida | Verificar si el colaborador está activo o liquidado (una consulta por empresa del grupo) |
| Procesos > Administración > Novedades Generales | Registrar el embargo o la retención, uno a uno, e inactivar o reactivar descuentos |
| Procesos > Liquidación > Proceso de Liquidación | Devolver al empleado de Prenómina a Inicial y volver a Prenómina |
| Informes > Novedades por terceros (Liquidación > Consulta de Gestión > Reporte a Terceros) | Descargar la relación de pago de retenciones, un NIT a la vez |

**Campos que SAHI permite en Novedades:** concepto (embargo judicial o retención salarial), tercero, valor monto inicial (deuda total; si no hay límite se digita un valor superior a 100 millones), valor saldo actual, valor cuota mensual (para porcentaje y quinta se digita 100.000 de relleno y luego se edita tras calcular en Excel). `OBSERVADO` (SRC-001).

**Defecto conocido de saldos:** cada vez que se devuelve la nómina de Prenómina a Inicial en el mismo mes, SAHI resta otra vez la cuota de «Valor Saldo Actual». Por eso se consulta un cubo de información externo (ver Q-EMB-004). `OBSERVADO` (SRC-001, SRC-002).

**Comportamiento por defecto:** al abrir un periodo, SAHI trae el valor liquidado en la nómina del mes anterior; el profesional lo recalcula cada mes. `OBSERVADO` (SRC-016, hoja «Ejemplos 1»).

## Estructura de SRC-016

| Hoja | Contenido | Datos personales |
|---|---|---|
| Parte 1 | Procedimiento de registro (recepción, estado del empleado, descuento, deudor, consignación, notificación, liquidación, informes) | No |
| Anexo 1 | Cuadro de control: 27 columnas con instrucciones de cada campo e informes a solicitar | No |
| Parte 2 | Procedimiento de liquidación en 10 actividades | No |
| Anexo 2 | Reglas de liquidación para nómina y vacaciones, prestaciones sociales y liquidación de contrato | No |
| Estructura pines | 14 campos de un plano alterno para el banco (ver Q-EMB-036) | No |
| Cuadros | 8 catálogos (ver abajo) | No |
| Ejemplos 1 | 9 ejemplos resueltos de liquidación sobre filas de colaboradores | **Sí** |
| En cola | Solo encabezados de un informe de medidas en cola | No |
| Insolvencia | Solo encabezados de un registro de insolvencias | No |
| Liquidación | Plantilla mensual con una fila por colaborador de la sábana (≈ 4.300 filas) | **Sí** |
| Hoja2 | Vacía | No |
| Liquidación embargo (**oculta**) | Versión anterior de la plantilla (≈ 1.800 filas) | **Sí** |

## Cuadro de control (Anexo 1)

Campos del registro histórico, que hoy viven solo en Excel porque SAHI no tiene dónde guardarlos. Sirven de insumo para el modelo de datos del módulo.

- **Identificación y trazabilidad:** consecutivo por documento (único y cronológico), año y mes (agenda de nómina en que se recibe), fecha de recepción (DD/MM/AAAA), estado del embargo o retención, estado del empleado.
- **Colaborador:** cédula, nombres y apellidos, fecha de liquidación (si está liquidado), usuario SAHI que registra.
- **Entidad y obligación:** nombre de cooperativa o juzgado, límite de la medida, número de pagaré o de proceso, tipo y subtipo de descuento, si afecta prestaciones (y cuáles), tipo de deudor, pagaré diligenciado (sí/no).
- **Pago y notificación:** datos de consignación, correo de la entidad (con campo para adjuntar el soporte de pago), notificación al colaborador (casilla que envía el correo automáticamente).
- **Medidas vigentes del colaborador (para detectar concurrencia):** entidad con la que tiene embargo o retención actualmente, tipo de embargo, límite, descuentos a la fecha, saldo a la fecha, otros embargos o retenciones en cola.

**Instrucciones relevantes del Anexo 1:**
- Si dos documentos de la misma naturaleza llegan el mismo día, prevalece el consecutivo; el registrador carga en orden cronológico.
- Modificación: se carga el consecutivo inicial, se guarda historial, se inactiva el registro inicial y se inicia la nueva solicitud.
- Estado «No registra en ninguna base»: habilitar un campo para el nombre; el tratamiento está por definir (nota de la propia hoja, Q-EMB-007).
- Embargo judicial: se despliega la estructura del plano; retención salarial: banco, número y tipo de cuenta.

**Informes solicitados:** (1) Excel del registro mensual; (2) embargos y retenciones del mes por estado del empleado, con los pendientes en cola; (3) novedad para pago con datos de consignación, deuda y empleado, una para retenciones y otra para juzgados; (4) plano del Banco Agrario; (5) notificación al colaborador con año, mes, cédula, nombre, entidad, límite, tipo y subtipo de descuento, número de pagaré o proceso, fecha de recepción y tipo de deudor.

## Catálogos (hoja «Cuadros»)

| Cuadro | Contenido |
|---|---|
| 1. Estado del embargo o retención | Nuevo, Modificación, En cola, Insolvencia, Suspensión y/o Levantamiento, Terminado |
| 2. Estado del empleado | Activo, Liquidado, No registra en ninguna base de datos, Practicante, Fallecido |
| 3. Tipo de descuento y prelación | 1 Alimentos (envía a «En cola» a los demás); 2 Retención salarial (por encima del embargo judicial salvo alimentos); 3 Embargo judicial (se aplica si no hay alimentos ni retención) |
| 4. Subtipo de descuento | 1 Cuota fija (campo con valor); 2 Porcentaje (campo con porcentaje); 3 Quinta parte ((base − SMMLV)/5) |
| 5. Tipo de deudor | 1 Deudor, 2 Codeudor |
| 6. Tipo de embargo | 1 Ejecutivo, 6 Alimentos |
| 7. Tipos de documento | 1 Cédula de ciudadanía, 2 NIT |
| 8. Conceptos base para liquidar | Sueldo, recargo nocturno, recargo dominical diurno y nocturno, horas extras (nocturna, festiva diurna y nocturna), disponibilidad, retroactivos (incluidos horas y vacaciones), bonificación salarial, bonificación temporal salarial, bonificación de promoción integral, horas adicionales, viáticos de alimentación, actividades adicionales, comisiones, vacaciones pagadas, prima de servicios, cesantías |

La hoja «Estructura pines» cita «Cuadro 5» y «Cuadro 6» para concepto y tipo de documento, pero en «Cuadros» esos catálogos son el 6 y el 7: la numeración quedó desfasada.

## Plantilla de liquidación mensual (hoja «Liquidación»)

Una fila por colaborador de la sábana de SAHI, en bloques de columnas:

1. **Datos del colaborador y devengados:** cédula, nombre, cargo, tipo de contrato, ingreso, salario, bonificaciones base, jornada, días y «Tiempo (Días)», y cada concepto devengado (sueldo, recargos, extras, ausentismos, retroactivos, transporte, bonificaciones, comisiones, etc.) hasta «Total devengado» y vacaciones.
2. **Cálculo:** base embargable, quinta, 50 %, cupo de libranza depurado.
3. **Descuentos por orden:** embargo judicial, retención salarial, tipo, «neto a trabajar», neto, y luego embargo y retención ajustados con «neto final».
4. **Deducciones voluntarias:** aportes, descuento cooperativa, préstamos de terceros, cafetería, póliza de seguros, exequias, parqueadero y ajustes de pensión.
5. **Deducciones de ley y otras:** total de deducciones, salud, pensión, fondo de solidaridad pensional, retención en la fuente, aporte voluntario a pensión, seguro privado de pensión, servicio médico, cuota sindical, propiedad horizontal, anticipos, otros descuentos, celulares, AFC y otros.

**Fórmulas observadas** (la plantilla usa el SMMLV de 2024 escrito dentro de la fórmula y 30 días fijos):

| Columna | Fórmula observada (en palabras) |
|---|---|
| Base embargable | Suma de sueldo, recargos, horas extras y sus variantes «RED», retroactivos (también de horas), bonificación salarial, bonificación temporal, bonificación de promoción integral, horas adicionales, viáticos de alimentación, actividades adicionales y comisiones. **Excluye** transporte y rodamiento, subsidio de transporte, bonificación no salarial, auxilio de alimentación y los ausentismos |
| Quinta | (base embargable − SMMLV/30 × días) / 5, con el SMMLV y los días escritos dentro de la fórmula |
| 50 % | Base embargable × 50 % |
| Cupo libranza depurado | ((salario + bonificación base + bonificación de promoción integral) − 8 % de esa suma) / 2. La fórmula de la hoja repite una columna (bonificación base) en el primer término en lugar de la de promoción integral; ver Q-EMB-032 |

La base **no resta** salud, pensión ni retención en la fuente. Ver actualización de Q-EMB-015 en `product/embargos.md`.

## Hoja oculta «Liquidación embargo»

Versión anterior de la plantilla: separa horas y días por concepto, agrega prima y cesantías por cambio de salario, y deducciones como restaurante y cuota de participación. Tiene el devengado total, el 50 % y la quinta, y al final las columnas «Embargo», «Retención», «Tipo» y «Observación». No hay instrucciones propias; parece un antecedente de la hoja vigente (Q-EMB-042).

## Ejemplos resueltos (resumen de reglas, sin datos personales)

| # | Caso | Lo que enseña |
|---|---|---|
| 1 | Embargo judicial del 50 %, con incapacidad | El porcentaje no depende de los días. Si el neto queda bajo el 50 %, no se descuentan los aportes voluntarios y se suman al neto |
| 2 | Embargo judicial de quinta, con vacaciones de periodo anterior | A la base se suma el valor de los días de vacaciones del otro periodo y al neto, el neto de esas vacaciones |
| 3 | Quinta con un día de incapacidad | La quinta usa el SMMLV por los días realmente laborados |
| 4 | Embargo judicial del 35 %, sin límite de medida | Un embargo puede no traer límite; el control de saldo sigue por cuadro |
| 5 | Retención de cuota fija más embargo de quinta | Se aplican ambos si la suma no supera el 50 % de la base |
| 6 | Embargo de quinta más embargo del 20 %, con incapacidad | Se suman ambos; el descuento se limita al saldo faltante de la medida |
| 7 | Retención del 50 % | El neto debe quedar en al menos 1 SMMLV; se reduce el descuento en la diferencia |
| 8 | Retención de cuota fija | Igual: se reduce hasta garantizar 1 SMMLV de neto |
| 9 | Dos retenciones (cuota fija y 50 %) | Primero se inactiva el descuento de cooperativa y se suma al neto; luego se ajusta. Solo es válido si la primera retención en llegar fue la cuota fija |

Control de saldos: el cuadro de control compara el saldo del mes anterior menos el descuento del mes, y lleva una columna de saldo por mes.

## Informes «En cola» e «Insolvencia»

- **En cola** (encabezados): año, mes, estado, NIT, ciudad, cédula, nombre, cooperativa o juzgado, datos de la deuda, límite, otros embargos o retenciones, informe.
- **Insolvencia** (encabezados): orden, año, mes, empresa a la que está vinculado el colaborador, ciudad, estado del empleado, cédula, nombre, cooperativa o juzgado, fecha de aplicación de la insolvencia, fecha de recepción, notificación al colaborador, observaciones, registrado, fecha de liquidación, entidad actual, tipo de embargo, límite, descuentos a la fecha, saldo, otros embargos en cola, informe.

# Archivo plano del Banco Agrario (SRC-006)

El archivo que hoy se sube al portal del banco para consignar depósitos judiciales sale de un libro con macro. **La macro no se ejecutó**: se leyeron sus hojas y el código VBA descomprimido. Etiqueta: `OBSERVADO`.

## Contenido del libro

| Elemento | Qué es |
|---|---|
| Hoja «Instrucciones» | Instrucciones oficiales del banco para cada campo (ver abajo) |
| Hoja «Formato» | Bloque del consignante (filas 7 a 14) y tabla de detalle de 17 columnas desde la fila 17 (columna A «Registro»; B a Q los 16 campos de captura). **Trae filas con datos de demandados: no copiar** |
| Hoja oculta «Lista» | Códigos de tipo de documento (1 a 6) y de tipo de depósito (1 a 7) para las listas desplegables |
| Código VBA | Un módulo de unas 1.170 líneas: la rutina de exportación, la limpieza de campos y la numeración y filtro de registros. Las hojas se protegen al abrir con una clave escrita en el código (no se registra aquí) |

## Instrucciones oficiales del banco

| Campo | Regla del banco |
|---|---|
| Año, mes, día, consecutivo | Fecha en que se valida, carga y aplica el archivo y número consecutivo de archivo por día |
| Tipo de identificación (consignante, demandante, demandado) | 1 Cédula de ciudadanía, 2 Cédula de extranjería, 3 NIT, 4 Pasaporte, 5 Tarjeta de identidad, 6 Permiso por protección temporal |
| Identificación | NIT sin guion y con dígito de verificación |
| Apellidos y nombres | Máximo 20 caracteres cada uno; sin caracteres especiales (incluida la eñe), tildes, números, puntos, comas ni tabulaciones |
| Oficina de origen | Código de la oficina donde se paga; **si se paga por PSE, siempre 30** |
| Oficina de destino | Código de la oficina asociada a la cuenta judicial; se valida en el archivo vigente de cuentas judiciales activas que publica el banco |
| Código del concepto | 1 Depósitos judiciales, 2 Entes coactivos, 3 Cauciones y excarcelaciones, 5 Prestaciones laborales, 6 Cuotas alimentarias, 7 Arancel judicial. El 4 (remates) solo aplica para emisión por PIN |
| Número del expediente | Los 10 primeros o los 10 últimos dígitos del número de proceso; máximo 10 dígitos |
| Cuenta judicial | 11 o 12 dígitos según el código DANE; cada despacho o ente tiene una única cuenta |
| Cuenta de ahorros | **Del beneficiario**, solo para concepto 6 (cuotas alimentarias); máximo 12 dígitos; si no se tiene, 0. Si está abierta por una orden de pago permanente vigente, el depósito se abona directo; si no, queda emitido para autorización del despacho (Acuerdo 11731 de 2021) |
| Valor del depósito | Pesos, sin separadores de miles y con dos decimales si aplica |
| Número del proceso | 23 dígitos. Si el banco responde con error 30 o 33, se debe contactar al despacho: crear el proceso es responsabilidad exclusiva del juzgado o ente coactivo |

## Formato físico del `.TXT` (según la macro)

- **Nombre:** `GD` + año (4) + mes (2) + día (2) + identificación del consignante (11, ceros a la izquierda) + `_` + consecutivo del archivo (2) + `.txt`.
- **Codificación y línea:** ANSI, una línea por registro. Se pide confirmación si el archivo ya existe.
- **Ancho fijo de 200 caracteres** en la cabecera y en cada línea de detalle, sin separadores.
- **Cabecera (1 línea):** total de registros alineado a la derecha en las posiciones 1 a 33 (10 dígitos con ceros); tipo de identificación del consignante en la posición 74; identificación del consignante en 76 a 85 (rellena con espacios a la derecha); apellidos del consignante en 98 a 117 y nombres en 118 a 137 (20 cada uno); el resto, espacios.
- **Detalle (1 línea por medida):**

| Campo | Posiciones | Ancho | Relleno |
|---|---|---|---|
| Consecutivo del registro | 1–6 | 6 | Ceros a la izquierda; lo numera la macro desde 1 |
| Fecha de cargue (AAAAMMDD) | 7–14 | 8 | La misma de la cabecera del libro |
| Oficina de origen | 15–18 | 4 | Ceros a la izquierda |
| Oficina de destino | 19–22 | 4 | Ceros a la izquierda |
| Código del concepto | 23 | 1 | Toma el número entre paréntesis de la lista desplegable |
| Número del expediente | 24–33 | 10 | Ceros a la izquierda |
| Cuenta judicial | 34–45 | 12 | Ceros a la izquierda |
| Cuenta de ahorros | 46–57 | 12 | Ceros a la izquierda (0 si no hay) |
| Valor del depósito | 58–73 | 16 | Con punto decimal y dos decimales; espacios a la izquierda |
| Tipo de identificación del demandante | 74 | 1 | Número entre paréntesis |
| Identificación del demandante | 75–85 | 11 | Ceros a la izquierda |
| Tipo de identificación del demandado | 86 | 1 | Número entre paréntesis |
| Identificación del demandado | 87–97 | 11 | Ceros a la izquierda |
| Apellido y nombre del demandante | 98–137 | 20 + 20 | Espacios a la derecha |
| Apellido y nombre del demandado | 138–177 | 20 + 20 | Espacios a la derecha |
| Número del proceso | 178–200 | 23 | Ceros a la izquierda |

## Limpieza y validación de la macro

- **Texto:** mayúsculas, sin tildes (incluye Ñ→N y Ç→C), y deja solo letras, **dígitos** y espacio (borra puntos, comas y demás). Corta al ancho del campo sin avisar en el momento.
- **Números:** conserva solo los dígitos, rellena con ceros a la izquierda y, si sobran dígitos, **corta los de la derecha**.
- **Valor:** si es negativo lo vuelve positivo; si no es numérico, queda en 0,00.
- **Bloquea** solo en tres casos: campos de la cabecera vacíos; filas con datos pero con algún campo de B a Q vacío (los resalta en naranja y subraya); valores negativos en el depósito.
- **Resumen final:** muestra cuántos campos se truncaron o se ajustaron, pero ya con el archivo escrito.
- **No valida:** longitudes exactas (proceso de 23, cuenta judicial de 12, oficina de 4), catálogo de conceptos, valor igual a 0 ni duplicados.
- **Apoyos de pantalla:** numera la columna «Registro» (la oculta), filtra por número o rango de registro y limpia el filtro.

## Diferencias con las fases (SRC-001 y SRC-003)

| Tema | Fases de mejora | Banco / macro |
|---|---|---|
| Número del expediente | 3 dígitos (posiciones 19 a 21 del radicado) | Hasta 10 dígitos (primeros o últimos 10 del proceso); la macro reserva 10 |
| Cuenta judicial | 12 dígitos exactos | 11 o 12; la macro rellena con ceros a la izquierda |
| Cuenta de ahorros | Cuenta pagadora de la empresa, tomada de parámetros | Cuenta del beneficiario, solo para cuotas alimentarias; 0 en los demás |
| Valor del depósito | Entero, sin decimales | Dos decimales |
| Cabecera y nombre de archivo | No se describen | Cabecera con consignante y total de registros; nombre con fecha, identificación y consecutivo |
| Longitud de nombres | Sin límite | 20 caracteres por apellido y por nombre; sin números |
| Conceptos | 1 y 6 | 1, 2, 3, 5, 6, 7 (el 4 solo por PIN) |
| Número de columnas | 17 | 17 de detalle, más la cabecera |

# Libro mensual de prenómina (SRC-005)

El libro de septiembre de 2026 es el archivo en que Nómina monta y concilia la liquidación del mes (base FCV). Se leyó por estructura y fórmulas; **todas sus hojas con filas traen datos de colaboradores y no se copian**. Etiqueta: `OBSERVADO`.

## Hojas

| Hoja | Filas | Qué es |
|---|---|---|
| Sábana de nómina (`org`) | ≈ 5.590 | Exportación cruda de SAHI: una fila por colaborador con unas 126 columnas de devengados, ausentismos y tiempos. Sin fórmulas |
| Liquidación (hoja de trabajo del profesional) | ≈ 4.810 | Copia de la sábana con ≈ 134 columnas: se agregan base embargable, quinta, 50 %, cupo de libranza, valores de embargo y retención, neto y deducciones voluntarias, de ley y provisiones del empleador. ≈ 29.000 fórmulas |
| Relación de embargos | una por medida | Cuadro de control de las medidas del mes; ver abajo. Tiene fórmulas arrastradas hasta la última fila de la hoja (≈ 1 millón), lo que explica el peso del archivo |
| Terceros | ≈ 37 | Cruce por colaborador y tercero (documento del tercero —en juzgados, la cuenta judicial—, nombre) con el valor por proceso: liquidación de contrato, nómina y vacaciones |
| Embargos | ≈ 52 | Informe de SAHI «Novedades por tercero», base FCV, concepto «Embargo judicial» |
| Retención | ≈ 36 | El mismo informe para «Retención salarial». El tercero sale como «No definido» (NIT 999999) |
| Vacaciones | ≈ 4.810 | Exportación cruda de la prenómina de vacaciones: devengado, deducciones (incluidos embargo, préstamos y cooperativa), aportes y provisiones del empleador |
| Datos curiosos | 31 líneas | Lista de chequeo interna del área (ver abajo). Probablemente es la misma de SRC-018 |

## Cuadro de control «Relación de embargos»

- **Por medida (una fila):** cédula, nombre, tercero, tipo (p. ej. quinta), límite de la medida, y los valores por proceso: prima, embargo judicial y retención de prima, embargo judicial y retención de nómina, cesantías y sus dos retenciones.
- **Prestaciones:** columna con «Aplica prima y cesantías», «No aplica prestaciones sociales» o «Insolvencia».
- **Observaciones (texto libre):** aquí viven los estados de hecho: nuevo, levantamiento en el mes, insolvencia, «no se descuenta desde la nómina del mes», entidad y valor. No hay un campo de estado.
- **Saldos por mes:** una columna de saldo por periodo (septiembre, octubre…).
- **Fórmulas observadas:**
  - Los valores de nómina se traen de la hoja de liquidación con una búsqueda por cédula.
  - El saldo del mes siguiente es el saldo anterior menos **todo lo descontado en el mes en todos los procesos** (prima, nómina y cesantías, embargo y retención).
  - Conciliación por medida: valor liquidado menos valor del informe de SAHI, para embargos y para retenciones.
  - El nombre del tercero sale de la hoja Terceros.
- **Limitación:** la búsqueda por cédula devuelve solo la primera coincidencia. Cuando un colaborador tiene varias medidas, se revisa a mano que el valor de cada una se anote en su casilla y que la suma cuadre con el total del colaborador.

## Lista de chequeo interna (hoja «Datos curiosos»)

**Revisión de la relación (7 pasos):** pasar el saldo del mes anterior; poner en cero los valores del mes; ingresar los embargos nuevos; revisar los recibidos en físico con estado «no registra», inactivo o liquidado en todas las bases del grupo; revisar los levantamientos del mes; revisar los que están en cola y pasarlos al cuadro de control de colas; revisar saldos negativos o cercanos a cumplir el límite.

**Liquidación (22 pasos), lo que añade a lo ya documentado:**
- Copiar la prenómina a otra hoja, filtrar embargos y retenciones para marcar a quién liquidar, y resaltar los conceptos que forman la base.
- Ordenar los descuentos por prioridad de inactivación e insertar columnas para las bases.
- Bajar la prenómina de vacaciones, revisar a quienes no tienen 30 días para sumar vacaciones y ajustar la quinta por días proporcionales, y revisar las provisiones de embargo del proceso de vacaciones.
- Pasar a la relación el tipo de liquidación y los valores de embargo y retención; revisar los que quedan sin color y los que figuran como «N/A».
- Verificar que el **total de embargos y retenciones sea igual** en la relación y en la liquidación.
- Revisar los netos: **los menores a un SMMLV son por juzgados y deben recibir el 50 %.**
- Con la prenómina lista, comparar el valor de embargos y retenciones contra la liquidación; **revisar los netos por cambios de retención en la fuente**; comparar netos y terceros en una copia del archivo, y revisar los terceros.

# Histórico de control de embargos (SRC-004)

Libro de seguimiento del equipo de Nómina (AS-IS). Se leyó por estructura; **las hojas principales traen datos de colaboradores y no se copian**. Etiqueta: `OBSERVADO`.

## Hojas

| Hoja | Filas | Qué es |
|---|---|---|
| Embargos | ≈ 2.000 | Registro histórico de todas las medidas recibidas, una fila por oficio. Es el registro maestro |
| Levantamientos | ≈ 1.090 | Levantamientos recibidos: ciudad, estado del empleado, cargo, entidad, radicado, observaciones, fecha de recepción, quién registró |
| En cola | ≈ 310 | Medidas que esperan porque hay otra vigente; con empresa (NIT), estado, entidad, datos de la deuda y límite |
| Insolvencia | ≈ 13 | Procesos de insolvencia: fecha de aplicación, entidad, texto del oficio, fecha de recepción, registrado por |
| Hojas de apoyo | pocas | Plantillas de reporte mensual por estado (septiembre, y ocultas de agosto a diciembre), un listado auxiliar de ≈ 1.650 filas y una hoja de condiciones de descuento vacía |

## Columnas de la hoja maestra (≈ 28)

Orden, año, mes, empresa a la cual se encuentra, estado del empleado, cédula, nombre, entidad o juzgado, límite de la medida, tipo de descuento, tipo, texto del oficio, datos de la deuda (pagaré, obligación o radicado), observación, pagaré diligenciado, datos para consignación, a quién informar, fecha de recepción, notificación al colaborador, observaciones, **registrado** (quién lo ingresó), fecha de liquidación, y el bloque «otros embargos»: entidad, tipo, límite, descuentos a la fecha, saldo a la fecha y otros embargos o retenciones.

## Valores de catálogo observados

- **Empresa/base:** FCV, HIC, zona franca, FMA, FCV-Avidanti y combinaciones; escritas de varias formas (p. ej. «FCV», «fcv», «FCV ZONA FRANCA»). No hay catálogo.
- **Estado del empleado:** activo, activo en cola, activo con modificación de límite, activo con modificación de cuenta, liquidado, inactivo, «vuelve a llegar» (activo o inactivo), ninguna base y «no está en ninguna base de datos».
- **Estado de la medida (hoja En cola):** en cola, OK, activo, levantamiento, liquidado.
- **Tipo de descuento:** embargo judicial, retención salarial, libranza con cuota fija, quinta.
- **Tipo:** quinta, 50 %, cuota fija con el valor escrito en el texto, embargo y retención de la quinta.
- **Fecha de liquidación:** a veces una fecha, a veces texto libre («liquidación de contrato 16/julio», «liquidado por la base de datos de…»).
- **Datos de otros embargos:** texto libre con varios montos en la misma celda (p. ej. «límite A + límite B»).

## Observaciones de calidad (relevantes para el diseño)

- No hay identificador único de medida; se identifica por cédula + entidad + datos de la deuda, escritos a mano.
- Los meses vienen con errores de escritura y las fechas en formatos distintos, incluso con años mal digitados.
- Se registra **quién** ingresó cada oficio, con el nombre de pila de la persona: el nuevo sistema necesita auditoría de usuario.
- Los datos de contacto de la entidad («informar a») viven en texto libre en el histórico.
- Las hojas ocultas son copias mensuales previas del mismo formato (reportes), no lógica.

# Formatos de relación y notificación (SRC-017)

Documento de procedimiento sin datos personales. Dos hojas, cada una con actividad, descripción, medio, acciones, aspectos a tener en cuenta y responsable (siempre «Auxiliar de nómina 1»).

**Relación de embargo (6 actividades):** recepción por correo y en físico con verificación legible y de los pagos en los pagarés; registro en el Excel de control; búsqueda en todas las bases por identificación o apellidos sin revelar datos de otros empleados; escaneo a la carpeta «soportes año» (subcarpeta de embargos o levantamientos); **registro en SAHI antes de pasar a nómina**; notificación al personal activo por correo institucional.

**Notificación de embargo (8 pasos):** recepción solo de activos; preparar correo con el documento adjunto legible; enviar al correo institucional (la notificación es formal y **no condiciona el embargo**); imprimirla; adjuntarla al expediente físico; entregar los expedientes a las analistas; registrar en SAHI (Procesos, Administración, Novedades generales); verificar identidad por número de identificación, atento a **homónimos**.

Coincide con los pasos 1 a 4 del flujograma AS-IS (`business/embargos.md`) y con RULE-EMB de las fases 1 y 2; la novedad es la **verificación de homónimos** y que el responsable de todo el tramo inicial es un solo rol.

## Pendientes de este archivo

## Lista de chequeo independiente (SRC-018)

El archivo «Datos» es la misma lista de chequeo (7 pasos de revisión de la relación y 22 de liquidación) que la hoja «Datos curiosos» de la prenómina; sin datos personales. Detalles que aporta frente a esa copia:

- El paso 4 de la revisión pide buscar los oficios en físico en **todas las bases de datos «ADP»**.
- El paso 17 de la liquidación es **«subir los embargos y retenciones»**, después de verificar que los totales coinciden: es la carga de los valores al sistema.
- El paso 15 marca con «ojo» los tipos de embargo que quedan en N/A en la liquidación.

## Pendientes de este archivo

Leer las transcripciones. Preguntas nuevas: ver `product/embargos.md`.
