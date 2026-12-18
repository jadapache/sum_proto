# ENT-05 — Montaje del archivo plano del Banco Agrario (parte 1: datos de origen)

- **Sesión:** ENT-05
- **Transcripción de origen:** `Transcripcion_2026_10_28_10_52_01.txt`
- **Fecha (nombre del archivo):** 2026-10-28
- **Duración:** 483 s (8 min 03 s). Se interrumpe por un simulacro de evacuación y se retoma en ENT-06.
- **Tema principal:** cómo se arma y se actualiza cada mes la macro de Excel del pago de depósitos judiciales y de dónde sale cada dato.
- **Participantes:**
  - Participante 1: analista de nómina que conduce y presenta el proceso (comparte pantalla).
  - Participante 2: analista/auxiliar de nómina que ejecuta el montaje mes a mes y explica de dónde sale cada campo. Los dos turnos se confunden por momentos en la transcripción (INFERIDO).

## Resumen

La sesión inicia el recorrido del montaje del archivo plano para pagar por línea los embargos judiciales en el Banco Agrario. El archivo se construye siempre a partir de la macro del mes anterior; la macro no la entregó el banco, la construyó la propia área. Cada mes se actualiza la fecha de pago, se agregan los casos nuevos y se retiran los levantados, liquidados o sin pago en el mes. Se explica de dónde sale cada columna: oficina de origen fija, oficina de destino buscada en el listado mensual de cuentas judiciales activas, expediente de tres dígitos tomado del oficio, cuenta de ahorros siempre en cero, valor del depósito tomado de la liquidación (nómina, vacaciones y liquidación) y datos del demandante tomados del oficio. La sesión termina antes de cubrir los datos del demandado.

## Hallazgos

1. [00:15] ENTREVISTA. El archivo para el pago en línea se crea solo después de liquidado y descontado el embargo en nómina.
2. [00:30] ENTREVISTA. El archivo se construye siempre tomando la macro del mes anterior como base.
3. [00:46] ENTREVISTA. La macro no fue enviada por el Banco Agrario; es una herramienta propia que se mantiene mes a mes. Lo que el banco entregó fue el formato de archivo plano (OBSERVADO en [01:11], al mostrarlo en pantalla).
4. [01:01] ENTREVISTA. Cada mes se eliminan de la macro los casos con levantamiento, los liquidados y los que ese mes no se pagan (estos últimos deben quedar con una novedad que lo justifique).
5. [01:20] ENTREVISTA. El único dato que se actualiza «de entrada» es la fecha: el día en que se monta el archivo es el día en que se paga (en línea). El día de la sesión se puso la fecha del mismo día.
6. [01:55] ENTREVISTA. Todos los datos de la macro se identifican a partir del oficio que solicita el embargo; la primera vez se llenó fila por fila con los documentos físicos y cada caso nuevo repite ese proceso.
7. [02:08] ENTREVISTA. La oficina de origen la definió el banco y es siempre 30.
8. [02:15] ENTREVISTA. La oficina de destino se confirma con el número de la cuenta judicial indicada en el oficio, buscándola en el PDF «listado de cuentas judiciales especiales activas» que el banco publica y se descarga cada mes (el de la sesión estaba fechado a fin de septiembre). OBSERVADO en [04:56]–[05:12]: se toma de ese listado el código de oficina asociado a la cuenta.
9. [03:56] OBSERVADO. El número de cuenta judicial está escrito en el texto del oficio («en consecuencia sírvase efectuar depósitos judiciales… a la cuenta número…»).
10. [05:25] ENTREVISTA. El concepto del depósito es una lista desplegable (p. ej. depósitos judiciales, cuotas alimentarias) y se escoge según lo que diga el oficio.
11. [05:54] ENTREVISTA. El «número de expediente» son tres dígitos tomados del número de proceso del oficio, sin contar el último dígito (según la instrucción que recibió la analista al aprender el proceso). La transcripción es confusa sobre qué posiciones son exactamente; se deja como INFERIDO que corresponde a las posiciones ya documentadas en RULE-EMB-011.
12. [06:25] ENTREVISTA. La cuenta de ahorros del plano «nunca se pide» y siempre va en cero (incluso para el pago de embargos por alimentos, según lo dicho aquí; ver contradicción abajo).
13. [06:35] ENTREVISTA. El valor del depósito es lo liquidado en el mes y ya registrado en ADP; se digita a mano y debe coincidir con la «relación de pago de embargos» del mes (el cubo). Es la suma de lo descontado en nómina, en vacaciones y en liquidación de contrato [07:05].
14. [07:17] ENTREVISTA. El tipo y número de identificación del demandante también salen del oficio; el tipo es lista desplegable.
15. [07:52] OBSERVADO. La sesión se interrumpe por un simulacro; no se alcanzó a ver demandado, nombres ni número de proceso.

