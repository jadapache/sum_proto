---
type: roadmap
updated_at: 2026-12-18
generated_by: manual-consolidation
template_version: 1
module: embargos
---

# Embargos y Retenciones — Roadmap

> Candidatos `RM-EMB-###` derivados de las tres fases del levantamiento (`product/embargos.md`). Los `WI-###` se numeran en secuencia global del repositorio. Las preguntas abiertas están en `business/embargos-preguntas.md` (local) y en `product/embargos.md`.

## Now

| ID | Iniciativa | Capacidades | WI | Estado |
|---|---|---|---|---|
| RM-EMB-001 | Andamiaje y registro de medidas (fase 1) | CAP-EMB-01, 02, 03, 06 (parcial), 08 | WI-049 | DONE |
| RM-EMB-002 | Novedades sobre la medida: levantamiento, suspensión, insolvencia y modificación; bitácora y campos críticos no editables | CAP-EMB-06, 09 | WI-051 | DONE |
| RM-EMB-003 | Notificación al colaborador y revisión de calidad previa a liquidar | CAP-EMB-04, 05 | WI-052 | DONE |
| RM-EMB-007 | Carga inicial de medidas vigentes desde el histórico (libro Excel del histórico, validado) | — | WI-053 | DONE |
| RM-EMB-005 | Prenómina y bandeja consolidada de revisión: aprobación antes del cierre e informe de inactividades (Q-EMB-095 sigue abierta; se mantiene que el saldo baja solo al cerrar) | CAP-EMB-15, 16 | WI-054 | DONE |
| RM-EMB-006 | Archivo plano del Banco Agrario (primer corte): estructura de 200 caracteres, semáforo de errores que bloquea y datos del banco por medida; el radicado sale de 23 dígitos (Q-EMB-097 sigue abierta) | CAP-EMB-07 (parcial), 17, 18 | WI-055 | DONE |
| RM-EMB-006b | Reportes a entidades: relación de retenciones por tercero con envío, comprobantes de pago al expediente y oficios de respuesta de medidas no aplicadas con visto bueno de Jurídico | CAP-EMB-19, 20, 22, 23 | WI-056 | DONE |
| RM-EMB-004 | Motor de liquidación (primer corte): cuota por fórmula, SMMLV por año, topes, prelación, saldos y cierre del periodo | CAP-EMB-10 a 14 (parcial) | WI-050 | DONE |
| RM-EMB-004b | Motor de liquidación (resto): tope sobre base embargable, prestaciones y liquidación de contrato, recálculo por retención y cascada de voluntarios (capa de dominio) | CAP-EMB-10 a 14 | WI-057 | DONE |
| RM-EMB-003b | Ajustes del flujo: registro por auxiliar con PDF, revisión y aprobación por profesional de nómina, roles demo por módulo, novedades con soporte y filtros | CAP-EMB-04, 05, 06 | WI-058 | DONE |

## Next

| ID | Iniciativa | Capacidades | Depende de | Bloquea |
|---|---|---|---|---|
| RM-EMB-004c | Conexión con nómina y pantallas de prestaciones, liquidación de contrato y cascada de voluntarios | CAP-EMB-10 a 14 | RM-EMB-004b | — |
| RM-EMB-006c | Reactivación de descuentos pausados tras el cierre (depende de la cascada de descuentos voluntarios) | CAP-EMB-21 | RM-EMB-004b | Q-EMB-034, 038, 039 |

## Riesgos y decisiones abiertas
- La convivencia de medidas (Q-EMB-034) condiciona el motor de liquidación; sin esa respuesta se mantiene «toda concurrencia espera en cola».
- Q-EMB-071 decidida por el líder: las medidas sin tope se registran sin límite.
