---
type: feat
id: WI-052
title: 'Embargos: notificación al colaborador y revisión de calidad previa a liquidar'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-003
domains:
  - emb
code:
  - src/modules/emb/domain/notificacion.ts
  - src/modules/emb/data-access/medida.service.ts
  - src/modules/emb/domain/liquidacion.ts
  - src/modules/emb/feature/medidas/medidas.component.ts
dependencies:
  - WI-051
summary: >-
  Correo de notificación al colaborador con vista previa y soporte, y revisión de calidad aprobada por la profesional de
  nómina como condición para que la medida entre a la liquidación
created_at: 2026-12-18T00:00:00.000Z
source: user
source_title: Seguir con los cortes sin preguntas abiertas
---

# Embargos: notificación y revisión de calidad

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Notificación** (CAP-EMB-04, RULE-EMB-016 y 110): desde «Gestionar», «Previsualizar y notificar» muestra el correo y «Enviar notificación» lo guarda con fecha, hora, usuario y el texto como soporte. Una vez por medida. El envío es simulado: el prototipo no manda correos.
  - **Formato del correo:** el mismo que hoy envía la profesional de nómina (a partir de dos correos de ejemplo): asunto fijo «NOTIFICACIÓN DE EMBARGO Y/O RETENCIÓN SALARIAL NOMINA»; para el colaborador y con copia al equipo de nómina; saludo y párrafo de aviso; tabla de una fila con año, mes, empresa, estado del empleado (con «-EN COLA» si aplica), cédula, nombre, entidad o juzgado, límite, tipo de descuento, detalle del cálculo y fecha de recepción; párrafo con el plazo para allegar la orden de levantamiento; «Quedo atenta.», cita de uso exclusivo de la información, «Cordialmente,» y aviso legal; y el oficio adjunto con el nombre «TIPO-NOMBRE-ENTIDAD.pdf».
  - **Supuestos del formato:** el plazo del levantamiento es de 3 días desde el envío (`DIAS_PLAZO_LEVANTAMIENTO`; en los ejemplos se enviaron un martes y vencía el viernes); la copia va a una dirección ficticia de demo (`COPIA_NOTIFICACION`); el mes y el año son los del envío; los valores en pesos van como en el correo actual ($8,000,000). El texto literal del oficio que hoy aparece junto al porcentaje no se captura todavía; se muestra el cálculo de la medida.
- **Revisión de calidad** (CAP-EMB-05): la profesional de nómina confirma los puntos verificados contra el oficio (colaborador y contrato, entidad y pagaré, cálculo, valor y límite, prelación y estado, y la cuenta si es alimentos) y aprueba. Exige haber notificado antes.
- **Condición para liquidar:** la liquidación solo incluye medidas con la revisión aprobada. Las demás aparecen con el motivo «Pendiente de la revisión de calidad» y no consumen el tope de las otras.
- **Trámite en la bandeja:** nueva columna «Trámite» (Sin notificar, Notificada · en revisión, Revisada). Notificación y revisión quedan en la bitácora.
- **Datos demo:** correo institucional ficticio de los colaboradores (`@ejemplo.test`); las medidas demo EMB-0001 y EMB-0003 vienen revisadas y la EMB-0002 solo notificada.
- Las novedades posteriores **no** notifican al colaborador (RULE-EMB-022).

## Decisiones y supuestos
- **Sin estados nuevos:** el documento nombra «Notificado Pendiente Aprobación Profesional» (RULE-EMB-016), pero la lista oficial de estados sigue abierta (Q-EMB-007). Se modela como trámite aparte del estado de la medida.
- **Medidas en cola:** también se notifican y revisan; el motor solo liquida las que están en «Nuevo» y revisadas.
- **Los campos críticos** ya no se editan en ningún momento (RULE-EMB-024 los bloquea desde la notificación; aquí se bloquean desde la radicación, WI-051).
- **Segunda verificación formal:** hoy la profesional compara lo impreso con el buzón; aquí se vuelve una confirmación por puntos. Si debe ser un flujo de aprobación con otro perfil, está abierto con el funcional.
- **Practicantes y aprendices:** se notifican igual; no se les descuenta (RULE-EMB-099).

## Fuera de este corte
- Envío real de correo y plantilla configurable por el área.
- Adjuntar el archivo del oficio y el soporte del correo recibido.
- Reglas de homónimos y validación de nombres con la entidad (RULE-EMB-119).

## Verificación
- Pruebas: dominio de notificación y revisión (7), motor con revisión exigida (1), servicio (3) y pantalla (2).
- Pendiente: recorrido manual (Medidas > Gestionar > Notificación y revisión; Liquidación con una medida sin revisar).
