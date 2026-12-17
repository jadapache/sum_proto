---
type: tech
module: embargos
project_state: legacy
updated_at: 2026-12-17
consolidated_from:
  - SRC-016 (instructivo de liquidación de embargos, 12 hojas)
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

## Pendientes de este archivo

Cruzar con la macro del Banco Agrario (SRC-006) y con la prenómina (SRC-005); leer el histórico de control (SRC-004) y los formatos de relación y notificación (SRC-017). Preguntas nuevas: ver `product/embargos.md`.
