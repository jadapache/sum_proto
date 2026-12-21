---
type: business
module: embargos
project_state: legacy
updated_at: 2026-12-16
consolidated_from:
  - SRC-015 (documento complementario de levantamiento funcional y técnico)
  - SRC-019 (flujograma AS-IS)
  - SRC-023 y SRC-024 (normograma y textos oficiales: ver business/embargos-normativa.md)
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Business — Embargos y Retenciones Salariales

> **Estado del conocimiento:** primer pase sobre SRC-015 y SRC-019. Pendiente consolidar los tres documentos de mejora (SRC-001..003), los Excel y las transcripciones. Etiqueta de evidencia de todo lo de este archivo: `DOCUMENTADO` (lo dice el funcional por escrito); ninguna aprobación está verificada (Q-EMB-001). Se usan roles, no nombres de personas. Fuentes en `knowledge/sources/embargos/source-inventory.md`.

## Critical business purpose

Gestionar de extremo a extremo los **embargos judiciales**, las **retenciones salariales** (cooperativas, fondos, ICETEX), y sus modificaciones, levantamientos, suspensiones e insolvencias, y aplicarlos en nómina ordinaria, vacaciones, prestaciones sociales (prima y cesantías) y liquidación definitiva de contrato. Debe cumplir el marco legal laboral y procesal colombiano (Arts. 154–156 CST, Art. 593 CGP, Ley 1527 de 2012) y proteger los mínimos inembargables del colaborador. `DOCUMENTADO` (SRC-015 §1.5).

## Users and operational dependency

| Área | Participación |
|---|---|
| Nómina | Recibe, registra, liquida y aplica las medidas (auxiliar junior de liquidación, profesionales junior, jefe corporativo de nómina) |
| Jurídico Laboral | Valida prelaciones complejas e insolvencias; responde a juzgados y entidades |
| Contabilidad | Crea y valida terceros: NIT de cooperativas/entidades y cuenta judicial del juzgado |
| Tesorería | Ejecuta el pago con el archivo plano y las novedades |

Sedes: Fundación Cardiovascular de Colombia (FCV) y Hospital Internacional de Colombia (HIC) (SRC-015). Los documentos de mejora indican «HIC-ICV» (ver Q-EMB-003). Líder funcional: un profesional junior de nómina; gerente de proyecto: jefe corporativo de proyectos de software.

## Proceso actual (AS-IS)

Volumen: ~25 solicitudes al mes y ~106 medidas activas liquidadas por mes (Q-EMB-002). Cuatro fases (SRC-015 §2.2, SRC-019):

| Fase | Qué ocurre | Actividades del flujograma (SRC-019) |
|---|---|---|
| I. Recepción y notificación | Las órdenes llegan por correo (Zimbra) o en físico. Se valida la vinculación del colaborador en las bases de cada empresa, se registra en el Excel histórico, se pide crear el tercero a Contabilidad si no existe y se notifica al colaborador por correo | ACT-01..07 |
| II. Montaje mensual y cálculo en Excel | Se cruza el histórico con novedades, se baja la sábana de prenómina y vacaciones, se calcula la base embargable y el valor según la modalidad (quinta parte, porcentaje o cuota fija) con los topes legales (50 % del ingreso o 1 SMMLV, según la naturaleza); se identifican ~20 descuentos al mes que hay que pausar | ACT-08..11 |
| III. Digitación y reversión en SAHI/ADP | Con la nómina en prenómina, se devuelve a cada empleado a su estado inicial, se digitan valores y se inactivan descuentos voluntarios; luego se cruzan netos y terceros SAHI vs. Excel (si no cuadra, se repite) | ACT-12..13 |
| IV. Pago y notificación jurídica | Archivo plano del Banco Agrario con macro de Excel; descarga de novedades por entidad para Tesorería; correo a Jurídico Laboral con medidas no aplicadas; reactivación manual de descuentos pausados | ACT-14..17 |

Carriles del flujograma: auxiliar junior de liquidación de nómina (ACT-01..07, 11), profesional junior de nómina (ACT-08..13, 17), Contabilidad y Tesorería (ACT-05, 14, 15) y Jurídico Laboral / entidades (ACT-03, 16). Decisiones del flujo: ¿colaborador activo? (si no, reporte de no vinculado a Jurídico/entidad), ¿supera el tope legal? (si sí, se pausan descuentos) y ¿cuadra SAHI vs. Excel?

### Entradas y salidas

- **Entradas:** oficios de embargo; solicitudes de retención de cooperativas e ICETEX; solicitudes de levantamiento, suspensión, modificación, autos de insolvencia y paz y salvos; novedades de ausentismo y vacaciones (portal MiFCV / SAHI / ADP).
- **Salidas:** descuentos aplicados en nómina, vacaciones, prestaciones y liquidación de contrato; reporte de inactivación y reactivación de descuentos voluntarios; archivo plano `.TXT` para depósitos judiciales del Banco Agrario; relación de pagos y soportes para cooperativas e ICETEX; notificaciones al colaborador; reportes a Jurídico Laboral por prelación (en cola), retiro, inexistencia o insolvencia.

