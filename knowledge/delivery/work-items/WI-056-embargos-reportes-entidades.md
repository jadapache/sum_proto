---
type: feat
id: WI-056
title: 'Embargos: reportes a entidades, comprobantes de pago y oficios de respuesta'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-006b
domains:
  - emb
code:
  - src/modules/emb/domain/reporte-entidades.ts
  - src/modules/emb/data-access/reportes.service.ts
  - src/modules/emb/feature/reportes/reportes.component.ts
dependencies:
  - WI-055
summary: >-
  Pantalla de reportes a entidades: relación de retenciones por tercero con su envío, comprobantes de pago al expediente
  de cada medida y oficios de respuesta de las medidas no aplicadas con visto bueno de Jurídico Laboral
created_at: 2026-12-19T00:00:00.000Z
source: user
source_title: Avanzar lo que se pueda de los cortes pendientes
---

# Embargos: reportes a entidades

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Nueva pantalla «Reportes a entidades»** en el menú de Embargos y Retenciones. Todo se habilita al **cerrar la liquidación** del periodo; mientras esté abierta, avisa.
- **Retenciones por entidad** (CAP-EMB-19, RULE-EMB-046): las retenciones descontadas se agrupan por tercero (cooperativas, fondos, ICETEX) con la relación de colaboradores: cédula, nombre, pagaré o crédito, cuota y saldo pendiente, y el total a consignar. «Enviar relación» (CAP-EMB-20) deja constancia con el correo de la entidad y anota el envío en el expediente de cada medida; se envía una sola vez por periodo.
- **Comprobantes de pago** (CAP-EMB-23): se adjunta el número de transferencia o de título judicial al expediente de la medida, por entidad (retenciones, aplica a todas las medidas de la relación) o por medida (depósitos judiciales y alimentos, los del archivo del banco). Queda en la bitácora.
- **Medidas no aplicadas** (CAP-EMB-22, RULE-EMB-053): las vigentes que no se descontaron, con el motivo exacto y el oficio de respuesta pre-diligenciado (entidad, colaborador, radicado o pagaré, periodo y motivo). El oficio exige el **visto bueno de Jurídico Laboral** antes de enviarse. «Sin revisión» no aparece: es un control interno, no una respuesta a la entidad.
- Constancias de envío, comprobantes, vistos buenos y oficios se guardan en `localStorage` (`emb.reportes.v1`) y se borran con «Restablecer datos de demo». El maestro de terceros trae ahora el correo de la entidad.

## Decisiones y supuestos
- **Envío simulado:** el prototipo deja la constancia y la anotación en el expediente; no manda correos reales. La integración con Tesorería o el envío en lote por contingencia queda para cuando se defina el canal.
- **Visto bueno por un solo usuario demo:** el control de qué perfil de Jurídico Laboral lo da queda por definir.
- **Un comprobante por entidad y periodo:** cubre todas las medidas de la relación; si un tercero recibe varios pagos en el mes, hay que separarlos (depende de Q-EMB-093).
- **No se aplican correcciones al cálculo:** este corte no recalcula nada; solo informa lo que cerró la liquidación.

## Fuera de este corte
- Reactivación de descuentos pausados tras el cierre (CAP-EMB-21): depende de la cascada de descuentos voluntarios (RM-EMB-004b); queda como RM-EMB-006c.
- Informes en Excel y PDF de la relación, y el comprobante como archivo adjunto.
- Reportes mensuales por estado del empleado (Q-EMB-060 abierta).

## Verificación
- Pruebas: dominio de reportes (4), servicio (6) y pantalla (4).
- Pendiente: recorrido manual (cerrar liquidación, enviar relación, adjuntar comprobante, dar visto bueno y enviar un oficio).
