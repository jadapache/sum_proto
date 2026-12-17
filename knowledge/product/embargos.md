---
type: product
module: embargos
project_state: legacy
updated_at: 2026-12-17
consolidated_from:
  - SRC-001 (mejora M27, fase 1: recepción y notificación al colaborador)
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Product — Embargos y Retenciones Salariales

> **Estado:** primer pase, solo la **fase 1** (SRC-001). Pendiente sumar fase 2 (SRC-002), fase 3 (SRC-003), instructivo, Excel y transcripciones. Todo lo de abajo es **TO-BE solicitado** por el funcional por escrito: etiqueta `DOCUMENTADO`, no `CONFIRMADO`, porque la aprobación del documento sigue sin verificarse (Q-EMB-001). Lo que dice cómo se hace hoy está en `business/embargos.md`.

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

## Open questions

Las preguntas están numeradas en `business/embargos.md` (Q-EMB-###). Nuevas de esta fase:

- [open] **Q-EMB-007** — ¿Cuál es el catálogo oficial de estados y sus transiciones permitidas? El documento mezcla estados y subestados.
- [open] **Q-EMB-008** — «Reactivación de medida suspendida» aparece como tipo de novedad pero no tiene efecto descrito. ¿Qué estado deja y quién la autoriza?
- [open] **Q-EMB-009** — «Tipo de novedad» del formulario de alta solo lista «Nuevo». ¿Hay otros tipos de alta (p. ej. reenvío)?
- [open] **Q-EMB-010** — ¿De dónde sale la «fecha límite de corte de prenómina» que se pone en el correo al colaborador? ¿Es un parámetro del calendario de nómina?
- [open] **Q-EMB-011** — El texto cita el plazo de 3 días del Art. 593 CGP para consignar. ¿El sistema debe alertar su vencimiento? No se pide explícitamente.
- [open] **Q-EMB-012** — La plantilla del correo al colaborador y el cuerpo de las cartas de respuesta (retirado, fallecido, documentación incompleta): ¿hay textos oficiales?
- [open] **Q-EMB-013** — Los ejemplos de oficios del documento están sin completar (marcadores `XXXX`). ¿Se pueden aportar para validar los campos?
- [open] **Q-EMB-014** — ¿El orden por prelación se aplica entre medidas de empresas distintas del grupo, o solo dentro de la empresa pagadora?
