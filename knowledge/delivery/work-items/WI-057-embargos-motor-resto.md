---
type: feat
id: WI-057
title: 'Embargos: motor de liquidación restante (prestaciones, liquidación de contrato, recálculo por retención y cascada)'
knowledge_level: K2
status: done
phase: now
initiative: RM-EMB-004b
domains:
  - emb
code:
  - src/modules/emb/domain/procesos-especiales.ts
  - src/modules/emb/domain/liquidacion.ts
  - src/modules/emb/domain/plano-banco.ts
dependencies:
  - WI-056
summary: >-
  Reglas del motor que faltaban, con las respuestas del funcional: prestaciones nombradas por la solicitud, liquidación
  de contrato sin topes, tope del 50 % sobre la base embargable, recálculo cuando cambia la retención y cascada de voluntarios
created_at: 2026-12-21T00:00:00.000Z
source: user
source_title: Construir el resto del motor de liquidación con las respuestas del funcional
---

# Embargos: motor de liquidación restante

> Type: feat · Level: K2 · Estado: done

## Alcance (capa de dominio, con pruebas)
- **Tope del 50 %** sobre la base embargable (sin auxilios, incapacidades ni licencia de maternidad): el total descontado no la pasa (RULE-EMB-138).
- **Prestaciones:** una medida solo afecta las prestaciones que su solicitud nombra (prima, cesantías, intereses, vacaciones), elegidas por medida (RULE-EMB-141). Campo nuevo `Medida.prestaciones`.
- **Liquidación de contrato:** sin tope propio y sin indemnizaciones; se descuenta lo que se pueda de las prestaciones (RULE-EMB-140).
- **50 % de cooperativas sobre el neto del salario** (descontados salud y pensión), sin campo adicional: se usa el neto de la entrada de nómina (Q-EMB-099).
- **Prestaciones solo para alimentos y retenciones de cooperativas:** un embargo judicial ordinario no las afecta (CST 344; RULE-EMB-150).
- **Saldo entre procesos:** el saldo baja solo al cerrar cada proceso; lo que otros procesos del periodo reservan se descuenta del saldo disponible (RULE-EMB-143).
- **Recálculo por retención:** si sube la retención en la fuente, baja el embargo o la retención salarial (RULE-EMB-142).
- **Cascada de voluntarios:** tras las medidas se aplican por orden mientras el neto no baje del mínimo; el primero que no cabe y los siguientes se pausan.
- **Plano del banco:** el expediente se envía sin ceros a la izquierda (RULE-EMB-146).

- **Aprobación y cierre por colaborador** (corrige WI-054): se aprueba y se cierra a cada colaborador desde su fila de la bandeja; el periodo queda cerrado cuando lo están todos. Las medidas de un mismo colaborador sí van juntas porque se influyen por la prelación y los topes. El archivo del banco y los reportes a entidades se habilitan con el periodo completo cerrado.

## Supuestos (provisionales, por confirmar)
- En prestaciones (no en liquidación de contrato) el tope es el 50 % del valor de la prestación.
- La quinta parte sobre una prestación es la quinta parte de su valor.
- El control entre procesos usa «reservado» por medida (Q-EMB-095 abierta).
- El orden de la cascada de voluntarios lo define un número de orden por descuento; la prelación real entre voluntarios no está documentada.

- Parametrizar los conceptos de la base gravable y el SMMLV desde configuración (RULE-EMB-151): el SMMLV ya es una constante por año; los conceptos de la base aún no.

## Verificación
- Pruebas del dominio y de las pantallas afectadas; suite completa en verde al cierre (694 pruebas en su rama, 2026-12-23).

## Fuera de este corte
- Pantallas para el cálculo de prestaciones, liquidación de contrato y cascada: el motor está listo y probado, falta conectarlo a nómina y a la interfaz (RM-EMB-004c).
- Cuándo se congela el cálculo ante cambios de retención (Q-EMB-054) y el caso de vacaciones no nombradas con claridad (Q-EMB-039).
- La reactivación de descuentos pausados (RM-EMB-006c).
