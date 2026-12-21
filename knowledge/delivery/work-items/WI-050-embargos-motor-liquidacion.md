---
type: feat
id: WI-050
title: 'Embargos: motor de liquidación y cierre del periodo (fase 2)'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-004
domains:
  - emb
code:
  - src/modules/emb/domain/parametros.ts
  - src/modules/emb/domain/liquidacion.ts
  - src/modules/emb/data-access/liquidacion.service.ts
  - src/modules/emb/data-access/data/nomina.seed.ts
  - src/modules/emb/feature/liquidacion/liquidacion.component.ts
dependencies:
  - WI-049
summary: >-
  Motor puro de liquidación (cuota por fórmula, tope de protección, saldo y prelación), SMMLV como constante por año
  y pantalla para simular y aprobar y cerrar el periodo, con datos de nómina demo
created_at: 2026-12-18T00:00:00.000Z
source: user
source_title: Seguir con el motor de liquidación
---

# Embargos: motor de liquidación y cierre del periodo

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **SMMLV como constante parametrizada por año** (`parametros.ts`, RULE-EMB-088): si el año no está parametrizado, el motor no liquida y la pantalla lo avisa.
- **Cuota por fórmula** (RULE-EMB-123 y 122): cuota fija; porcentaje sobre la base embargable; quinta parte = (base − SMMLV/30 × días laborados) / 5, nunca negativa. Valores enteros (RULE-EMB-133).
- **Tope de protección** (RULE-EMB-030 y 031): embargo judicial y alimentos dejan al trabajador el 50 % del devengado; retención deja 1 SMMLV o el 50 % si es mayor.
- **Saldo** (RULE-EMB-037 y 038): si la cuota supera el saldo, se descuenta solo el saldo; al llegar a cero la medida pasa a «Terminado» y se activa la siguiente en cola.
- **Prelación y concurrencia** (RULE-EMB-032 y 033): se liquida por jerarquía y antigüedad hasta agotar el tope; lo que ya no cabe queda sin descuento con el motivo «mayor jerarquía».
- **Motivos de no descuento** (RULE-EMB-112): sin saldo, inactividad de 30 días, mayor jerarquía, y los propios del motor (practicante o aprendiz, mínimo protegido).
- **Simulación y cierre** (RULE-EMB-039 y 040): calcular no cambia saldos; «Aprobar y cerrar» los baja una sola vez por periodo, pide confirmación y congela el resultado.
- **Pantalla** «Embargos y retenciones > Liquidación» (`mnu_adp_proc_atpe_embr_liqu`): resumen del periodo, SMMLV, totales y grilla por medida.
- **Detalle del cálculo por medida** (bandeja de revisión, CAP-EMB-15): «Ver cálculo» (o el consecutivo) abre el paso a paso: datos de nómina, regla y cuota, prelación y turno, neto antes, neto mínimo protegido y capacidad, y resultado con saldos, motivo y alertas. La grilla es de solo consulta: la aprobación es global del periodo (RULE-EMB-040); aprobar por línea no está en el levantamiento.

## Reglas aplicadas
RULE-EMB-025, 030, 031, 032, 033, 037, 038, 039, 040, 088, 096, 099, 112, 122, 123, 127, 133 y 136 (ver `product/embargos.md`).

## Fuera de este corte
- Cascada de descuentos voluntarios y su informe de inactividades (RULE-EMB-034 y 035): requiere el maestro de conceptos de nómina.
- Prestaciones y liquidación de contrato (RULE-EMB-036): abiertas en Q-EMB-038 y 039.
- Cálculo de la base embargable desde los conceptos de nómina y vacaciones inter-periodo (RULE-EMB-028): hoy la base, el devengado y el neto llegan ya depurados por colaborador (datos demo).
- Recálculo cuando cambia la retención en la fuente (Q-EMB-054) y reproceso de la prenómina (RULE-EMB-129).
- Bandeja de revisión con aprobación por colaborador (CAP-EMB-15) y archivo del banco (fase 3).

## Decisiones y supuestos
- **Base del cálculo:** RULE-EMB-096 (respuesta del funcional) dice que la quinta parte se calcula antes de descontar salud, pensión, fondo de solidaridad y retención. Por eso el motor usa la base embargable tal como llega y **no resta deducciones de ley**, aunque la fase 2 escrita planteaba restarlas.
- **Base del porcentaje:** una sola base embargable; elegir entre excedente, devengado o devengado menos deducciones sigue abierto en Q-EMB-023.
- **Redondeo:** a entero y **hacia arriba** (RULE-EMB-136, indicado por el líder del proyecto el 2026-12-18).
- **Tope en alimentos:** se aplica el 50 % del devengado (Art. 156 CST), igual que en embargos judiciales.
- **Solo «Nuevo»:** se liquidan las medidas en estado «Nuevo»; las que esperan en cola no. La convivencia de medidas sigue abierta en Q-EMB-034.
- **Inactividad:** 30 o más días de incapacidad o licencia en el periodo suspenden el descuento de ese periodo sin cambiar el estado de la medida y sin liberar la cola (RULE-EMB-025 y 026).
- **Pendiente:** lo que el tope impide descontar se informa como «pendiente»; no se acumula al mes siguiente (cómo se recupera está sin definir).
- **Datos demo:** nómina ficticia de tres colaboradores; el segundo queda justo de neto para mostrar el tope.
- **Persistencia:** las medidas, las solicitudes de tercero y los periodos cerrados se guardan en `localStorage` (`emb.medidas.v1`, `emb.solicitudes-tercero.v1`, `emb.liquidacion-cierres.v1`), para validar el flujo entre recargas. El «Restablecer datos de demo» del selector de rol (el mismo de Suministros) también borra lo de Embargos y vuelve a la semilla; cada módulo registra su gancho con `alRestablecerDemo` (`@sahi/common`).

## Verificación
- Pruebas: motor (21), servicio de liquidación (9) y pantalla (6), más 2 de persistencia en el servicio de medidas, además de las de WI-049.
- Pendiente: recorrido manual en el navegador (Administración de personal > Procesos > Embargos y Retenciones > Liquidación) y validación de las fórmulas con el funcional contra una liquidación real.