### Dependencias

Nómina, vacaciones y prestaciones (SAHI / ADP) como fuente de la base embargable; Novedades (SAHI / ADP) para registrar, inactivar y reactivar descuentos; Contabilidad (terceros); Tesorería (pago); Jurídico Laboral (prelaciones e insolvencias).

## Known pain points

**Procesos manuales y reprocesos** (SRC-015 §2.5, §3.4): impresión, sello físico y re-escaneo de cada oficio; notificación por correo uno a uno; el mismo colaborador digitado en el Excel histórico (consolidado y en cola), en la plantilla mensual y en la macro del Banco Agrario; cálculo manual de días de vacaciones que cruzan de periodo; selección manual de descuentos a pausar y reactivación uno a uno; descarga de novedades entidad por entidad (un NIT a la vez); informes a Jurídico redactados a mano.

**Limitaciones de SAHI/ADP** (SRC-015 §3.2): no jerarquiza por naturaleza legal ni orden cronológico; el control de saldos difiere de lo realmente descontado; no calcula el descuento según el tipo; los estados Activo/Inactivo no cubren los del proceso (nuevo, modificación, en cola, insolvencia, suspensión o levantamiento, terminado); las novedades de embargos judiciales no son compatibles con lo que pide el Banco Agrario; no integra nómina, vacaciones, liquidación de contrato, prima y cesantías para el descuento automático ni el control de saldos cuando el descuento ocurre fuera de la nómina.

**Cuellos de botella** (SRC-015 §3.3): más de 1 hora para descargar la sábana de prenómina y vacaciones; montaje y liquidación en Excel; revisión caso por caso de descuentos activos para proteger topes; reversión uno a uno de prenómina a inicial y viceversa.

**Riesgos operativos** (SRC-015 §3.6): no registrar un embargo nuevo en Novedades; fallas de activación por prelación u orden cronológico; descuento errado por cálculo manual; superar el límite ordenado o inactivar el cobro antes de tiempo por desajuste de saldos; no reactivar descuentos tras el cierre (incluidos los suspendidos por incapacidad o licencia de maternidad de 30 días); consignar depósitos a juzgados o expedientes equivocados por digitación manual fila por fila.

## Business continuity constraints

- El cálculo y el descuento no pueden superar el tope legal ni el valor ordenado por la entidad; el orden depende de la naturaleza legal y de la fecha. `DOCUMENTADO`.
- El cierre de nómina no debe ejecutarse con saldos de embargos sin conciliar (SAHI vs. Excel).
- Las reglas de cálculo detalladas están en los documentos de mejora y en el instructivo (SRC-002, SRC-016): por consolidar en `product/`.

## Out of scope

No se asume nada del TO-BE en este archivo; el alcance y la especificación de la solución se consolidan en `product/` a partir de SRC-001..003.

## Open questions

- [open] **Q-EMB-001** — La columna «Aprobación» de la tabla de firmas no se ve en el texto extraído de SRC-015 ni de SRC-001..003. ¿Están aprobados? Hasta saberlo nada es `CONFIRMADO`. *Responde:* funcional de nómina / gerente de proyecto. *Bloquea:* no.
- [open] **Q-EMB-002** — ¿Las cifras «25 solicitudes al mes» y «~106 medidas activas» son vigentes? ¿De qué periodo y de qué fuente salen?
- [open] **Q-EMB-003** — SRC-015 lista las sedes FCV y HIC; SRC-001..003 dicen «HIC-ICV». ¿Cuál es el alcance real de sedes y empresas? El flujograma busca al colaborador en bases de FCV, HIC, ZF, etc.
- [open] **Q-EMB-004** — El flujograma extrae datos de «el Cubo» (ACT-10, ACT-14). ¿Qué es, de dónde se alimenta y quién lo mantiene?
- [open] **Q-EMB-005** — Los topes (50 % del ingreso o 1 SMMLV) varían según la naturaleza del descuento. ¿Cuál se aplica a cada tipo? (revisar SRC-002 y SRC-016).
- [open] **Q-EMB-006** — Numeración de preguntas: se propone `Q-EMB-###` para no chocar con las `Q-###` de Suministros. ¿Se aprueba?

## Diagrams

```mermaid
flowchart LR
  A[Oficio por correo o físico] --> B{Colaborador activo?}
  B -- No --> J[Reporte a Jurídico / entidad]
  B -- Sí --> C[Excel histórico y notificación]
  C --> D[Cálculo en Excel: base, modalidad y topes]
  D --> E{Supera el tope?}
  E -- Sí --> F[Pausar descuentos voluntarios]
  E -- No --> G[Digitar en SAHI/ADP Novedades]
  F --> G
  G --> H{Cuadra SAHI vs Excel?}
  H -- No --> G
  H -- Sí --> I[Pago: Banco Agrario, cooperativas, ICETEX]
  I --> K[Reactivar descuentos y notificar a Jurídico]
```
