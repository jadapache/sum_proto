---
type: feat
id: WI-055
title: 'Embargos: archivo plano del Banco Agrario con semáforo de errores'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-006
domains:
  - emb
code:
  - src/modules/emb/domain/plano-banco.ts
  - src/modules/emb/data-access/liquidacion.service.ts
  - src/modules/emb/feature/liquidacion/liquidacion.component.ts
  - src/modules/emb/feature/medidas/medidas.component.ts
dependencies:
  - WI-054
summary: >-
  Archivo .txt de ancho fijo (200 caracteres) para los depósitos judiciales y cuotas alimentarias del periodo, con
  semáforo que bloquea en lugar de truncar y captura de los datos del banco en cada medida
created_at: 2026-12-19T00:00:00.000Z
source: user
source_title: Avanzar lo que se pueda de los cortes pendientes
---

# Embargos: archivo plano del Banco Agrario

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Archivo** (CAP-EMB-17): cabecera (total de registros y consignante) y una línea por depósito, de 200 caracteres, con cada campo en la posición que documenta `tech/embargos.md` (consecutivo, fecha de cargue, oficinas, concepto, expediente, cuentas, valor con dos decimales, demandante y demandado, radicado). Nombre `GD` + fecha + consignante + consecutivo.
- **Qué incluye** (RULE-EMB-041): lo que se descuenta efectivamente por embargo judicial (concepto 1) y alimentos (concepto 6). Quedan fuera las retenciones, lo que no se descuenta y las medidas en cola o suspendidas; no hay filas en blanco.
- **Semáforo** (CAP-EMB-18, RULE-EMB-044 y 073): antes de generar, valida por medida: cuenta judicial (11 o 12 dígitos) y oficina de destino (4) del maestro de terceros, radicado de 23 dígitos, cuenta del beneficiario en alimentos, valor mayor que cero, identificación y nombres de demandante y demandado (hasta 20 caracteres, sanitizados). Si algo falla **no genera el archivo** y dice qué medida y qué campo; a diferencia de la macro, no trunca.
- **Sección «Archivo del Banco Agrario»** en Liquidación: semáforo, vista de los registros y «Descargar .txt», que se habilita solo con el periodo cerrado y sin errores. La fecha de cargue es la del día, como exige el portal.
- **Datos por medida:** en «Gestionar», para alimentos y embargo judicial, se capturan el radicado y el demandante (tipo, identificación, apellidos y nombres); quedan en la bitácora.
- **Maestro de terceros:** el juzgado trae cuenta judicial y oficina de destino (RULE-EMB-111); en el prototipo vienen en los datos demo.

## Decisiones y supuestos
- **Expediente:** se toman los 5 dígitos que siguen al año del radicado (RULE-EMB-094); Q-EMB-097 (si el banco acepta el cambio y desde cuándo) sigue abierta.
- **Códigos de tipo de identificación** (CC, CE, NIT, TI, pasaporte → 1 a 5) y los datos del consignante son supuestos de demo; hay que confirmar la lista con Tesorería.
- **Oficina de origen 30** (pago en línea) y cuenta de ahorros en cero salvo alimentos (RULE-EMB-071, 072 y 090).
- **Cuenta judicial de 11 o 12 dígitos:** el semáforo de la fase 3 dice 12 y el formato físico dice 11 o 12 según el DANE; se aceptan ambas.
- **Sin Excel espejo:** la revisión previa es la vista en pantalla; el Excel espejo (RULE-EMB-045) queda para cuando haya escritor de .xlsx.
- **Fecha del día:** si el pago se adelanta o se aplaza respecto de lo calculado (Q-EMB-093), hoy se genera con la fecha del día sin más.

## Fuera de este corte
- Reportes a entidades y envío de comprobantes (RM-EMB-006b), reactivación de pausados y comprobantes al expediente.
- Cubo de embargos por tercero que suma nómina, vacaciones y liquidación de contrato (RULE-EMB-091), y archivo por cada proceso cerrado (RULE-EMB-055).
- Importar el listado mensual de cuentas judiciales activas (Q-EMB-091).

## Verificación
- Pruebas: dominio del plano (6), servicio (1) y pantallas (4).
- Pendiente: validar el archivo con Tesorería contra el portal del banco, y el recorrido manual (capturar datos, ver el semáforo, cerrar y descargar).