## Reglas de negocio candidatas

- Antes de montar el archivo, la macro del mes anterior se depura: se retiran levantados, liquidados y sin pago del mes, dejando constancia (novedad) de por qué no se paga [01:01].
- La fecha del archivo es la del día de pago en línea; debe actualizarse en cada montaje [01:20].
- Oficina de origen fija en 30 [02:11] (coincide con RULE-EMB-072).
- La oficina de destino se determina buscando la cuenta judicial en el listado mensual de cuentas activas del banco [02:15] (coincide con RULE-EMB-075 y RULE-EMB-011).
- Cuenta de ahorros del demandante en cero para el flujo de la sesión [06:28] (ver contradicción).
- El valor del depósito por medida = suma de nómina + vacaciones + liquidación del mes (y prima/cesantías en junio y diciembre, ampliado en ENT-06) [07:05] (coincide con RULE-EMB-055/076).

**Contradicciones y matices**
- RULE-EMB-071 / Q-EMB-044: el banco define la cuenta de ahorros como la del beneficiario solo para cuotas alimentarias; aquí la analista dice que «siempre va en cero» y que no se la piden nunca. Indica que, en la práctica actual, no se usa orden de pago permanente (INFERIDO).
- RULE-EMB-011 (expediente = posiciones 19 a 21 del radicado): la analista dice «tres dígitos sin contar el último», lo que no es una descripción posicional precisa; requiere confirmar con un ejemplo (ver pregunta nueva).
- RULE-EMB-041: el sistema nuevo debe excluir filas en blanco; la macro actual las deja (se amplía en ENT-06).

## Preguntas existentes que cierra o matiza

- **Q-EMB-043** (número del expediente): matiza. Hoy se envían 3 dígitos tomados del proceso, sin el último dígito [05:54]–[06:24]; el banco lo ha aceptado en la práctica. Falta la posición exacta y si el banco acepta más de 3.
- **Q-EMB-044** (cuenta de ahorros): matiza. En la práctica se envía 0 [06:28]; no queda claro cómo se trata la cuota alimentaria con orden permanente.
- **Q-EMB-024** (formato aceptado): matiza a favor. La macro del mes anterior se sigue usando y se sube al banco sin objeción conocida (se confirma en ENT-06).
- **Q-EMB-025** (oficina de origen): matiza. Hoy es 30 para el pago en línea, sin variación mencionada [02:11]; no se mencionó el caso de otras empresas del grupo.
- **Q-EMB-045** (valor del depósito entero): sin evidencia nueva.
- **Q-EMB-004** (el Cubo): la sesión alude a «la relación de pago de embargos» como el cubo de donde sale el valor (ver ENT-06 para la definición completa).

## Preguntas nuevas

- La macro nunca la envió el banco y se hereda de un mes al otro: ¿quién custodia la versión vigente y qué pasa si el archivo se daña o se pierde?
- El expediente se toma como «tres dígitos sin contar el último»: ¿de qué posiciones exactas del número de proceso salen? ¿Es siempre así o depende del tipo de despacho?
- Si el banco publica mes a mes el listado de cuentas judiciales activas, ¿existe un código o formato estable para importarlo en el sistema nuevo, o se seguirá consultando el PDF a mano?
- ¿Qué se hace cuando la cuenta judicial del oficio no aparece en el listado de cuentas activas del mes?
- ¿Se pagan por este archivo las cuotas alimentarias con cuenta de ahorros del beneficiario? Hoy se dice que siempre va en cero.

## Datos de sistema mencionados

- Macro de Excel del Banco Agrario (archivo plano de depósitos judiciales), reutilizada de un mes al siguiente.
- PDF mensual «listado de cuentas judiciales especiales activas» del Banco Agrario.
- ADP (valor liquidado por colaborador); «relación de pago de embargos» / cubo del mes.
- Carpeta de soportes de pago de embargos (ver ENT-06).
- Parámetros fijos: oficina de origen 30; cuenta de ahorros en 0; concepto por lista desplegable; pago el mismo día del montaje.
- Procesos que suman al valor: nómina, vacaciones y liquidación de contrato.
- Duración de la sesión: 8 min 03 s; interrumpida por simulacro.
